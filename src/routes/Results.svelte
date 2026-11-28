<script lang="ts">
  import * as native from '../lib/native';
  import { evaluate } from '../lib/filter/engine';
  import { configFor } from '../lib/filter/config';
  import { categoryById, matchCategory } from '../lib/search/local';
  import { startShare } from '../lib/flow.svelte';
  import { back, type Route } from '../lib/router.svelte';
  import { t, type Lang } from '../lib/i18n';
  import VideoCard from '../components/VideoCard.svelte';

  let { lang, r }: { lang: Lang; r: Extract<Route, { name: 'results' }> } = $props();

  let items = $state<native.VideoItem[]>([]);
  let status = $state<'loading' | 'done' | 'error'>('loading');
  let run = 0;

  const category = $derived(categoryById(r.cat) ?? matchCategory(r.q));
  const heading = $derived(categoryById(r.cat)?.name[lang] ?? r.q);

  async function load() {
    const mine = ++run;
    status = 'loading';
    try {
      const raw = await native.search(r.q);
      if (mine !== run) return;
      const cfg = configFor(category?.id);
      items = raw.filter((v) => evaluate(v.title, v.channel, cfg).allow);
      status = 'done';
    } catch {
      if (mine === run) status = 'error';
    }
  }
  $effect(() => { r.q; r.cat; void load(); });

  const pick = (v: native.VideoItem) => startShare(v.url, { title: v.title, thumb: v.thumb });
</script>

<header class="bar glass">
  <button class="back" onclick={back} aria-label={t('results.back', lang)}>‹</button>
  <h1>{heading}</h1>
</header>

{#if status === 'loading'}
  <div class="grid" aria-busy="true">
    {#each Array(6) as _}<div class="skel glass"></div>{/each}
  </div>
{:else if status === 'error'}
  <div class="msg glass">
    <p>{t('results.error', lang)}</p>
    <button class="btn primary" onclick={load}>{t('results.retry', lang)}</button>
  </div>
{:else if items.length === 0}
  <div class="msg glass"><p>{t('results.empty', lang)}</p></div>
{:else}
  <p class="hint">{t('results.hint', lang)}</p>
  <div class="grid">
    {#each items as item (item.url)}<VideoCard {item} {lang} onpick={pick} />{/each}
  </div>
{/if}

<style>
  .bar { position: sticky; top: calc(var(--safe-t) + var(--s-2)); z-index: 5; display: flex; align-items: center; gap: var(--s-3); padding: var(--s-1) var(--s-4) var(--s-1) var(--s-1); border-radius: var(--r-pill); margin-bottom: var(--s-4); }
  .back { flex: none; width: var(--tap); height: var(--tap); border-radius: 50%; border: 0; background: var(--glass-strong); font-size: 1.8rem; line-height: 1; padding-bottom: 4px; }
  h1 { margin: 0; font-size: var(--fs-lg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hint { margin: 0 0 var(--s-3); color: var(--text-dim); font-size: 0.92rem; }
  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--s-3); }
  .skel { height: 190px; border-radius: var(--r-2); animation: pulse 1.2s ease-in-out infinite; }
  .msg { border-radius: var(--r-2); padding: var(--s-5); text-align: center; }
  .msg p { margin: 0 0 var(--s-4); }
  @keyframes pulse { 50% { opacity: 0.45; } }
  @media (min-width: 600px) { .grid { grid-template-columns: repeat(3, 1fr); } }
</style>
