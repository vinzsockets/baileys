/**
 * Audio feeder + playlist.
 *
 * Spawns ffmpeg to decode each track into f32le PCM at the requested rate and
 * meters frames out at chunk-cadence to the WASM uplink.
 *
 * Perbedaan penting dibanding versi lama:
 *  - Pemancar frame (timer) berjalan TERUS selama call hidup, tidak bergantung
 *    pada proses ffmpeg. Saat lagu habis, yang dikirim adalah frame hening,
 *    jadi uplink tetap hidup dan call tidak putus.
 *  - Ada antrian (`AudioPlaylist`): enqueue, play, skip, stop, pause, loop,
 *    volume. Lagu berikutnya otomatis diputar begitu lagu sekarang selesai.
 *  - Sumber bisa berupa path file, URL http(s), `lavfi:<filter>`, Buffer, atau
 *    objek `{ source, title }`.
 *
 * @author ShellTear
 */
import { spawn } from "node:child_process";
import { EventEmitter } from "node:events";

const LOW_WATERMARK_CHUNKS = 16;
const MAX_QUEUED_CHUNKS = 1024;
const DEFAULT_WARMUP_MS = 500;
const MAX_CATCHUP_MS = 200;
const LOOP_MODES = ["off", "track", "queue"];

let trackSeq = 0;
const labelOf = (source) => {
    if (typeof source !== "string") return "buffer";
    return source.length > 80 ? `${source.slice(0, 77)}...` : source;
};

/** Normalisasi input sumber audio jadi `{ source, title }`. `null` kalau kosong / "silence". */
export const normalizeSource = (input) => {
    if (input === undefined || input === null || input === "") return null;
    let item;
    if (typeof input === "string") {
        item = { source: input };
    } else if (Buffer.isBuffer(input) || input instanceof Uint8Array) {
        item = { source: Buffer.from(input) };
    } else if (typeof input === "object" && input.source !== undefined && input.source !== null) {
        const src = input.source;
        if (typeof src !== "string" && !Buffer.isBuffer(src) && !(src instanceof Uint8Array)) {
            throw new TypeError("`source` harus string (path/URL) atau Buffer");
        }
        item = { ...input, source: typeof src === "string" ? src : Buffer.from(src) };
    } else {
        throw new TypeError("Sumber audio harus berupa path/URL (string), Buffer, atau { source, title }");
    }
    if (item.source === "silence") return null;
    if (typeof item.source === "string" && !item.source.trim()) return null;
    item.title = item.title ?? labelOf(item.source);
    item.id = input.id ?? ++trackSeq;
    return item;
};

/**
 * Antrian lagu yang dipakai bersama oleh `ActiveCall` dan `AudioFeeder`.
 * Events: `change`, `skip`, `pause`, `track-start`, `track-end`, `track-error`, `queue-empty`.
 */
export class AudioPlaylist extends EventEmitter {
    #items = [];
    #loop = "off";
    #volume = 1;
    #paused = false;
    /** Item yang sedang diputar (di-set oleh feeder). */
    current = null;

