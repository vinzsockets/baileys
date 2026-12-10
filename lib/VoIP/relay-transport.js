/**
 * Relay transport.
 *
 * Tunnels UDP traffic to WhatsApp's edge relay servers via WebRTC data
 * channels (using `@roamhq/wrtc`). Mirrors the browser client's behavior:
 * pre-negotiated SCTP, custom DTLS fingerprint, ICE restart on idle.
 *
 * @author ShellTear
 */
const RELAY_PROTO_UDP = 0;
const FAUX_WEB_CLIENT_RELAY_PORT = 3478;
const TRUE_WEB_CLIENT_RELAY_PORT = 3480;
const CONNECTION_TIMEOUT_MS = 20_000;
const ICE_RESTART_IDLE_THRESHOLD_MS = 10_000;
const ICE_RTT_POLL_MS = 1_000;
const MAX_BUFFER_SIZE = 256 * 1024;
const DEBUG = process.env.CALL_DEBUG === "1";
const RECONNECT_MIN_DELAY_MS = 250;
const RECONNECT_MAX_DELAY_MS = 4_000;
const MAX_PROACTIVE_RETRIES = 5;
const DISABLE_IPV6 = process.env.CALL_DISABLE_IPV6 !== "0";
const RELAY_PORT_MODE = process.env.CALL_RELAY_PORT_MODE === "web" ? "web" : "original";
const USE_ORIGINAL_RELAY_PORTS = RELAY_PORT_MODE === "original";
const RELAY_DTLS_FINGERPRINT = "F9:CA:0C:98:A3:CC:71:D6:42:CE:5A:E2:53:D2:15:20:D3:1B:BA:D8:57:A4:F0:AF:BE:0B:FB:F3:6B:0C:A0:68";
const getConnectionIdentifier = (ip, port) => ip.includes(":") ? `[${ip}]:${port}` : `${ip}:${port}`;
const createEmptyStats = () => ({
    sentPackets: 0,
    receivedPackets: 0,
    sentBytes: 0,
    receivedBytes: 0,
    droppedPackets: 0,
    openConnections: 0,
});
const getRelayLookupId = (ip, port) => getConnectionIdentifier(ip, port === TRUE_WEB_CLIENT_RELAY_PORT ? TRUE_WEB_CLIENT_RELAY_PORT : port);
const getRtcConnectPort = (info) => info.ip === "157.240.24.133" ? FAUX_WEB_CLIENT_RELAY_PORT : info.port;
const getVoipStackPort = (info) => {
    if (USE_ORIGINAL_RELAY_PORTS)
        return info.originalPort || info.port;
    const sourcePort = info.originalPort || info.port;
    return sourcePort === TRUE_WEB_CLIENT_RELAY_PORT
        ? TRUE_WEB_CLIENT_RELAY_PORT
        : FAUX_WEB_CLIENT_RELAY_PORT;
};
const bufferPacket = (connection, packet) => {
    if (packet.byteLength > MAX_BUFFER_SIZE) {
        connection.stats.droppedPackets += 1;
        return false;
    }
    while (connection.packetBuffer.length > 0 &&
        connection.bufferedBytes + packet.byteLength > MAX_BUFFER_SIZE) {
        const dropped = connection.packetBuffer.shift();
        if (dropped) {
            connection.bufferedBytes -= dropped.byteLength;
            connection.stats.droppedPackets += 1;
        }
    }
    connection.packetBuffer.push(packet);
    connection.bufferedBytes += packet.byteLength;
    return true;
};
const shiftPacket = (connection) => {
    const packet = connection.packetBuffer.shift() ?? null;
    if (packet)
        connection.bufferedBytes -= packet.byteLength;
    return packet;
};
const replaceIceCredentials = (sdp, ufrag, pwd) => sdp
    .replace(/a=ice-ufrag:[^\r\n]+/g, `a=ice-ufrag:${ufrag}`)
    .replace(/a=ice-pwd:[^\r\n]+/g, `a=ice-pwd:${pwd}`);
