import { EventEmitter } from "node:events";
import { randomBytes, createHmac } from "node:crypto";

import { WasmEngine } from "./wasm-engine.js";
import { RelayRtcTransport } from "./relay-transport.js";
import { SignalingBridge } from "./signaling.js";
import { AudioFeeder, AudioPlaylist, normalizeSource } from "./audio-feeder.js";
import { CallState } from "./types.js";

export { CallState } from "./types.js";

const SHA256_LEN = 32;

const toBareJid = (jid) => {
  if (!jid) return jid;
  const at = jid.indexOf("@");
  if (at < 0) return jid;
  const user = jid.slice(0, at).split(":")[0];
  return `${user}@${jid.slice(at + 1)}`;
};

const computeHkdf = (key, salt, info, length) => {
  const effectiveSalt = salt && salt.length > 0 ? Buffer.from(salt) : Buffer.alloc(SHA256_LEN, 0);
  const prk = createHmac("sha256", effectiveSalt).update(key).digest();
  const blocks = Math.ceil(length / SHA256_LEN);
  const okm = Buffer.alloc(blocks * SHA256_LEN);
  let prev = Buffer.alloc(0);
  for (let i = 1; i <= blocks; i += 1) {
    prev = createHmac("sha256", prk)
      .update(prev)
      .update(info)
      .update(Buffer.from([i]))
      .digest();
    prev.copy(okm, (i - 1) * SHA256_LEN);
  }
  return new Uint8Array(okm.buffer, okm.byteOffset, length);
};

const computeHmacSha256 = (data, key) => {
  const result = createHmac("sha256", Buffer.from(key)).update(data).digest();
  return new Uint8Array(result.buffer, result.byteOffset, result.byteLength);
};

const isCallReceiptNode = (node) => {
  if (node?.tag !== "receipt") return false;
  const child = Array.isArray(node.content) ? node.content[0] : null;
  return !!(child?.attrs?.["call-id"] || child?.attrs?.call_id);
};

/** Bentuk publik sebuah track (tanpa isi Buffer). */
const publicTrack = (item) => {
  if (!item) return null;
  const { source, ...rest } = item;
  return { ...rest, source: typeof source === "string" ? source : "buffer" };
};

export class ActiveCall extends EventEmitter {
  #state = CallState.Idle;
  #endResolver;
  #endPromise;
  #endTimer = null;
  #idleTimer = null;
  #idleTimeoutMs = 0;
  #ended = false;
  #trackWaiters = new Map();
  #idleWaiters = [];
  _audioSource = "silence";
  _feeder = null;
  /** true kalau ini panggilan grup (`VoipClient.callGroup`). */
  isGroup = false;
  groupJid = null;
  /** Peserta grup yang diundang (jid LID/PN), hanya terisi untuk panggilan grup. */
  participants = [];
  /** Antrian audio. Dipakai bersama `AudioFeeder`; lebih enak dikontrol lewat method di bawah. */
  playlist = new AudioPlaylist();

