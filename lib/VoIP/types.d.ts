/**
 * Shared type definitions for baileys-caller.
 *
 * @author ShellTear
 */
import type { AudioLoopMode, AudioSourceInput, AudioTrack, TrackEndInfo } from './audio-feeder.js';
/** Audio stream configuration reported by the WASM. */
export type AudioConfig = {
    sampleRate: number;
    channels: number;
    bitsPerSample: number;
    framesPerChunk: number;
};
/** Options for placing a call (`VoipClient.call(phoneNumber, opts)`). */
export type CallOptions = {
    /**
     * Audio awal: path file / URL / `lavfi:...` / Buffer / `{ source, title }`, atau array untuk playlist.
     * `"silence"` = tanpa audio (hening). Lagu lain bisa ditambah kapan saja lewat `call.play()` / `call.enqueue()`.
     */
    audioSource?: AudioSourceInput | AudioSourceInput[];
    /** Batas keras durasi call dalam ms. Default `0` = tanpa batas (dulu 120000). */
    durationMs?: number;
    /** Tutup call otomatis kalau tidak ada audio selama N ms setelah tersambung. Default 120000, `0` = nonaktif. */
    idleTimeoutMs?: number;
    /** `"off"` | `"track"` | `"queue"` (`true` = `"queue"`). */
    loop?: AudioLoopMode | boolean;
    /** 0..4, default 1. */
    volume?: number;
};
/** Options for placing a group call (`VoipClient.callGroup(groupJid, opts)`). */
export type GroupCallOptions = CallOptions & {
    /** Peserta yang diundang (jid / nomor / objek peserta grup). Kosong = semua anggota grup selain bot. */
    participants?: Array<string | { id?: string; lid?: string; phoneNumber?: string; jid?: string }>;
    /** true = panggilan grup senyap (tanpa dering, anggota bergabung sendiri). */
    lightweight?: boolean;
    /** Maks peserta diundang, 1..31 (default 31). */
    maxParticipants?: number;
    /** Nama yang tampil di notifikasi panggilan (default subjek grup). */
    chatName?: string;
};
/** Events emitted by an `ActiveCall`. */
export type CallEvents = {
    ringing: () => void;
    connected: () => void;
    /** Lagu mulai diputar. */
    'track-start': (track: AudioTrack) => void;
    /** Lagu selesai / di-skip / gagal. Call TIDAK putus. */
    'track-end': (track: AudioTrack, info: TrackEndInfo) => void;
    /** Semua lagu habis; call tetap hidup dan mengirim hening sampai ada lagu baru. */
    'queue-empty': () => void;
    /** Audio gagal diputar (mis. file rusak / ffmpeg tidak ada). Lagu dilewati. */
    'audio-error': (err: Error, track: AudioTrack | null) => void;
    /** Call ditutup karena idle terlalu lama (`idleTimeoutMs`). */
    'idle-timeout': () => void;
    /** 16 kHz mono Float32 PCM frame from the remote peer. */
    audio: (pcm: Float32Array) => void;
    /** Reason: `"hangup"` | `"timeout"` | `"rejected"` | `"remote_end"` | `"disconnect"` | etc. */
    ended: (reason: string) => void;
    error: (err: Error) => void;
};
/** Top-level SDK configuration. */
export type VoipSdkConfig = {
    /** Path to a Baileys multi-file auth state directory. */
    authDir: string;
};
/** Mirrors the WhatsApp WASM `CallState` enum. */
export declare const CallState: {
    readonly Idle: 0;
    readonly Calling: 1;
    readonly PreacceptReceived: 2;
    readonly ReceivedCall: 3;
    readonly AcceptSent: 4;
    readonly AcceptReceived: 5;
    readonly Active: 6;
    readonly ActiveElsewhere: 7;
    readonly Ending: 13;
};
export type CallState = (typeof CallState)[keyof typeof CallState];
/** Relay list update payload from WASM call event 156. */
export type RelayListUpdate = {
    relay_key: string;
    relay_tokens: string[];
    auth_tokens?: string[];
    enable_edgeray_dtls_active_mode?: boolean;
    relays: ReadonlyArray<{
        relay_id: number;
        relay_name: string;
        token_id: number;
        auth_token_id?: number;
        addresses: ReadonlyArray<{
            protocol: number;
            ipv4?: string;
            ipv6?: string;
            port?: number;
            port_v6?: number;
        }>;
    }>;
};
