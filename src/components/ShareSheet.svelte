<script lang="ts">
  import { flow, closeSheet, shareAgain, retry } from '../lib/flow.svelte';
  import { t, type Lang } from '../lib/i18n';
  let { lang }: { lang: Lang } = $props();
  const steps = ['finding', 'downloading', 'preparing'] as const;
  const idx = $derived(steps.indexOf(flow.step));
</script>

{#if flow.open}
  <div class="scrim" onclick={() => closeSheet()} role="presentation"></div>
  <div class="sheet glass" role="dialog" aria-modal="true" aria-label={t('sheet.title', lang)}>
    <div class="grab" aria-hidden="true"></div>
    <div class="head">
      <span class="thumb">
        {#if flow.thumb}<img src={flow.thumb} alt="" />{:else}<span aria-hidden="true">🪔</span>{/if}
      </span>
      <span class="ttl">{flow.title || t('sheet.title', lang)}</span>
      <button class="x" onclick={() => closeSheet()} aria-label={t('sheet.close', lang)}>✕</button>
    </div>

    {#if flow.phase === 'working'}
      <ol class="steps">
        {#each steps as s, i}
          <li class:done={i < idx} class:now={i === idx}>
            <span class="mark" aria-hidden="true">{#if i < idx}✓{:else if i === idx}<i class="spin"></i>{:else}{i + 1}{/if}</span>
            <span>{t(`sheet.${s}`, lang)}</span>
          </li>
        {/each}
      </ol>
    {:else if flow.phase === 'ready'}
      <p class="ok">✓ {t('sheet.ready', lang)}. {t('sheet.hint', lang)}</p>
      <button class="btn whatsapp wide" onclick={shareAgain}>{t('sheet.again', lang)}</button>
    {:else if flow.phase === 'error'}
      <p class="err">{t(`err.${flow.errorCode || 'unknown'}`, lang)}</p>
      <button class="btn primary wide" onclick={retry}>{t('sheet.retry', lang)}</button>
    {/if}
  </div>
{/if}

<style>
  .scrim { position: fixed; inset: 0; z-index: 30; background: rgba(10, 2, 2, 0.55); animation: fade 0.2s ease; }
  .sheet {
    position: fixed; z-index: 40; left: 0; right: 0; bottom: 0; max-width: 560px; margin: 0 auto;
    border-radius: var(--r-3) var(--r-3) 0 0; padding: var(--s-2) var(--s-4) calc(var(--safe-b) + var(--s-5));
    background: rgba(60, 16, 12, 0.72); animation: rise 0.28s ease;
  }
  .grab { width: 44px; height: 5px; border-radius: 3px; background: rgba(255, 255, 255, 0.35); margin: var(--s-1) auto var(--s-3); }
  .head { display: flex; align-items: center; gap: var(--s-3); margin-bottom: var(--s-4); }
  .thumb { flex: none; width: 76px; height: 48px; border-radius: var(--r-1); overflow: hidden; background: rgba(0, 0, 0, 0.35); display: grid; place-items: center; }
  .thumb img { width: 100%; height: 100%; object-fit: cover; }
  .ttl { flex: 1; font-weight: 650; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .x { flex: none; width: var(--tap); height: var(--tap); border-radius: 50%; border: 1px solid var(--glass-border); background: var(--glass); }
  .steps { list-style: none; margin: 0 0 var(--s-2); padding: 0; display: grid; gap: var(--s-3); }
  .steps li { display: flex; align-items: center; gap: var(--s-3); color: var(--text-dim); }
  .steps li.now { color: var(--text); font-weight: 650; }
  .steps li.done { color: var(--green); }
  .mark { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; border: 1px solid var(--glass-border); background: var(--glass); font-size: 0.85rem; }
  .done .mark { background: var(--green); color: var(--green-ink); border-color: transparent; font-weight: 800; }
  .spin { width: 16px; height: 16px; border-radius: 50%; border: 3px solid rgba(255, 255, 255, 0.25); border-top-color: var(--gold); animation: turn 0.8s linear infinite; }
  .ok { margin: 0 0 var(--s-4); color: var(--text); }
  .err { margin: 0 0 var(--s-4); color: var(--danger); font-weight: 600; }
  .wide { width: 100%; }
  @keyframes rise { from { transform: translateY(100%); } to { transform: none; } }
  @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes turn { to { transform: rotate(360deg); } }
</style>
