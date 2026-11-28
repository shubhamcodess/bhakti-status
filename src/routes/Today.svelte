<script lang="ts">
  import { t, type Lang } from '../lib/i18n';
  let { lang }: { lang: Lang } = $props();
</script>

<h1>{t('today.title', lang)}</h1>
<p class="empty">{t('today.empty', lang)}</p>

<style>
  h1 { margin: 0 0 var(--s-3); font-size: var(--fs-xl); color: var(--gold); }
  .empty { color: var(--text-dim); }
</style>
