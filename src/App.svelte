<script lang="ts">
  import { onMount } from 'svelte';
  import { route, initRouter } from './lib/router.svelte';
  import { t, getLang, onLangChange } from './lib/i18n';
  import TabBar from './components/TabBar.svelte';
  import Today from './routes/Today.svelte';
  import Placeholder from './routes/Placeholder.svelte';

  let lang = $state(getLang());
  onMount(() => {
    const stopRoute = initRouter();
    const stopLang = onLangChange(() => (lang = getLang()));
    return () => { stopRoute(); stopLang(); };
  });
  $effect(() => { document.documentElement.lang = lang; document.title = t('app.name', lang); });
</script>

<div class="shell">
  <main>
    {#if route.tab === 'today'}
      <Today {lang} />
    {:else}
      <Placeholder {lang} tab={route.tab} />
    {/if}
  </main>
  <TabBar {lang} />
</div>

<style>
  .shell { display: flex; flex-direction: column; min-height: 100dvh; }
  main {
    flex: 1;
    padding: calc(var(--safe-t) + var(--s-4)) calc(var(--safe-r) + var(--s-4))
      calc(var(--tabbar-h) + var(--safe-b) + var(--s-4)) calc(var(--safe-l) + var(--s-4));
  }
</style>
