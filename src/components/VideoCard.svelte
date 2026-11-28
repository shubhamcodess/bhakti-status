<script lang="ts">
  import type { VideoItem } from '../lib/native';
  import { t, type Lang } from '../lib/i18n';
  let { item, lang, onpick }: { item: VideoItem; lang: Lang; onpick: (i: VideoItem) => void } = $props();
</script>

<button class="card glass" onclick={() => onpick(item)} aria-label={item.title}>
  <span class="thumb">
    {#if item.thumb}<img src={item.thumb} alt="" loading="lazy" />{:else}<span class="ph" aria-hidden="true">🪔</span>{/if}
    <span class="badges">
      {#if item.short}<span class="badge short">{t('card.short', lang)}</span>{/if}
      <span class="badge">{t('card.sec', lang, { n: item.duration })}</span>
    </span>
  </span>
  <span class="title">{item.title}</span>
  <span class="chan">{item.channel}</span>
</button>

<style>
  .card { display: flex; flex-direction: column; gap: 2px; padding: var(--s-2); border-radius: var(--r-2); text-align: left; min-height: var(--tap); overflow: hidden; }
  .thumb { position: relative; display: block; aspect-ratio: 16 / 10; border-radius: var(--r-1); overflow: hidden; background: rgba(0, 0, 0, 0.35); }
  img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .ph { display: grid; place-items: center; height: 100%; font-size: 2rem; }
  .badges { position: absolute; left: 6px; bottom: 6px; display: flex; gap: 4px; }
  .badge { font-size: 0.75rem; padding: 1px 8px; border-radius: var(--r-pill); background: rgba(0, 0, 0, 0.6); }
  .badge.short { background: linear-gradient(135deg, var(--gold), var(--saffron)); color: #3a1500; font-weight: 700; }
  .title { display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 0.92rem; font-weight: 600; padding: var(--s-1) var(--s-1) 0; }
  .chan { font-size: var(--fs-sm); color: var(--text-dim); padding: 0 var(--s-1) var(--s-1); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
