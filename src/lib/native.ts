// Typed wrapper around the Android bridge (window.Bhakti, see Bridge.kt).
// Outside the Android app (desktop dev, browser, tests) a small mock answers instead, so the UI can be developed anywhere.

export interface VideoItem { url: string; title: string; channel: string; duration: number; thumb: string; short: boolean }
export type Step = 'finding' | 'downloading' | 'preparing';
export interface Progress { step: Step; title?: string; thumb?: string; pct?: number }
export interface Ready { videoId: string; sizeKb: number; title: string; thumb: string }
export type ErrorCode = 'too_long' | 'network' | 'no_stream' | 'unsupported' | 'signature' | 'corrupt' | 'unknown';
export class NativeError extends Error { constructor(public code: ErrorCode, message = '') { super(message || code); } }
export type ShareResult = 'whatsapp' | 'business' | 'chooser' | 'error';
export interface UpdateInfo { available: boolean; current: string; latest: string; sizeKb: number }
export type InstallResult = 'installing' | 'permission';

interface Bridge {
  search(id: string, query: string): void;
  prepare(id: string, url: string): void;
  share(videoId: string): string;
  takePending(): string;
  checkUpdate(id: string): void;
  installUpdate(id: string): void;
}
type Ev =
  | { id: string; type: 'results'; items: VideoItem[] }
  | ({ id: string; type: 'progress' } & Progress)
  | ({ id: string; type: 'ready' } & Ready)
  | ({ id: string; type: 'update' } & UpdateInfo)
  | { id: string; type: 'error'; code: ErrorCode; message: string }
  | { type: 'incoming'; url: string };

declare global { interface Window { Bhakti?: Bridge; __bhakti?: (e: Ev) => void } }

type Pending = { resolve: (v: any) => void; reject: (e: Error) => void; onProgress?: (p: Progress) => void };
const pending = new Map<string, Pending>();
const incomingListeners = new Set<(url: string) => void>();
let seq = 0;

if (typeof window !== 'undefined') {
  window.__bhakti = (e) => {
    if (e.type === 'incoming') { incomingListeners.forEach((f) => f(e.url)); return; }
    const p = pending.get(e.id);
    if (!p) return;
    if (e.type === 'progress') p.onProgress?.(e);
    else { pending.delete(e.id); if (e.type === 'error') p.reject(new NativeError(e.code, e.message)); else p.resolve(e.type === 'results' ? e.items : e); }
  };
}

export const hasBridge = () => typeof window !== 'undefined' && !!window.Bhakti;
const nextId = () => `r${++seq}`;

export function search(query: string): Promise<VideoItem[]> {
  if (!hasBridge()) return mock.search(query);
  return new Promise((resolve, reject) => { const id = nextId(); pending.set(id, { resolve, reject }); window.Bhakti!.search(id, query); });
}

export function prepare(url: string, onProgress: (p: Progress) => void): Promise<Ready> {
  if (!hasBridge()) return mock.prepare(url, onProgress);
  return new Promise((resolve, reject) => { const id = nextId(); pending.set(id, { resolve, reject, onProgress }); window.Bhakti!.prepare(id, url); });
}

export function share(videoId: string): ShareResult {
  if (!hasBridge()) return 'error';
  const r = window.Bhakti!.share(videoId);
  return r === 'whatsapp' || r === 'business' || r === 'chooser' ? r : 'error';
}

/** Asks GitHub for the latest release. Outside Android there is nothing to update. */
export function checkUpdate(): Promise<UpdateInfo> {
  if (!hasBridge()) return Promise.resolve({ available: false, current: 'dev', latest: '', sizeKb: 0 });
  return new Promise((resolve, reject) => { const id = nextId(); pending.set(id, { resolve, reject }); window.Bhakti!.checkUpdate(id); });
}

/** Downloads the newer APK and opens Android's installer. */
export function installUpdate(onPct: (pct: number) => void): Promise<InstallResult> {
  if (!hasBridge()) return Promise.reject(new NativeError('unsupported'));
  return new Promise((resolve, reject) => {
    const id = nextId();
    pending.set(id, { resolve: (e: { result: InstallResult }) => resolve(e.result), reject, onProgress: (p) => onPct(p.pct ?? 0) });
    window.Bhakti!.installUpdate(id);
  });
}

/** Links shared into the app from YouTube: live ones, and one that arrived before the UI loaded. */
export function onIncoming(cb: (url: string) => void): () => void {
  incomingListeners.add(cb);
  const early = hasBridge() ? window.Bhakti!.takePending() : '';
  if (early) queueMicrotask(() => cb(early));
  return () => incomingListeners.delete(cb);
}

// ---- mock for desktop/browser development ----
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const mock = {
  async search(query: string): Promise<VideoItem[]> {
    await wait(700);
    const base = query.length % 3;
    return Array.from({ length: 10 }, (_, i) => ({
      url: `https://youtu.be/mock${i}`,
      title: `${query} | Bhakti status video ${i + 1}`,
      channel: ['Bhakti Dhara', 'Shiv Bhakti', 'Sacred Chants'][(i + base) % 3],
      duration: [18, 22, 30, 45, 58, 25, 40, 33, 52, 29][i],
      thumb: '',
      short: i < 6,
    }));
  },
  async prepare(url: string, onProgress: (p: Progress) => void): Promise<Ready> {
    onProgress({ step: 'finding' }); await wait(700);
    if (url.includes('toolong')) throw new NativeError('too_long');
    onProgress({ step: 'downloading', title: 'Hanuman ji WhatsApp status video' }); await wait(1200);
    onProgress({ step: 'preparing' }); await wait(600);
    return { videoId: 'mock', sizeKb: 1350, title: 'Hanuman ji WhatsApp status video', thumb: '' };
  },
};