  /**
   * @param options `{ durationMs, idleTimeoutMs }` (atau angka = durationMs, kompatibel versi lama).
   *  - durationMs: batas keras durasi call (0 = tanpa batas)
   *  - idleTimeoutMs: tutup call kalau tidak ada audio apa pun selama N ms setelah tersambung (0 = nonaktif)
   */
  constructor(callId, engine, options = {}) {
    super();
    const opts = typeof options === "number" ? { durationMs: options } : options ?? {};
    this.callId = callId;
    this.engine = engine;
    this.#idleTimeoutMs = opts.idleTimeoutMs ?? 0;
    this.#endPromise = new Promise((res) => { this.#endResolver = res; });
    if (opts.durationMs > 0) {
      this.#endTimer = setTimeout(() => this.end(), opts.durationMs);
    }
    this.playlist.on("change", () => this.#disarmIdle());
    this.playlist.on("track-start", (item) => {
      this.#disarmIdle();
      this.emit("track-start", publicTrack(item));
    });
    this.playlist.on("track-end", (item, info = {}) => {
      this.emit("track-end", publicTrack(item), { skipped: !!info.skipped, error: info.error });
      this.#settleTrack(item?.id, { skipped: !!info.skipped, error: info.error });
    });
    this.playlist.on("track-error", (item, err) => {
      // pakai 'audio-error' (bukan 'error') supaya tidak melempar exception kalau tidak ada listener
      this.emit("audio-error", err, publicTrack(item));
    });
    this.playlist.on("queue-empty", () => {
      this.emit("queue-empty");
      this.#armIdle();
      this.#settleIdleWaiters();
    });
  }

  get state() { return this.#state; }
  get ended() { return this.#ended; }

  // Dulu end() hanya menandai #ended tanpa emit "ended" -> VoipClient tidak pernah melepas #activeCall
  // dan call berikutnya gagal "A call is already active". Sekarang end() melewati _forceEnd (satu-satunya jalur penutup).
  end = () => {
    if (this.#ended) return;
    try { this.engine.endCall(0, true); } catch {}
    this._forceEnd("local_end");
  };

  mute = (muted) => {
    try { this.engine.setMute(muted); } catch {}
  };

  waitForEnd = () => this.#endPromise;

  // ---------------------------------------------------------------- audio

  /**
   * Putar sekarang (menyela lagu yang sedang jalan; antrian tetap utuh).
   * `source`: path file, URL, `lavfi:...`, Buffer, atau `{ source, title }`.
   * `"silence"` = sama dengan `stop()`. Resolve saat lagu ini selesai.
   * Call TIDAK putus saat lagu habis — yang terkirim hanya hening sampai ada lagu baru.
   */
  play = (source, { queue = false } = {}) => {
    if (this.#ended) return Promise.reject(new Error("Call sudah berakhir."));
    const item = normalizeSource(source);
    if (!item) {
      this.stop();
      return Promise.resolve({ skipped: true });
    }
    const done = new Promise((res) => { this.#trackWaiters.set(item.id, res); });
    if (queue) {
      this.playlist.enqueue(item);
    } else {
      // skip hanya kalau memang ada lagu yang sedang jalan; kalau sedang hening,
      // enqueue saja sudah memulai lagu ini (jangan sampai ikut ter-skip).
      const wasPlaying = !!this.playlist.current;
      this.playlist.enqueue(item, { front: true });
      if (wasPlaying) this.playlist.skip();
    }
    return done;
  };

  /** Tambah satu / banyak lagu ke antrian. Return jumlah antrian sekarang. */
  enqueue = (sources) => {
    if (this.#ended) throw new Error("Call sudah berakhir.");
    return this.playlist.enqueue(sources);
  };

  /** Lompat ke lagu berikutnya di antrian (kalau kosong → hening). */
  skip = () => { this.playlist.skip(); };

  /** Hentikan lagu sekarang + kosongkan antrian. Call tetap tersambung. */
  stop = () => {
    for (const item of this.playlist.items) this.#settleTrack(item.id, { cleared: true });
    this.playlist.stopAll();
  };

  /** Kosongkan antrian tanpa menghentikan lagu yang sedang jalan. */
  clearQueue = () => {
    for (const item of this.playlist.items) this.#settleTrack(item.id, { cleared: true });
    return this.playlist.clear();
  };

  pause = () => { this.playlist.setPaused(true); };
  resume = () => { this.playlist.setPaused(false); };

  /** 0 = bisu, 1 = normal, maks 4. */
  setVolume = (volume) => { this.playlist.volume = volume; };
  /** `"off"` | `"track"` (ulang lagu ini) | `"queue"` (ulang seluruh antrian). `true` = `"queue"`. */
  setLoop = (mode) => { this.playlist.loop = mode; };

  get volume() { return this.playlist.volume; }
  get loop() { return this.playlist.loop; }
  get paused() { return this.playlist.paused; }
  get nowPlaying() { return publicTrack(this.playlist.current); }
  get queue() { return this.playlist.items.map(publicTrack); }
  /** true kalau tidak ada lagu yang jalan dan antrian kosong. */
  get idle() { return !this.playlist.current && this.playlist.size === 0; }
  get audioStats() {
    const f = this._feeder;
    if (!f) return null;
    return {
      chunksEmitted: f.chunksEmitted,
      silenceChunks: f.silenceChunks,
      underflowChunks: f.underflowChunks,
      bytesProduced: f.bytesProduced,
    };
  }

  /** Resolve saat tidak ada lagu yang jalan & antrian kosong (langsung resolve kalau sudah begitu). */
  waitForIdle = () => {
    if (this.#ended || this.idle) return Promise.resolve();
    return new Promise((res) => { this.#idleWaiters.push(res); });
  };

  // ------------------------------------------------------------- internal

  #armIdle = () => {
    this.#disarmIdle();
    if (this.#idleTimeoutMs > 0 && !this.#ended && this.#state === CallState.Active) {
      this.#idleTimer = setTimeout(() => {
        this.#idleTimer = null;
        this.emit("idle-timeout");
        this.end();
      }, this.#idleTimeoutMs);
    }
  };

  #disarmIdle = () => {
    if (this.#idleTimer) { clearTimeout(this.#idleTimer); this.#idleTimer = null; }
  };

  #clearTimers = () => {
    if (this.#endTimer) { clearTimeout(this.#endTimer); this.#endTimer = null; }
    this.#disarmIdle();
  };

  #settleTrack = (id, info) => {
    const res = this.#trackWaiters.get(id);
    if (!res) return;
    this.#trackWaiters.delete(id);
    res(info);
  };

  #settleIdleWaiters = () => {
    const waiters = this.#idleWaiters;
    this.#idleWaiters = [];
    for (const res of waiters) res();
  };

  #settleAll = (info) => {
    for (const [id, res] of this.#trackWaiters) { this.#trackWaiters.delete(id); res(info); }
    this.#settleIdleWaiters();
  };

  _updateState = (state) => {
    this.#state = state;
    if (state === CallState.PreacceptReceived) this.emit("ringing");
    else if (state === CallState.Active) {
      this._feeder?.setGate(true);
      this.emit("connected");
      if (this.idle) this.#armIdle();
    } else if (state === CallState.Idle || state === CallState.Ending) {
      this._forceEnd("ended");
    }
  };

  _emitAudio = (pcm) => { this.emit("audio", pcm); };

  _forceEnd = (reason) => {
    if (this.#ended) return;
    this.#ended = true;
    this.#clearTimers();
    this.#settleAll({ ended: true });
    this.emit("ended", reason);
    this.#endResolver(reason);
  };
}

export class VoipClient {
  #config;
  #engine = null;
  #relay = null;
  #signaling = null;
  #sock = null;
  #activeCall = null;
  #capturePtr = 0;
  #captureChunkBytes = 320 * Float32Array.BYTES_PER_ELEMENT;
  #captureSampleRate = 16000;
  #captureChannels = 1;
  #captureFramesPerChunk = 320;
  #feeder = null;

  constructor(config = {}) {
    this.#config = config;
  }

  connectWithSocket = async (existingSock) => {
    this.#sock = existingSock;
    await this.#initVoipStack();
  };

  #initVoipStack = async () => {
    this.#signaling = new SignalingBridge({ sock: this.#sock });
    await this.#signaling.init();

    this.#relay = new RelayRtcTransport({
      onTransportMessage: (data, ip, port) => this.#engine?.handleOnTransportMessage(data, ip, port),
      onIceRtt: (rttMs, ip, port) => this.#engine?.updateIceRtt(rttMs, ip, port),
    });

    this.#engine = new WasmEngine({
      resourcesPath: this.#config.resourcesPath,
      callbacks: {
        onSignalingXmpp: (peerJid, callId, xmlPayload) =>
          this.#signaling.sendSignaling(peerJid, callId, xmlPayload),
        onCallEvent: (eventType, eventData) => this.#handleCallEvent(eventType, eventData),
        sendDataToRelay: (data, ip, port) => this.#relay.send(data, ip, port),
        onAudioCaptureInit: (config) => this.#handleAudioCaptureInit(config),
        onAudioCaptureStart: () => this.#handleAudioCaptureStart(),
        onAudioCaptureStop: () => this.#handleAudioCaptureStop(),
        onAudioPlaybackData: (audioData) => this.#activeCall?._emitAudio(audioData),
        cryptoHkdf: computeHkdf,
        hmacSha256: computeHmacSha256,
      },
    });

    await this.#engine.initialize();
    this.#signaling.attachEngine(this.#engine);

    const selfPnJid = this.#sock.authState.creds.me?.id;
    const selfLidJid = this.#sock.authState.creds.me?.lid;
    this.#engine.initVoipStack(selfPnJid, toBareJid(selfPnJid), selfLidJid);
    await this.#engine.waitForVoipStackReady();
    try { this.#engine.updateNetworkMedium(2, 0); } catch {}

    this.#sock.ws.on("CB:call", (node) => {
      this.#signaling.processIncomingCall(node, this.#engine, this.#activeCall?.callId ?? "");
    });
    this.#sock.ws.on("CB:receipt", (node) => {
      if (!isCallReceiptNode(node)) return;
      this.#signaling.processIncomingReceipt(node, this.#engine, this.#activeCall?.callId ?? "");
    });
  };

