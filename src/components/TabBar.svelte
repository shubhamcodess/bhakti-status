<script lang="ts">
  import { route, goTab, TABS, type Tab } from '../lib/router.svelte';
  import { t, type Lang } from '../lib/i18n';
  let { lang }: { lang: Lang } = $props();
  const icons: Record<Tab, string> = { today: '🪔', reels: '▶', search: '🔍', saved: '♡' };
</script>

<nav aria-label={t('nav.label', lang)}>
  {#each TABS as tab}
    <button type="button" aria-current={route.tab === tab ? 'page' : undefined} onclick={() => goTab(tab)}>
      <span class="ico" aria-hidden="true">{icons[tab]}</span>
      <span class="lbl">{t(`tab.${tab}`, lang)}</span>
    </button>
  {/each}
</nav>

<style>
  nav {
    position: fixed; inset: auto 0 0 0;
    display: grid; grid-template-columns: repeat(4, 1fr);
    height: calc(var(--tabbar-h) + var(--safe-b));
    padding: 0 var(--safe-r) var(--safe-b) var(--safe-l);
    background: var(--surface); border-top: 1px solid var(--border);
  }
  button {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
    min-height: var(--tap); background: none; border: 0; color: var(--text-dim);
  }
  button[aria-current='page'] { color: var(--accent); font-weight: 700; }
  .ico { font-size: 1.35rem; line-height: 1; }
  .lbl { font-size: var(--fs-sm); }
</style>
