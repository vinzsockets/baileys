import { EventEmitter } from 'node:events';
import type { AudioLoopMode, AudioPlaylist, AudioSourceInput, AudioTrack, TrackEndInfo } from './audio-feeder.js';
import type { CallEvents, CallOptions } from './types.js';
export { CallState } from './types.js';
export type { CallEvents, CallOptions, GroupCallOptions } from './types.js';
import type { GroupCallOptions } from './types.js';
export type { AudioLoopMode, AudioSourceInput, AudioTrack, TrackEndInfo } from './audio-feeder.js';
export declare class ActiveCall extends EventEmitter {
    readonly callId: string;
    readonly engine: unknown;
    /** true kalau panggilan grup (`VoipClient.callGroup`). */
    isGroup: boolean;
    groupJid: string | null;
    /** Peserta yang diundang (jid LID) pada panggilan grup. */
    participants: string[];
    /** Antrian audio (dipakai bersama feeder). */
    readonly playlist: AudioPlaylist;
    constructor(callId: string, engine: unknown, options?: number | {
        durationMs?: number;
        idleTimeoutMs?: number;
    });
    on<K extends keyof CallEvents>(event: K, listener: CallEvents[K]): this;
    once<K extends keyof CallEvents>(event: K, listener: CallEvents[K]): this;
    get state(): number;
    get ended(): boolean;
    end: () => void;
    mute: (muted: boolean) => void;
    waitForEnd: () => Promise<string>;
    /** Putar sekarang (menyela lagu yang jalan, antrian utuh). Resolve saat lagu ini selesai. `"silence"` = stop(). */
    play: (source: AudioSourceInput, options?: {
        queue?: boolean;
    }) => Promise<TrackEndInfo & {
        cleared?: boolean;
        ended?: boolean;
    }>;
    /** Tambah lagu ke antrian; return jumlah antrian. Call tidak putus walau antrian habis. */
    enqueue: (sources: AudioSourceInput | AudioSourceInput[]) => number;
    skip: () => void;
    /** Hentikan lagu + kosongkan antrian; call tetap tersambung (kirim hening). */
    stop: () => void;
    clearQueue: () => number;
    pause: () => void;
    resume: () => void;
    setVolume: (volume: number) => void;
    setLoop: (mode: AudioLoopMode | boolean) => void;
    get volume(): number;
    get loop(): AudioLoopMode;
    get paused(): boolean;
    get nowPlaying(): AudioTrack | null;
    get queue(): AudioTrack[];
    get idle(): boolean;
    get audioStats(): {
        chunksEmitted: number;
        silenceChunks: number;
        underflowChunks: number;
        bytesProduced: number;
    } | null;
    waitForIdle: () => Promise<void>;
}
export declare class VoipClient {
    constructor(config?: {
        resourcesPath?: string;
    });
    /** Hubungkan ke socket Baileys yang sudah ada (`sock`). */
    connectWithSocket: (sock: unknown) => Promise<void>;
    call: (phoneNumber: string, options?: CallOptions) => Promise<ActiveCall>;
    /** Panggilan suara grup. `participants` kosong = semua anggota (maks `maxParticipants`, default 31). */
    callGroup: (groupJid: string, options?: GroupCallOptions) => Promise<ActiveCall>;
    get activeCall(): ActiveCall | null;
    disconnect: () => void;
}
