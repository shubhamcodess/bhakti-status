// Self-update state: checked once per app start against the latest GitHub release (see Updater.kt).
import * as native from './native';

export type UpdPhase = 'idle' | 'checking' | 'latest' | 'available' | 'downloading' | 'permission' | 'installing' | 'error';

export const upd = $state({
  phase: 'idle' as UpdPhase, current: '', latest: '', sizeKb: 0, pct: 0, errorCode: '' as native.ErrorCode | '',
});

let checked = false;

export async function checkForUpdate(force = false): Promise<void> {
  if (!native.hasBridge()) return;
  if (checked && !force) return;
  checked = true;
  if (upd.phase === 'downloading') return;
  upd.phase = 'checking';
  try {
    const r = await native.checkUpdate();
    Object.assign(upd, { current: r.current, latest: r.latest, sizeKb: r.sizeKb, phase: r.available ? 'available' : 'latest', errorCode: '' });
  } catch (e) {
    upd.phase = 'error';
    upd.errorCode = e instanceof native.NativeError ? e.code : 'unknown';
  }
}

export async function installUpdate(): Promise<void> {
  if (upd.phase === 'downloading') return;
  Object.assign(upd, { phase: 'downloading', pct: 0, errorCode: '' });
  try {
    const r = await native.installUpdate((p) => { upd.pct = p; });
    upd.phase = r; // 'installing' or 'permission' (user allows installs, then taps Update again)
  } catch (e) {
    upd.phase = 'error';
    upd.errorCode = e instanceof native.NativeError ? e.code : 'unknown';
  }
}
