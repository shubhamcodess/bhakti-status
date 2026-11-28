// The "send this video to WhatsApp" flow, used by the results list and by links shared in from YouTube.
import * as native from './native';
import { toast } from './toast.svelte';
import { getLang, t } from './i18n';

export type Phase = 'idle' | 'working' | 'ready' | 'error';
export const flow = $state({
  open: false, phase: 'idle' as Phase, step: 'finding' as native.Step,
  title: '', thumb: '', videoId: '', url: '', errorCode: '' as native.ErrorCode | '',
});

let busy = false;

export function openMeta(title: string, thumb: string) { flow.title = title; flow.thumb = thumb; }

function shareNow(videoId: string) {
  const lang = getLang();
  const r = native.share(videoId);
  if (r === 'whatsapp') toast('success', t('toast.whatsapp', lang));
  else if (r === 'business') toast('success', t('toast.business', lang));
  else if (r === 'chooser') toast('info', t('toast.chooser', lang));
  else toast('error', t('toast.shareFail', lang));
}

/** Download the video at `url`, then open WhatsApp's share screen with it. */
export async function startShare(url: string, meta?: { title: string; thumb: string }): Promise<void> {
  if (busy) return;
  busy = true;
  Object.assign(flow, { open: true, phase: 'working', step: 'finding', url, errorCode: '', videoId: '', title: meta?.title ?? '', thumb: meta?.thumb ?? '' });
  pushSheetState();
  try {
    const ready = await native.prepare(url, (p) => {
      flow.step = p.step;
      if (p.title) flow.title = p.title;
      if (p.thumb) flow.thumb = p.thumb;
    });
    Object.assign(flow, { phase: 'ready', videoId: ready.videoId, title: ready.title || flow.title, thumb: ready.thumb || flow.thumb });
    if (flow.open) shareNow(ready.videoId); // the sheet was closed meanwhile: do not pop WhatsApp open
  } catch (e) {
    flow.phase = 'error';
    flow.errorCode = e instanceof native.NativeError ? e.code : 'unknown';
  } finally { busy = false; }
}

export function shareAgain() { if (flow.videoId) shareNow(flow.videoId); }
export function retry() { if (flow.url) void startShare(flow.url, { title: flow.title, thumb: flow.thumb }); }

// Android back closes the sheet first.
function pushSheetState() { history.pushState({ app: true, sheet: true }, ''); }
export function closeSheet(fromPopstate = false) {
  if (!flow.open) return;
  flow.open = false;
  if (!fromPopstate && history.state?.sheet) history.back();
}
if (typeof window !== 'undefined') addEventListener('popstate', () => { if (flow.open) closeSheet(true); });
