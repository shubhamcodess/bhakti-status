<script lang="ts">
  import { today, nextFestivals } from '../lib/calendar/today';
  import { categoryById, deities, contentTypes, queryFor } from '../lib/search/local';
  import { go } from '../lib/router.svelte';
  import { t, type Lang } from '../lib/i18n';
  import Logo from '../components/Logo.svelte';
  import UpdateBanner from '../components/UpdateBanner.svelte';

  let { lang }: { lang: Lang } = $props();
  const now = new Date();
  const info = today(now);
  const deity = categoryById(info.weekday.deity)!;
  const festival = info.festivalsToday[0];
  const upcoming = nextFestivals(3, now);
  let q = $state('');

  function submit(e: Event) {
    e.preventDefault();
    const text = q.trim();
    if (text) go({ name: 'results', q: text });
  }
  function openCategory(id: string) {
    const c = categoryById(id);
    if (c) go({ name: 'results', q: queryFor(c), cat: c.id });
  }
  const countdown = (n: number) => (n === 1 ? t('home.tomorrow', lang) : t('home.inDays', lang, { n }));
</script>

<header class="bar">
  <Logo />
  <div class="brand"><strong>{t('app.name', lang)}</strong><span>{t('app.tagline', lang)}</span></div>
</header>

<UpdateBanner {lang} />

<form class="search glass" onsubmit={submit} role="search">
  <input type="search" bind:value={q} placeholder={t('search.placeholder', lang)} aria-label={t('search.label', lang)} enterkeyhint="search" />
  <button class="btn primary go" type="submit">{t('search.go', lang)}</button>
</form>

<section class="hero glass" style={`--tint:${deity.color}`}>
  <p class="day">{t('home.today', lang)} · {info.weekday.name[lang]}</p>
  <h1>{t('home.greeting', lang, { name: deity.name[lang] })}</h1>
  <button class="btn primary" onclick={() => openCategory(deity.id)}>▶ {t('home.heroCta', lang, { name: deity.name[lang] })}</button>
</section>

{#if festival}
  <section class="fest glass">
    <span class="spark" aria-hidden="true">✨</span>
    <div><strong>{t('home.festivalToday', lang, { name: festival.name[lang] })}</strong></div>
    <button class="btn" onclick={() => openCategory(festival.categoryIds[0])}>{t('home.festivalCta', lang)}</button>
  </section>
{/if}

{#if upcoming.length}
  <h2>{t('home.upcoming', lang)}</h2>
  <div class="row">
    {#each upcoming as u}
      <button class="chip glass" onclick={() => openCategory(u.festival.categoryIds[0])}>
        <strong>{u.festival.name[lang]}</strong>
        <span>{countdown(u.daysAway)}</span>
      </button>
    {/each}
  </div>
{/if}

<h2>{t('home.gods', lang)}</h2>
<div class="grid">
  {#each deities as c}
    <button class="tile glass" style={`--tint:${c.color}`} onclick={() => openCategory(c.id)}>
      <span class="orb" aria-hidden="true">{c.name[lang].charAt(0)}</span>
      <span class="nm">{c.name[lang]}</span>
    </button>
  {/each}
</div>

<h2>{t('home.types', lang)}</h2>
<div class="row">
  {#each contentTypes as c}
    <button class="pill glass" onclick={() => openCategory(c.id)}>{c.name[lang]}</button>
  {/each}
</div>

<aside class="tip glass">
  <strong>{t('tip.title', lang)}</strong>
  <p>{t('tip.steps', lang)}</p>
</aside>

<UpdateBanner {lang} footer />

<style>
  .bar { display: flex; align-items: center; gap: var(--s-3); margin-bottom: var(--s-4); }
  .brand { display: flex; flex-direction: column; line-height: 1.2; }
  .brand strong { font-size: var(--fs-lg); color: var(--gold); }
  .brand span { font-size: var(--fs-sm); color: var(--text-dim); }

  .search { display: flex; gap: var(--s-2); padding: var(--s-2); border-radius: var(--r-pill); margin-bottom: var(--s-4); }
  .search input { flex: 1; min-width: 0; min-height: var(--tap); background: transparent; border: 0; padding: 0 var(--s-4); outline-offset: 0; }
  .search input::placeholder { color: var(--text-dim); }
  .go { padding: 0 var(--s-5); }

  .hero {
    border-radius: var(--r-3); padding: var(--s-5); margin-bottom: var(--s-4);
    background: linear-gradient(145deg, color-mix(in srgb, var(--tint) 55%, transparent), rgba(255, 255, 255, 0.07));
  }
  .day { margin: 0; color: var(--text-dim); font-size: var(--fs-sm); text-transform: uppercase; letter-spacing: 0.06em; }
  h1 { margin: var(--s-1) 0 var(--s-4); font-size: var(--fs-hero); line-height: 1.2; }
  .hero .btn { width: 100%; }

  .fest { display: flex; align-items: center; gap: var(--s-3); border-radius: var(--r-2); padding: var(--s-3) var(--s-4); margin-bottom: var(--s-4); background: rgba(255, 212, 59, 0.16); }
  .fest div { flex: 1; }
  .spark { font-size: 1.4rem; }

  h2 { margin: var(--s-5) 0 var(--s-3); font-size: var(--fs-lg); color: var(--gold); }
  .row { display: flex; gap: var(--s-2); overflow-x: auto; padding-bottom: var(--s-2); margin: 0 calc(var(--s-4) * -1); padding-inline: var(--s-4); scrollbar-width: none; }
  .row::-webkit-scrollbar { display: none; }
  .chip { flex: none; display: flex; flex-direction: column; min-height: var(--tap); padding: var(--s-2) var(--s-4); border-radius: var(--r-2); text-align: left; }
  .chip span { font-size: var(--fs-sm); color: var(--text-dim); }
  .pill { flex: none; min-height: var(--tap); padding: 0 var(--s-5); border-radius: var(--r-pill); font-weight: 600; }

  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--s-2); }
  .tile { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--s-2); min-height: 104px; padding: var(--s-3) var(--s-1); border-radius: var(--r-2); }
  .orb {
    width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center; font-size: 1.3rem; font-weight: 800; color: #fff;
    background: radial-gradient(circle at 30% 25%, color-mix(in srgb, var(--tint) 60%, white), var(--tint));
    box-shadow: 0 4px 14px color-mix(in srgb, var(--tint) 55%, transparent);
  }
  .nm { font-size: 0.85rem; font-weight: 600; text-align: center; line-height: 1.2; }

  .tip { margin-top: var(--s-5); border-radius: var(--r-2); padding: var(--s-4); }
  .tip p { margin: var(--s-1) 0 0; color: var(--text-dim); font-size: 0.92rem; }
  @media (min-width: 600px) { .grid { grid-template-columns: repeat(4, 1fr); } }
</style>