    get loop() {
        return this.#loop;
    }
    set loop(mode) {
        const m = mode === true ? "queue" : mode === false || mode === undefined || mode === null ? "off" : mode;
        if (!LOOP_MODES.includes(m)) throw new RangeError(`loop harus salah satu dari: ${LOOP_MODES.join(", ")}`);
        this.#loop = m;
    }
    get volume() {
        return this.#volume;
    }
    set volume(v) {
        const n = Number(v);
        if (!Number.isFinite(n) || n < 0) throw new RangeError("volume harus angka >= 0");
        this.#volume = Math.min(n, 4);
    }
    get paused() {
        return this.#paused;
    }
    get size() {
        return this.#items.length;
    }
    get items() {
        return [...this.#items];
    }

    /** Tambah satu / banyak sumber ke antrian. Return jumlah antrian sekarang. */
    enqueue(sources, { front = false } = {}) {
        const list = (Array.isArray(sources) ? sources : [sources]).map(normalizeSource).filter(Boolean);
        if (list.length === 0) return this.#items.length;
        if (front) this.#items.unshift(...list);
        else this.#items.push(...list);
        this.emit("change");
        return this.#items.length;
    }
    /** Ambil item berikutnya (dipakai feeder). */
    take() {
        return this.#items.shift() ?? null;
    }
    /** Kosongkan antrian (lagu yang sedang jalan tidak ikut berhenti). Return jumlah yang dibuang. */
    clear() {
        const n = this.#items.length;
        this.#items = [];
        return n;
    }
    /** Lompati lagu yang sedang diputar. */
    skip() {
        this.emit("skip");
    }
    /** Hentikan lagu sekarang dan kosongkan antrian (call tetap hidup, kirim hening). */
    stopAll() {
        this.clear();
        this.emit("skip");
    }
    setPaused(paused) {
        const p = !!paused;
        if (p === this.#paused) return;
        this.#paused = p;
        this.emit("pause", p);
    }
}

export class AudioFeeder {
    sampleRate;
    channels;
    framesPerChunk;
    onChunk;
    source;
    playlist;
    #proc = null;
    #procItem = null;
    #procDone = false;
    #procBytes = 0;
    #token = 0;
    #running = false;
    #pending = Buffer.alloc(0);
    #queue = [];
    #emitTimer = null;
    #nextEmitAtMs = 0;
    #warmupUntilMs = 0;
    #idleAnnounced = true;
    #ffmpegWarned = false;
    #listeners = [];
    droppedChunks = 0;
    underflowChunks = 0;
    silenceChunks = 0;
    bytesProduced = 0;
    chunksEmitted = 0;

    /**
     * @param source sumber awal (string | Buffer | {source,title} | array) — opsional, bisa juga lewat `playlist`.
     * @param playlist playlist bersama; kalau tidak diberikan akan dibuat sendiri.
     */
    constructor(sampleRate, channels, framesPerChunk, onChunk, source = "silence", playlist = new AudioPlaylist()) {
        this.sampleRate = sampleRate;
        this.channels = channels;
        this.framesPerChunk = framesPerChunk;
        this.onChunk = onChunk;
        this.source = source;
        this.playlist = playlist;
        if (source !== undefined && source !== null && source !== "silence") {
            this.playlist.enqueue(source);
        }
    }

    get nowPlaying() {
        return this.#procItem;
    }
    /** true kalau tidak ada lagu yang jalan dan antrian kosong (yang dikirim hanya hening). */
    get idle() {
        return !this.#procItem && this.playlist.size === 0;
    }
    get running() {
        return this.#running;
    }

    start = () => {
        if (this.#running) return;
        this.#running = true;
        const on = (event, fn) => {
            this.playlist.on(event, fn);
            this.#listeners.push([event, fn]);
        };
        on("change", () => this.#pump());
        on("skip", () => this.#skipCurrent());
        on("pause", (paused) => {
            if (!paused) this.#proc?.stdout?.resume();
        });
        this.#nextEmitAtMs = 0;
        this.#pump();
        this.#scheduleNext();
    };

    /** Gate: selama tertutup, yang terkirim hanya hening & lagu tidak maju (dipakai agar lagu baru mulai setelah call tersambung). */
    gateOpen = true;
    setGate = (open) => {
        if (this.gateOpen === !!open) return;
        this.gateOpen = !!open;
        if (this.gateOpen) this.#warmupUntilMs = Date.now() + DEFAULT_WARMUP_MS;
    };

    stop = () => {
        this.#running = false;
        if (this.#emitTimer) {
            clearTimeout(this.#emitTimer);
            this.#emitTimer = null;
        }
        for (const [event, fn] of this.#listeners) this.playlist.off(event, fn);
        this.#listeners = [];
        this.#token += 1; // abaikan event dari proses yang sedang dimatikan
        this.#killProc();
        // capture di-stop engine di tengah lagu (mute / reconnect): kembalikan lagu ke depan antrian
        // supaya diputar lagi saat capture start, bukan hilang begitu saja.
        const interrupted = this.#procItem;
        this.#procItem = null;
        this.playlist.current = null;
        if (interrupted) this.playlist.enqueue(interrupted, { front: true });
        this.#procDone = false;
        this.#pending = Buffer.alloc(0);
        this.#queue = [];
        this.#warmupUntilMs = 0;
    };

    #chunkSamples = () => this.framesPerChunk * this.channels;
    #chunkBytes = () => this.#chunkSamples() * Float32Array.BYTES_PER_ELEMENT;
    #chunkIntervalMs = () => (this.framesPerChunk / this.sampleRate) * 1000;

    #killProc = () => {
        const proc = this.#proc;
        this.#proc = null;
        if (!proc) return;
        try {
            proc.stdout?.destroy();
            proc.stdin?.destroy();
        } catch {}
        try {
            proc.kill("SIGKILL");
        } catch {}
    };

    #inputArgs = (source) => {
        if (Buffer.isBuffer(source)) return ["-i", "pipe:0"];
        if (source.startsWith("lavfi:")) return ["-f", "lavfi", "-i", source.slice("lavfi:".length)];
        if (/^https?:\/\//i.test(source)) {
            return ["-reconnect", "1", "-reconnect_streamed", "1", "-reconnect_delay_max", "5", "-i", source];
        }
        return ["-i", source];
    };

    /** Mulai lagu berikutnya kalau belum ada yang jalan. */
    #pump = () => {
        if (!this.#running || this.#procItem) return;
        if (this.playlist.paused || !this.gateOpen) return;
        const item = this.playlist.take();
        if (!item) return;
        this.#idleAnnounced = false;
        this.#startTrack(item);
    };

    #startTrack = (item) => {
        const token = ++this.#token;
        const isBuffer = Buffer.isBuffer(item.source);
        this.#procItem = item;
        this.playlist.current = item;
        this.#procDone = false;
        this.#procBytes = 0;
        this.#pending = Buffer.alloc(0);
        this.#queue = [];
        this.#warmupUntilMs = Date.now() + DEFAULT_WARMUP_MS;
        const chunkBytes = this.#chunkBytes();
        const chunkSamples = this.#chunkSamples();
        let proc;
        try {
            proc = spawn(
                "ffmpeg",
                [
                    "-hide_banner",
                    "-loglevel", "error",
                    ...(isBuffer ? [] : ["-nostdin"]),
                    "-thread_queue_size", "512",
                    ...this.#inputArgs(item.source),
                    "-vn",
                    "-f", "f32le",
                    "-ac", String(this.channels),
                    "-ar", String(this.sampleRate),
                    "pipe:1",
                ],
                { stdio: [isBuffer ? "pipe" : "ignore", "pipe", "pipe"] }
            );
        } catch (err) {
            this.#failTrack(token, err);
            return;
        }
        this.#proc = proc;
        this.playlist.emit("track-start", item);

        if (isBuffer) {
            proc.stdin.on("error", () => {}); // EPIPE kalau ffmpeg keburu selesai / di-skip
            proc.stdin.end(item.source);
        }
        proc.stdout.on("data", (chunk) => {
            if (token !== this.#token) return;
            this.#procBytes += chunk.length;
            this.#pending = Buffer.concat([this.#pending, chunk]);
            while (this.#pending.length >= chunkBytes) {
                if (this.#queue.length >= MAX_QUEUED_CHUNKS) {
                    this.#proc?.stdout.pause();
                    break;
                }
                const frame = this.#pending.subarray(0, chunkBytes);
                this.#pending = this.#pending.subarray(chunkBytes);
                const out = new Float32Array(chunkSamples);
                out.set(new Float32Array(frame.buffer, frame.byteOffset, chunkSamples));
                this.bytesProduced += chunkBytes;
                this.#queue.push(out);
            }
        });
        proc.stdout.on("end", () => {
            if (token !== this.#token) return;
            // sisa frame yang belum penuh: padding hening supaya ekor lagu tidak terpotong
            if (this.#pending.length >= Float32Array.BYTES_PER_ELEMENT) {
                const usable = this.#pending.length - (this.#pending.length % Float32Array.BYTES_PER_ELEMENT);
                const bytes = Buffer.from(this.#pending.subarray(0, usable));
                const out = new Float32Array(chunkSamples);
                out.set(new Float32Array(bytes.buffer, bytes.byteOffset, usable / Float32Array.BYTES_PER_ELEMENT).subarray(0, chunkSamples));
                this.#queue.push(out);
            }
            this.#pending = Buffer.alloc(0);
            this.#procDone = true;
        });
        proc.stderr.on("data", (chunk) => {
            if (token !== this.#token) return;
            process.stderr.write(`[AudioFeeder] ${chunk.toString().trim()}\n`);
        });
        proc.on("error", (err) => {
            // Tanpa handler ini, ffmpeg yang tidak ada (ENOENT) bikin 'error' tak tertangkap
            // dan seluruh proses bot crash. Sekarang cukup lagu ini yang dilewati.
            if (token !== this.#token) return;
            if (!this.#ffmpegWarned) {
                this.#ffmpegWarned = true;
                process.stderr.write(`[AudioFeeder] Gagal menjalankan ffmpeg: ${err.message}\n`);
                process.stderr.write(`[AudioFeeder] Pastikan ffmpeg terinstal & tersedia di PATH sistem (cek dengan: ffmpeg -version).\n`);
            }
            this.#failTrack(token, err);
        });
        proc.on("close", (code) => {
            if (token !== this.#token) return;
            if (code !== 0 && code !== null) {
                process.stderr.write(`[AudioFeeder] ffmpeg exited with code=${code}\n`);
                if (this.#procBytes === 0) {
                    this.#failTrack(token, new Error(`ffmpeg exited with code ${code}`));
                    return;
                }
            }
            this.#procDone = true;
        });
    };

    #failTrack = (token, err) => {
        if (token !== this.#token) return;
        const item = this.#procItem;
        this.#token += 1;
        this.#killProc();
        this.#queue = [];
        this.#pending = Buffer.alloc(0);
        this.playlist.emit("track-error", item, err);
        this.#finishTrack(item, { error: err });
    };

    #skipCurrent = () => {
        const item = this.#procItem;
        if (!item) return;
        this.#token += 1;
        this.#killProc();
        this.#queue = [];
        this.#pending = Buffer.alloc(0);
        this.#finishTrack(item, { skipped: true });
    };

    #finishTrack = (item, info) => {
        this.#procItem = null;
        this.#procDone = false;
        this.playlist.current = null;
        if (item) this.playlist.emit("track-end", item, info);
        if (item && !info.skipped && !info.error) {
            if (this.playlist.loop === "track") this.playlist.enqueue(item, { front: true });
            else if (this.playlist.loop === "queue") this.playlist.enqueue(item);
        }
        this.#pump();
        if (!this.#procItem && this.playlist.size === 0 && !this.#idleAnnounced) {
            this.#idleAnnounced = true;
            this.playlist.emit("queue-empty");
        }
    };

    #scheduleNext = () => {
        if (!this.#running) return;
        const now = Date.now();
        // kalau event loop sempat macet lama, jangan kirim frame beruntun untuk "mengejar"
        if (this.#nextEmitAtMs === 0 || now - this.#nextEmitAtMs > MAX_CATCHUP_MS) this.#nextEmitAtMs = now;
        const delayMs = Math.max(0, this.#nextEmitAtMs - now);
        this.#emitTimer = setTimeout(() => {
            this.#emitTimer = null;
            if (!this.#running) return;
            try {
                this.#flushOne();
            } catch (err) {
                process.stderr.write(`[AudioFeeder] error saat kirim frame: ${err?.message ?? err}\n`);
            }
            this.#nextEmitAtMs += this.#chunkIntervalMs();
            this.#scheduleNext();
        }, delayMs);
    };

    #silence = () => new Float32Array(this.#chunkSamples());

    #flushOne = () => {
        let chunk = null;
        if (!this.playlist.paused && this.gateOpen) {
            if (!this.#procItem) this.#pump();
            if (this.#procItem) {
                if (this.#queue.length > 0) {
                    const warming = this.#queue.length < LOW_WATERMARK_CHUNKS && !this.#procDone && Date.now() < this.#warmupUntilMs;
                    if (!warming) chunk = this.#queue.shift();
                } else if (this.#procDone) {
                    // lagu benar-benar habis: lanjut ke antrian berikutnya (atau hening)
                    this.#finishTrack(this.#procItem, {});
                } else if (Date.now() >= this.#warmupUntilMs) {
                    this.underflowChunks += 1;
                }
            }
        }
        if (chunk) {
            const volume = this.playlist.volume;
            if (volume !== 1) {
                const scaled = new Float32Array(chunk.length);
                for (let i = 0; i < chunk.length; i += 1) {
                    const v = chunk[i] * volume;
                    scaled[i] = v > 1 ? 1 : v < -1 ? -1 : v;
                }
                chunk = scaled;
            }
        } else {
            chunk = this.#silence();
            this.silenceChunks += 1;
        }
        this.chunksEmitted += 1;
        this.onChunk(chunk);
        if (this.#proc?.stdout?.isPaused() && !this.playlist.paused && this.#queue.length <= MAX_QUEUED_CHUNKS / 4) {
            this.#proc.stdout.resume();
        }
    };
}
