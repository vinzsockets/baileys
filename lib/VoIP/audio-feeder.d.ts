import { EventEmitter } from 'node:events';
/** Sumber audio: path file, URL http(s), `lavfi:<filter>`, Buffer, atau objek `{ source, title }`. `"silence"` diabaikan. */
export type AudioSourceInput = string | Buffer | Uint8Array | {
    source: string | Buffer | Uint8Array;
    title?: string;
    [key: string]: unknown;
};
export type AudioLoopMode = 'off' | 'track' | 'queue';
export type AudioTrack = {
    id: number;
    title: string;
    source: string | Buffer;
    [key: string]: unknown;
};
export type TrackEndInfo = {
    skipped?: boolean;
    error?: Error;
};
export declare const normalizeSource: (input: AudioSourceInput | null | undefined) => AudioTrack | null;
/** Antrian lagu bersama antara `ActiveCall` dan `AudioFeeder`. */
export declare class AudioPlaylist extends EventEmitter {
    current: AudioTrack | null;
    get loop(): AudioLoopMode;
    set loop(mode: AudioLoopMode | boolean | null | undefined);
    get volume(): number;
    set volume(v: number);
    get paused(): boolean;
    get size(): number;
    get items(): AudioTrack[];
    enqueue(sources: AudioSourceInput | AudioSourceInput[], options?: {
        front?: boolean;
    }): number;
    take(): AudioTrack | null;
    clear(): number;
    skip(): void;
    stopAll(): void;
    setPaused(paused: boolean): void;
}
export declare class AudioFeeder {
    #private;
    readonly sampleRate: number;
    readonly channels: number;
    readonly framesPerChunk: number;
    readonly onChunk: (chunk: Float32Array) => void;
    readonly source: AudioSourceInput | AudioSourceInput[];
    readonly playlist: AudioPlaylist;
    droppedChunks: number;
    underflowChunks: number;
    silenceChunks: number;
    bytesProduced: number;
    chunksEmitted: number;
    constructor(sampleRate: number, channels: number, framesPerChunk: number, onChunk: (chunk: Float32Array) => void, source?: AudioSourceInput | AudioSourceInput[], playlist?: AudioPlaylist);
    get nowPlaying(): AudioTrack | null;
    get idle(): boolean;
    get running(): boolean;
    start: () => void;
    stop: () => void;
}
