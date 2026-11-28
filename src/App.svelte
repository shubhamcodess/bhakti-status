<script lang="ts">
  import { onMount } from 'svelte';
  import { route, initRouter } from './lib/router.svelte';
  import { t, getLang, onLangChange } from './lib/i18n';
  import { onIncoming } from './lib/native';
  import { startShare } from './lib/flow.svelte';
  import { toast } from './lib/toast.svelte';
  import Home from './routes/Home.svelte';
  import Results from './routes/Results.svelte';
  import ShareSheet from './components/ShareSheet.svelte';
  import Toasts from './components/Toasts.svelte';

  let lang = $state(getLang());
  onMount(() => {
    const stopRoute = initRouter();
    const stopLang = onLangChange(() => (lang = getLang()));
    // a link shared from YouTube (Share, then Bhakti Status)
    const stopIncoming = onIncoming((url) => { toast('info', t('toast.incoming', getLang())); void startShare(url); });
    return () => { stopRoute(); stopLang(); stopIncoming(); };
  });
  $effect(() => { document.documentElement.lang = lang; document.title = t('app.name', lang); });
</script>

<main>
  {#if route.current.name === 'results'}
    <Results {lang} r={route.current} />
  {:else}
    <Home {lang} />
  {/if}
</main>
<ShareSheet {lang} />
<Toasts />

<style>
  main {
    max-width: 640px; margin: 0 auto;
    padding: calc(var(--safe-t) + var(--s-4)) calc(var(--safe-r) + var(--s-4)) calc(var(--safe-b) + var(--s-6)) calc(var(--safe-l) + var(--s-4));
  }
</style>
