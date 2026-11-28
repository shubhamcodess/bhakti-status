<script lang="ts">
  import { onMount } from 'svelte';
  import { hasBridge } from '../lib/native';
  import { upd, checkForUpdate, installUpdate } from '../lib/update.svelte';
  import { t, type Lang } from '../lib/i18n';

  let { lang, footer = false }: { lang: Lang; footer?: boolean } = $props();
  onMount(() => { if (!footer) void checkForUpdate(); });

  const mb = $derived((upd.sizeKb / 1024).toFixed(1));
  const showBanner = $derived(['available', 'downloading', 'permission', 'installing'].includes(upd.phase) || (upd.phase === 'error' && !!upd.latest));
  const errText = $derived(
    upd.errorCode === 'signature' ? t('update.errSignature', lang) : upd.errorCode === 'network' ? t('update.errNetwork', lang) : t('update.errOther', lang),
  );
</script>

{#if !footer && showBanner}
  <section class="upd glass" aria-live="polite">
    <strong>{t('update.available', lang, { v: upd.latest })}</strong>
    {#if upd.phase === 'downloading'}
      <p>{t('update.downloading', lang, { pct: upd.pct })}</p>
      <div class="bar" role="progressbar" aria-valuenow={upd.pct} aria-valuemin="0" aria-valuemax="100"><span style={`width:${upd.pct}%`}></span></div>
    {:else if upd.phase === 'permission'}
      <p>{t('update.permission', lang)}</p>
      <button class="btn primary" onclick={installUpdate}>{t('update.cta', lang)}</button>
    {:else if upd.phase === 'installing'}
      <p>{t('update.installing', lang)}</p>
    {:else if upd.phase === 'error'}
      <p>{errText}</p>
      <button class="btn primary" onclick={installUpdate}>{t('update.retry', lang)}</button>
    {:else}
      <p>{t('update.size', lang, { mb })}</p>
      <button class="btn primary" onclick={installUpdate}>{t('update.cta', lang)}</button>
    {/if}
  </section>
{/if}

{#if footer && hasBridge()}
  <footer class="ver">
    <span>{t('update.version', lang, { v: upd.current || '…' })}</span>
    {#if upd.phase === 'checking'}
      <span>{t('update.checking', lang)}</span>
    {:else if upd.phase === 'latest'}
      <span>{t('update.latest', lang)}</span>
      <button class="link" onclick={() => checkForUpdate(true)}>{t('update.check', lang)}</button>
    {:else if upd.phase === 'error' && !upd.latest}
      <span>{t('update.errNetwork', lang)}</span>
      <button class="link" onclick={() => checkForUpdate(true)}>{t('update.check', lang)}</button>
    {:else if upd.phase === 'idle'}
      <button class="link" onclick={() => checkForUpdate(true)}>{t('update.check', lang)}</button>
    {/if}
  </footer>
{/if}

<style>
  .upd { border-radius: var(--r-2); padding: var(--s-4); margin-bottom: var(--s-4); background: rgba(105, 219, 124, 0.16); }
  .upd p { margin: var(--s-1) 0 var(--s-3); color: var(--text-dim); }
  .upd .btn { width: 100%; }
  .bar { height: 10px; border-radius: var(--r-pill); background: var(--glass-strong); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--gold); transition: width 0.2s; }
  .ver { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--s-2); margin: var(--s-5) 0 var(--s-3); color: var(--text-dim); font-size: var(--fs-sm); }
  .link { min-height: var(--tap); padding: 0 var(--s-3); background: none; border: 0; color: var(--gold); text-decoration: underline; font-size: var(--fs-sm); }
</style>
