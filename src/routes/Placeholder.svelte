<script lang="ts">
  import { t, type Lang } from '../lib/i18n';
  import type { Tab } from '../lib/router.svelte';
  let { lang, tab }: { lang: Lang; tab: Tab } = $props();
</script>

<h1>{t(`${tab}.title`, lang)}</h1>
<p class="empty">{t(`${tab}.empty`, lang)}</p>

<style>
  h1 { margin: 0 0 var(--s-3); font-size: var(--fs-xl); color: var(--gold); }
  .empty { color: var(--text-dim); }
</style>