  call = async (phoneNumber, opts = {}) => {
    if (!this.#engine || !this.#signaling) throw new Error("Not connected. Call connectWithSocket() first.");
    if (this.#activeCall?.ended) this.#activeCall = null;
    if (this.#activeCall) throw new Error("A call is already active. Akhiri dulu dengan activeCall.end().");

    const targetNumber = phoneNumber.replace(/\D/g, "");
    const targetPnJid = `${targetNumber}@s.whatsapp.net`;
    // durationMs: batas keras (0 = tanpa batas). Default dulu 120 dtk yang bikin lagu panjang kepotong,
    // sekarang call hanya ditutup kalau idle (tanpa audio) lebih lama dari idleTimeoutMs.
    const durationMs = opts.durationMs ?? 0;
    const idleTimeoutMs = opts.idleTimeoutMs ?? 120_000;
    const audioSource = opts.audioSource ?? "silence";

    const peerLid = await this.#signaling.resolveLid(targetPnJid);
    if (!peerLid) throw new Error(`Could not resolve LID for ${targetPnJid}`);

    for (const jid of [targetPnJid, peerLid]) {
      try { await this.#sock.presenceSubscribe(jid); } catch {}
    }
    await new Promise((r) => setTimeout(r, 750));

    const peerDeviceJids = await this.#signaling.discoverPeerDevices(peerLid);
    const deviceList = peerDeviceJids.length ? peerDeviceJids : [toBareJid(peerLid)];

    await this.#signaling.ensureSessionsForPeers(deviceList);

    await new Promise((r) => setTimeout(r, 500));
    await this.#signaling.issueTcToken(peerLid);
    const tcToken = await this.#signaling.ensureTcToken(peerLid, targetPnJid);

    const callId = ("00" + randomBytes(16).toString("hex").slice(2)).toUpperCase();

    const call = new ActiveCall(callId, this.#engine, { durationMs, idleTimeoutMs });
    call._audioSource = audioSource;
    if (opts.loop !== undefined) call.setLoop(opts.loop);
    if (opts.volume !== undefined) call.setVolume(opts.volume);
    call.enqueue(audioSource); // string | Buffer | { source, title } | array ("silence" diabaikan)
    this.#activeCall = call;
    // bebaskan slot begitu call selesai, supaya bisa call() lagi tanpa disconnect()
    call.once("ended", () => {
      if (this.#activeCall === call) this.#activeCall = null;
      if (call._feeder && call._feeder === this.#feeder) { this.#feeder.stop(); this.#feeder = null; call._feeder = null; }
    });

    this.#engine.startCall({
      peerJid: peerLid,
      peerPn: targetPnJid,
      peerList: deviceList,
      callId,
      isVideo: false,
      isLidCall: true,
      isFromDialer: false,
      extraData: tcToken,
    });

    return call;
  };

  /**
   * Mulai panggilan suara GRUP.
   * @param groupJid  jid grup (xxxx@g.us)
   * @param opts      CallOptions + { participants?, maxParticipants?, chatName?, username? }
   *  - lightweight: true = mode senyap (tanpa dering, anggota bergabung sendiri dari grup).
   *  - participants: daftar jid / nomor / objek peserta yang mau diundang. Kosong = semua anggota grup (selain bot),
   *    dibatasi `maxParticipants` (default 31, batas grup call WhatsApp = 32 termasuk bot).
   */
  callGroup = async (groupJid, opts = {}) => {
    if (!this.#engine || !this.#signaling) throw new Error("Not connected. Call connectWithSocket() first.");
    if (this.#activeCall?.ended) this.#activeCall = null;
    if (this.#activeCall) throw new Error("A call is already active. Akhiri dulu dengan activeCall.end().");
    groupJid = String(groupJid ?? "").trim();
    if (!groupJid.endsWith("@g.us")) throw new Error("groupJid harus berakhiran @g.us");

    const durationMs = opts.durationMs ?? 0;
    const idleTimeoutMs = opts.idleTimeoutMs ?? 120_000;
    const audioSource = opts.audioSource ?? "silence";
    // Panggilan dering dibatasi 31 (32 termasuk bot). Obrolan suara (lightweight) mengikuti jumlah anggota grup.
    const hardCap = opts.lightweight ? 1024 : 31;
    const maxParticipants = Math.max(1, Math.min(hardCap, Number(opts.maxParticipants ?? hardCap)));

    const selfUsers = new Set(
      [this.#sock.authState.creds.me?.id, this.#sock.authState.creds.me?.lid]
        .filter(Boolean)
        .map((j) => j.split("@")[0].split(":")[0]),
    );

    // 1) daftar peserta: manual atau dari metadata grup
    let rawParticipants = opts.participants;
    let chatName = opts.chatName ?? "";
    if (!Array.isArray(rawParticipants) || !rawParticipants.length) {
      const meta = await this.#sock.groupMetadata(groupJid);
      chatName = chatName || meta?.subject || "";
      const members = [...(meta?.participants ?? [])];
      // admin diutamakan kalau grup lebih besar dari batas
      members.sort((a, b) => Number(!!b.admin) - Number(!!a.admin));
      rawParticipants = members;
    } else if (!chatName) {
      try { chatName = (await this.#sock.groupMetadata(groupJid))?.subject || ""; } catch {}
    }

    // 2) resolve PN + LID tiap peserta
    const lidMapping = this.#sock.signalRepository?.lidMapping;
    const resolved = [];
    const seen = new Set();
    for (const p of rawParticipants) {
      const raw = typeof p === "string" ? { id: p } : (p ?? {});
      if (typeof p === "string" && /^\d+$/.test(p)) raw.id = `${p}@s.whatsapp.net`;
      const ids = [raw.id, raw.lid, raw.jid, raw.phoneNumber].filter(Boolean).map(String);
      let lid = ids.find((j) => j.endsWith("@lid"));
      let pn = ids.find((j) => j.endsWith("@s.whatsapp.net"));
      try {
        if (!lid && pn) lid = await lidMapping?.getLIDForPN(pn);
        if (!pn && lid) pn = await lidMapping?.getPNForLID(lid);
      } catch {}
      if (!lid) continue; // tanpa LID tidak bisa dienkripsi / diundang
      const bareLid = toBareJid(lid);
      const barePn = pn ? toBareJid(pn) : "";
      const userPart = bareLid.split("@")[0];
      const pnUser = barePn ? barePn.split("@")[0] : "";
      if (selfUsers.has(userPart) || (pnUser && selfUsers.has(pnUser))) continue;
      if (seen.has(bareLid)) continue;
      seen.add(bareLid);
      resolved.push({ lid: bareLid, pn: barePn });
      if (resolved.length >= maxParticipants) break;
    }
    if (!resolved.length) throw new Error("Tidak ada peserta valid untuk diundang ke panggilan grup.");

    // 3) device + sesi enkripsi semua peserta
    const deviceMap = await this.#signaling.discoverGroupDevices(resolved.map((r) => r.lid));
    const allDevices = [...deviceMap.values()].flat();
    await this.#signaling.ensureSessionsForPeers(allDevices);
    await new Promise((r) => setTimeout(r, 500));

    const callId = ("00" + randomBytes(16).toString("hex").slice(2)).toUpperCase();
    const call = new ActiveCall(callId, this.#engine, { durationMs, idleTimeoutMs });
    call._audioSource = audioSource;
    call.isGroup = true;
    call.groupJid = groupJid;
    call.participants = resolved.map((r) => r.lid);
    if (opts.loop !== undefined) call.setLoop(opts.loop);
    if (opts.volume !== undefined) call.setVolume(opts.volume);
    call.enqueue(audioSource);
    this.#activeCall = call;
    this.#signaling.markGroupCall(callId, groupJid);
    call.once("ended", () => {
      this.#signaling?.unmarkGroupCall(callId);
      if (this.#activeCall === call) this.#activeCall = null;
    });

    try {
      this.#engine.startGroupCall({
        pnUserJids: resolved.map((r) => r.pn),
        lidUserJids: resolved.map((r) => r.lid),
        deviceJidsCsv: resolved.map((r) => (deviceMap.get(r.lid) ?? [r.lid]).join(",")),
        callId,
        isVideo: false,
        groupJid,
        // lightweight = panggilan grup "senyap": tidak membunyikan dering ke anggota,
        // muncul sebagai panggilan yang bisa diikuti (joinable) di grup.
        isLightWeight: !!opts.lightweight,
        scheduleId: "",
        chatName,
        chatIcon: "",
        callFromUI: 0,
        lobbyEntryType: 0,
        username: this.#sock.authState.creds.me?.name ?? "",
      });
    } catch (err) {
      this.#signaling?.unmarkGroupCall(callId);
      call._forceEnd("start_failed");
      if (this.#activeCall === call) this.#activeCall = null;
      throw err;
    }

    return call;
  };

  /** Call yang sedang aktif (kalau ada). */
  get activeCall() { return this.#activeCall; }

  disconnect = () => {
    this.#activeCall?._forceEnd("disconnect");
    this.#activeCall = null;
    this.#feeder?.stop();
    this.#feeder = null;
    this.#relay?.closeAll();
    this.#engine?.destroy();
    this.#engine = null;
    this.#relay = null;
    this.#signaling = null;
    this.#sock = null;
  };

  #handleCallEvent = (eventType, eventData) => {
    if (eventType === 16 && eventData) {
      try {
        const parsed = JSON.parse(eventData);
        const info = parsed.call_info ?? parsed.callInfo ?? {};
        const callState = Number(info.call_state ?? info.callState ?? 0);
        this.#activeCall?._updateState(callState);
      } catch {}
    } else if (eventType === 156 && eventData) {
      try {
        const update = JSON.parse(eventData);
        this.#relay?.updateRelayList(update);
      } catch {}
    } else if (eventType === 2) {
      this.#activeCall?._forceEnd("remote_end");
    }
  };

  #handleAudioCaptureInit = (config) => {
    if (!this.#engine) return;
    this.#captureSampleRate = config.sampleRate || 16000;
    this.#captureChannels = config.channels || 1;
    this.#captureFramesPerChunk = config.framesPerChunk || 320;
    this.#captureChunkBytes = this.#captureFramesPerChunk * this.#captureChannels * Float32Array.BYTES_PER_ELEMENT;
    this.#freeCapture();
    this.#capturePtr = this.#engine.malloc(this.#captureChunkBytes);
  };

  #freeCapture = () => {
    if (this.#engine && this.#capturePtr) { try { this.#engine.free(this.#capturePtr); } catch {} }
    this.#capturePtr = 0;
  };

  // Engine boleh memanggil start/stop capture berkali-kali tanpa init ulang (mute, ganti rute, reconnect).
  // Dulu buffer dibebaskan saat stop, sehingga start berikutnya tidak mengirim audio sama sekali.
  #ensureCapturePtr = () => {
    if (!this.#capturePtr && this.#engine && this.#captureChunkBytes) this.#capturePtr = this.#engine.malloc(this.#captureChunkBytes);
    return this.#capturePtr;
  };

  #handleAudioCaptureStart = () => {
    if (!this.#engine || !this.#ensureCapturePtr()) return;
    this.#feeder?.stop();
    const call = this.#activeCall;
    const onChunk = (chunk) => {
      if (this.#engine && this.#capturePtr) this.#engine.sendAudioData(chunk, this.#capturePtr);
    };
    // Feeder memakai playlist milik call, jadi lagu bisa ditambah / di-skip kapan saja
    // dan frame (hening) tetap terkirim terus walau lagu sudah habis.
    this.#feeder = new AudioFeeder(
      this.#captureSampleRate,
      this.#captureChannels,
      this.#captureFramesPerChunk,
      onChunk,
      "silence",
      call ? call.playlist : undefined,
    );
    // lagu baru mulai diputar setelah call benar-benar Active (sebelumnya lagu sudah jalan saat masih berdering -> habis sebelum diangkat)
    if (call) { this.#feeder.setGate(call.state === CallState.Active); call._feeder = this.#feeder; }
    this.#feeder.start();
  };

  #handleAudioCaptureStop = () => {
    this.#feeder?.stop();
    if (this.#activeCall && this.#activeCall._feeder === this.#feeder) this.#activeCall._feeder = null;
    this.#feeder = null;
  };
}