const replaceDtlsFingerprint = (sdp, algorithm, fingerprint) => sdp.replace(/a=fingerprint:[^\r\n]+/g, `a=fingerprint:${algorithm} ${fingerprint}`);
const removeIceCandidates = (sdp) => sdp
    .replace(/a=candidate:[^\r\n]+\r?\n/g, "")
    .replace(/a=end-of-candidates\r?\n?/g, "");
const appendRelayCandidate = (sdp, ip, port) => {
    const candidate = `a=candidate:2 1 udp 2122262783 ${ip} ${port} typ host generation 0 network-cost 5`;
    return `${removeIceCandidates(sdp)}${candidate}\r\na=end-of-candidates\r\n`;
};
const buildRemoteRelayAnswer = (offerSdp, info) => {
    const setupLine = info.enableEdgerayDtlsActiveMode ? "a=setup:active" : "a=setup:passive";
    let answerSdp = offerSdp.replace(/a=setup:actpass/g, setupLine);
    answerSdp = replaceIceCredentials(answerSdp, info.authToken ?? info.token, info.key);
    answerSdp = replaceDtlsFingerprint(answerSdp, "sha-256", RELAY_DTLS_FINGERPRINT);
    answerSdp = answerSdp.replace(/a=ice-options:[^\r\n]+\r\n/g, "");
    answerSdp = answerSdp.replace(/a=max-message-size:[^\r\n]+/g, "a=max-message-size:1200");
    return appendRelayCandidate(answerSdp, info.ip, info.port);
};
const toArrayBuffer = (data) => {
    const copy = new Uint8Array(data.byteLength);
    copy.set(data);
    return copy.buffer;
};
const toUint8Array = (data) => {
    if (data instanceof Uint8Array)
        return new Uint8Array(data);
    if (Buffer.isBuffer(data))
        return new Uint8Array(data);
    if (data instanceof ArrayBuffer)
        return new Uint8Array(data);
    if (data && typeof data === "object" && "byteLength" in data && "buffer" in data) {
        const view = data;
        return new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    }
    return null;
};
const classifyRelayPacket = (packet) => {
    if (packet.byteLength < 2)
        return "non_stun";
    const bytes = new Uint8Array(packet);
    const first = bytes[0];
    const second = bytes[1];
    if ((first & 0xc0) !== 0)
        return "non_stun";
    const stunType = ((first & 0x3f) << 8) | second;
    if (stunType === 0x0001)
        return "stun_bind";
    if (stunType === 0x0003)
        return "stun_alloc";
    return "stun_unknown";
};
export class RelayRtcTransport {
    config;
    #relayInfoById = new Map();
    #connections = new Map();
    #totals = createEmptyStats();
    #wrtcPromise = null;
    #wrtcErrorShown = false;
    constructor(config) {
        this.config = config;
    }
    updateRelayList = (update) => {
        const nextInfoById = new Map();
        for (const relay of update.relays ?? []) {
            if (relay.token_id == null || relay.token_id < 0 || relay.token_id >= (update.relay_tokens ?? []).length) {
                continue;
            }
            const authToken = update.auth_tokens && relay.auth_token_id != null && relay.auth_token_id >= 0
                ? update.auth_tokens[relay.auth_token_id]
                : undefined;
            for (const address of relay.addresses ?? []) {
                if (address.protocol !== RELAY_PROTO_UDP)
                    continue;
                if (address.ipv4 && address.port != null) {
                    const clientPort = USE_ORIGINAL_RELAY_PORTS ? address.port : TRUE_WEB_CLIENT_RELAY_PORT;
                    const id = getConnectionIdentifier(address.ipv4, clientPort);
                    nextInfoById.set(id, {
                        id, relayId: relay.relay_id, ip: address.ipv4, port: clientPort, originalPort: address.port,
                        isIPv6: false, token: update.relay_tokens[relay.token_id], authToken, key: update.relay_key,
                        name: relay.relay_name, enableEdgerayDtlsActiveMode: update.enable_edgeray_dtls_active_mode === true,
                    });
                }
                if (!DISABLE_IPV6 && address.ipv6 && address.port_v6 != null) {
                    const clientPort = USE_ORIGINAL_RELAY_PORTS ? address.port_v6 : TRUE_WEB_CLIENT_RELAY_PORT;
                    const id = getConnectionIdentifier(address.ipv6, clientPort);
                    nextInfoById.set(id, {
                        id, relayId: relay.relay_id, ip: address.ipv6, port: clientPort, originalPort: address.port_v6,
                        isIPv6: true, token: update.relay_tokens[relay.token_id], authToken, key: update.relay_key,
                        name: relay.relay_name, enableEdgerayDtlsActiveMode: update.enable_edgeray_dtls_active_mode === true,
                    });
                }
            }
        }
        for (const id of this.#relayInfoById.keys()) {
            if (!nextInfoById.has(id))
                this.#closeConnection(id);
        }
        this.#relayInfoById.clear();
        for (const [id, info] of nextInfoById) {
            this.#relayInfoById.set(id, info);
            const connection = this.#getOrCreateConnection(info);
            connection.placeholder = false;
            this.#ensureConnection(connection);
        }
    };
    send = (packet, ip, port) => {
        const requestedId = getConnectionIdentifier(ip, port);
        const preferredPort = USE_ORIGINAL_RELAY_PORTS ? port : TRUE_WEB_CLIENT_RELAY_PORT;
        const candidateIds = [
            requestedId,
            getConnectionIdentifier(ip, preferredPort),
            getRelayLookupId(ip, TRUE_WEB_CLIENT_RELAY_PORT),
            getRelayLookupId(ip, FAUX_WEB_CLIENT_RELAY_PORT),
        ];
        let info;
        for (const candidateId of candidateIds) {
            info = this.#relayInfoById.get(candidateId);
            if (info)
                break;
        }
        if (!info) {
            if (DISABLE_IPV6 && ip.includes(":"))
                return 0;
            bufferPacket(this.#getOrCreateEarlyConnection(ip, port), toArrayBuffer(packet));
            return packet.byteLength;
        }
        const connection = this.#getOrCreateConnection(info);
        const arrayBuffer = toArrayBuffer(packet);
        if (connection.state === "open" && connection.dataChannel && connection.dataChannel.readyState !== "open") {
            // channel mati tanpa event close (jarang tapi mungkin) -> jangan terus menulis ke channel mati
            this.#fail(connection, connection.epoch, "channel not open");
        }
        if (classifyRelayPacket(arrayBuffer) === "stun_alloc" && connection.state === "open" && connection.sentMedia &&
            Date.now() - Math.max(connection.lastRxPacketTime, connection.openedAt) > ICE_RESTART_IDLE_THRESHOLD_MS) {
            connection.packetBuffer = [];
            connection.bufferedBytes = 0;
            bufferPacket(connection, arrayBuffer);
            this.#log(connection, "relay diam > 10 dtk, restart channel");
            void this.#openChannel(connection, true);
            return packet.byteLength;
        }
        if (connection.state === "open" && connection.dataChannel?.readyState === "open") {
            if (!this.#sendBufferedPacket(connection, arrayBuffer))
                connection.stats.droppedPackets += 1;
            return packet.byteLength;
        }
        bufferPacket(connection, arrayBuffer);
        this.#ensureConnection(connection);
        return packet.byteLength;
    };
    getStats = () => {
        let openConnections = 0;
        for (const connection of this.#connections.values()) {
            if (connection.state === "open")
                openConnections += 1;
        }
        return { ...this.#totals, openConnections };
    };
    closeAll = async () => {
        for (const id of [...this.#connections.keys()])
            this.#closeConnection(id);
    };
    // ─── private ──────────────────────────────────────────────────────────────
    #log = (connection, message) => {
        if (DEBUG)
            process.stderr.write(`[VoIP/relay ${connection.info.id}] ${message}\n`);
    };
    #createConnection = (info, placeholder) => ({
        info, placeholder, state: "none", epoch: 0, peerConnection: null, dataChannel: null, iceCandidate: null,
        packetBuffer: [], bufferedBytes: 0, connectionTimeout: null, retryTimer: null, iceStatsInterval: null,
        lastIceRttMs: null, hasReceivedFirstPacket: false, hasNonStunPacketSent: false, sentMedia: false,
        lastRxPacketTime: 0, openedAt: 0, failures: 0, nextAttemptAt: 0, stats: createEmptyStats(),
    });
    #getOrCreateConnection = (info) => {
        const existing = this.#connections.get(info.id);
        if (existing) {
            existing.info = info;
            return existing;
        }
        const created = this.#createConnection(info, false);
        this.#connections.set(info.id, created);
        return created;
    };
    #getOrCreateEarlyConnection = (ip, port) => {
        const id = getConnectionIdentifier(ip, port);
        const existing = this.#connections.get(id);
        if (existing)
            return existing;
        const created = this.#createConnection({
            id, relayId: 0, ip, port, originalPort: port, isIPv6: ip.includes(":"), token: "", key: "",
            name: "early-packet", enableEdgerayDtlsActiveMode: false,
        }, true);
        this.#connections.set(id, created);
        return created;
    };
    /** Mulai koneksi kalau belum jalan. Tidak pernah melempar & tidak pernah memulai dua koneksi sekaligus. */
    #ensureConnection = (connection) => {
        if (connection.placeholder || connection.state === "open" || connection.state === "connecting" || connection.retryTimer)
            return;
        const wait = connection.nextAttemptAt - Date.now();
        if (wait > 0) {
            this.#scheduleRetry(connection, wait);
            return;
        }
        void this.#openChannel(connection, false);
    };
    #scheduleRetry = (connection, delayMs) => {
        if (connection.retryTimer)
            return;
        connection.retryTimer = setTimeout(() => {
            connection.retryTimer = null;
            if (this.#connections.get(connection.info.id) !== connection)
                return;
            this.#ensureConnection(connection);
        }, Math.max(0, delayMs));
        connection.retryTimer.unref?.();
    };
    /**
     * Buka (atau buka ulang) data channel ke relay.
     * Setiap percobaan punya `epoch`; event dari percobaan lama (mis. 'close' dari channel yang baru saja kita tutup)
     * diabaikan. Tanpa ini, event close lama menimpa status koneksi baru -> koneksi baru dibunuh -> loop
     * "menghubungkan ulang" tanpa akhir.
     */
    #openChannel = async (connection, restart) => {
        const epoch = ++connection.epoch;
        this.#clearTimers(connection);
        this.#closePeerObjects(connection);
        connection.state = "connecting";
        this.#log(connection, restart ? "membuka ulang channel" : "membuka channel");
        try {
            const { RTCPeerConnection } = await this.#loadWrtc();
            if (epoch !== connection.epoch)
                return;
            if (typeof RTCPeerConnection !== "function")
                throw new Error("RTCPeerConnection unavailable from @roamhq/wrtc");
            const pc = new RTCPeerConnection();
            const dc = pc.createDataChannel("pre-negotiated", {
                negotiated: true, id: 0, ordered: false, maxRetransmits: 0, priority: "high",
            });
            const alive = () => epoch === connection.epoch;
            connection.peerConnection = pc;
            connection.dataChannel = dc;
            dc.binaryType = "arraybuffer";
            dc.onopen = () => {
                if (!alive())
                    return;
                connection.state = "open";
                connection.openedAt = Date.now();
                connection.failures = 0;
                connection.nextAttemptAt = 0;
                this.#clearTimers(connection);
                this.#log(connection, "channel terbuka");
                this.#flushBufferedPackets(connection);
                this.#startIceRttPolling(connection);
            };
            dc.onclose = () => { if (alive()) this.#fail(connection, epoch, "channel ditutup"); };
            dc.onerror = () => { if (alive()) this.#fail(connection, epoch, "channel error"); };
            dc.onmessage = (event) => { if (alive()) this.#handleIncomingPacket(connection, event.data); };
            pc.onicecandidate = (event) => {
                if (alive() && event.candidate?.candidate && !connection.iceCandidate)
                    connection.iceCandidate = event.candidate.candidate;
            };
            pc.oniceconnectionstatechange = () => {
                if (alive() && (pc.iceConnectionState === "failed" || pc.iceConnectionState === "closed"))
                    this.#fail(connection, epoch, `ice ${pc.iceConnectionState}`);
            };
            connection.connectionTimeout = setTimeout(() => {
                connection.connectionTimeout = null;
                if (alive() && connection.state === "connecting")
                    this.#fail(connection, epoch, "timeout");
            }, CONNECTION_TIMEOUT_MS);
            const savedCandidate = restart ? connection.iceCandidate : null;
            const offer = await pc.createOffer(restart ? { iceRestart: false } : undefined);
            if (!alive())
                return;
            const localSdp = savedCandidate
                ? `${removeIceCandidates(offer.sdp ?? "")}a=${savedCandidate}\r\na=end-of-candidates\r\n`
                : (offer.sdp ?? "");
            await pc.setLocalDescription(savedCandidate ? { type: "offer", sdp: localSdp } : offer);
            if (!alive())
                return;
            const remoteSdp = buildRemoteRelayAnswer(localSdp, { ...connection.info, port: getRtcConnectPort(connection.info) });
            await pc.setRemoteDescription({ type: "answer", sdp: remoteSdp });
        }
        catch (err) {
            this.#fail(connection, epoch, `gagal membuka channel: ${err?.message ?? err}`);
        }
    };
    /** Tandai percobaan `epoch` gagal / putus, bersihkan, lalu jadwalkan sambung ulang dengan backoff. */
    #fail = (connection, epoch, reason) => {
        if (epoch !== connection.epoch)
            return;
        connection.epoch += 1;
        this.#clearTimers(connection);
        this.#closePeerObjects(connection);
        connection.state = "failed";
        connection.failures += 1;
        const delay = Math.min(RECONNECT_MAX_DELAY_MS, RECONNECT_MIN_DELAY_MS * 2 ** (connection.failures - 1));
        connection.nextAttemptAt = Date.now() + delay;
        this.#log(connection, `${reason}; coba lagi ${delay}ms (gagal ke-${connection.failures})`);
        if (this.#connections.get(connection.info.id) === connection && !connection.placeholder &&
            connection.failures <= MAX_PROACTIVE_RETRIES) {
            this.#scheduleRetry(connection, delay);
        }
    };
    #clearTimers = (connection) => {
        if (connection.connectionTimeout) {
            clearTimeout(connection.connectionTimeout);
            connection.connectionTimeout = null;
        }
        if (connection.retryTimer) {
            clearTimeout(connection.retryTimer);
            connection.retryTimer = null;
        }
    };
    #handleIncomingPacket = (connection, raw) => {
        const packet = toUint8Array(raw);
        if (!packet)
            return;
        connection.stats.receivedPackets += 1;
        connection.stats.receivedBytes += packet.byteLength;
        connection.hasReceivedFirstPacket = true;
        connection.lastRxPacketTime = Date.now();
        this.#totals.receivedPackets += 1;
        this.#totals.receivedBytes += packet.byteLength;
        this.config.onTransportMessage(packet, connection.info.ip, getVoipStackPort(connection.info));
    };
    #flushBufferedPackets = (connection) => {
        while (connection.state === "open" && connection.dataChannel?.readyState === "open" && connection.packetBuffer.length > 0) {
            const packet = shiftPacket(connection);
            if (!packet)
                break;
            if (!this.#sendBufferedPacket(connection, packet)) {
                connection.stats.droppedPackets += 1;
                break;
            }
        }
    };
    #sendBufferedPacket = (connection, packet) => {
        try {
            connection.dataChannel?.send(packet);
            if (classifyRelayPacket(packet) === "non_stun") {
                connection.hasNonStunPacketSent = true;
                connection.sentMedia = true;
            }
            connection.stats.sentPackets += 1;
            connection.stats.sentBytes += packet.byteLength;
            this.#totals.sentPackets += 1;
            this.#totals.sentBytes += packet.byteLength;
            return true;
        }
        catch {
            return false;
        }
    };
    #startIceRttPolling = (connection) => {
        this.#stopIceRttPolling(connection);
        const pc = connection.peerConnection;
        if (!pc || typeof pc.getStats !== "function" || !this.config.onIceRtt)
            return;
        const poll = async () => {
            const rttMs = await this.#readCurrentRoundTripTimeMs(pc);
            if (rttMs == null || connection.lastIceRttMs === rttMs)
                return;
            connection.lastIceRttMs = rttMs;
            this.config.onIceRtt?.(rttMs, connection.info.ip, connection.info.port);
        };
        void poll();
        connection.iceStatsInterval = setInterval(() => { void poll(); }, ICE_RTT_POLL_MS);
        connection.iceStatsInterval.unref?.();
    };
    #stopIceRttPolling = (connection) => {
        if (connection.iceStatsInterval) {
            clearInterval(connection.iceStatsInterval);
            connection.iceStatsInterval = null;
        }
        connection.lastIceRttMs = null;
    };
    #readCurrentRoundTripTimeMs = async (pc) => {
        try {
            const stats = await pc.getStats();
            const reports = stats && typeof stats.values === "function"
                ? Array.from(stats.values())
                : Array.isArray(stats) ? stats : Object.values(stats ?? {});
            if (!reports.length)
                return null;
            let selectedCandidatePairId = "";
            for (const report of reports) {
                if (report?.type === "transport" && typeof report.selectedCandidatePairId === "string") {
                    selectedCandidatePairId = report.selectedCandidatePairId;
                    break;
                }
            }
            const candidatePairs = reports.filter((r) => r?.type === "candidate-pair");
            const selectedPair = (selectedCandidatePairId && candidatePairs.find((r) => r?.id === selectedCandidatePairId)) ||
                candidatePairs.find((r) => r?.selected || r?.nominated) ||
                candidatePairs[0];
            const rttSeconds = typeof selectedPair?.currentRoundTripTime === "number"
                ? selectedPair.currentRoundTripTime
                : typeof selectedPair?.totalRoundTripTime === "number" && typeof selectedPair?.responsesReceived === "number" && selectedPair.responsesReceived > 0
                    ? selectedPair.totalRoundTripTime / selectedPair.responsesReceived
                    : null;
            if (rttSeconds == null || !Number.isFinite(rttSeconds) || rttSeconds <= 0)
                return null;
            return Math.max(1, Math.round(rttSeconds * 1000));
        }
        catch {
            return null;
        }
    };
    #closeConnection = (id) => {
        const connection = this.#connections.get(id);
        if (!connection)
            return;
        connection.epoch += 1;
        this.#clearTimers(connection);
        this.#closePeerObjects(connection);
        connection.state = "closed";
        connection.packetBuffer = [];
        connection.bufferedBytes = 0;
        this.#connections.delete(id);
    };
    /** Lepas handler dulu baru tutup, supaya event close dari objek lama tidak menyentuh status koneksi. */
    #closePeerObjects = (connection) => {
        this.#stopIceRttPolling(connection);
        const dc = connection.dataChannel;
        const pc = connection.peerConnection;
        connection.dataChannel = null;
        connection.peerConnection = null;
        if (dc) {
            dc.onopen = dc.onclose = dc.onerror = dc.onmessage = null;
            try { dc.close?.(); } catch { }
        }
        if (pc) {
            pc.onicecandidate = pc.oniceconnectionstatechange = null;
            try { pc.close?.(); } catch { }
        }
    };
    #loadWrtc = () => {
        this.#wrtcPromise ??= import("@roamhq/wrtc")
            .then((module) => (module.default ?? module))
            .catch((err) => {
                // @roamhq/wrtc hanya peer dependency opsional: `npm install` biasa tidak memasangnya.
                // Tanpa itu tidak ada RTCPeerConnection, jadi jalur audio call tidak akan pernah terbuka.
                this.#wrtcPromise = null;
                const error = new Error(
                    "VoIP call audio requires the '@roamhq/wrtc' package, which is not installed. " +
                    "Run `npm install @roamhq/wrtc` in your bot project, then try the call again. " +
                    `(underlying error: ${err.message})`
                );
                if (!this.#wrtcErrorShown) {
                    this.#wrtcErrorShown = true;
                    process.stderr.write(`[VoIP] ${error.message}\n`);
                }
                throw error;
            });
        return this.#wrtcPromise;
    };
}
