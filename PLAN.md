# Bhakti Status: product development plan

A small Android app (it also runs on desktop and in a browser) for devotional video. It shows today's deity and festival, gods by category, bhajan, kirtan, aarti and chalisa collections, and a vertical reel feed with no ads. The main action is **one tap to share a video to WhatsApp, either as a chat message or as a Status**.

This document is written for an AI coding agent working through it phase by phase. Read [`CLAUDE.md`](CLAUDE.md) for the working rules before starting. The MVP phases are grouped into 4 GitHub issues (the table in CLAUDE.md maps them). Each phase has **tasks**, **acceptance criteria** and a **definition of done**. Do not start a phase until the previous phase's definition of done is met.

> Working name: "Bhakti Status". The main user is the owner's mother: an Android phone, Hindi or English, limited patience for complicated UI. Every design decision should favour her.

---

## 1. Product scope

### 1.1 Users and the core loop

- **Primary user:** a non-technical person on a mid-range Android phone. She opens the app in the morning, sees today's god (for example, Tuesday is Hanuman ji), scrolls a few bhajans, and shares one to WhatsApp Status or the family group.
- **Core loop:** open → "Aaj ka Darshan" card → tap → reel feed → share to Status. This should take **3 taps or fewer** from a cold start.

### 1.2 Features (MVP = P0, then P1, then P2)

| # | Feature | Priority |
|---|---|---|
| F1 | **Today screen**: today's weekday deity, any festival today or coming up, today's tithi-based observance (Ekadashi, Purnima, Pradosh and so on) | P0 |
| F2 | **Category dashboard**: tiles for deities, festivals, the day-of-week themes, and content types (bhajan, kirtan, aarti, chalisa, mantra, katha, status shorts) | P0 |
| F3 | **Category explore page**: a grid or list of filtered videos, with chips to switch content type (for example Hanuman → Chalisa / Bhajan / Aarti / Status) | P0 |
| F4 | **Reel feed**: vertical full-screen snap scroll with autoplay. A free "For you today" feed, plus a feed per category | P0 |
| F5 | **Ad-free playback**: no pre-roll, mid-roll or banner ads | P0 |
| F6 | **Share to WhatsApp**: send the video file to a chat, **post it as a WhatsApp Status** (through the native share sheet), or share the link | P0 |
| F7 | **Search**: across categories (Hindi, English and transliterated aliases) and then YouTube, filtered for relevance | P0 |
| F8 | **Relevance filter**: only devotional content gets through (no pranks, reactions, vulgar remixes or news) | P0 |
| F9 | Favourites and "Downloaded for Status" (works offline) | P1 |
| F10 | Hindi/English UI toggle, large-text mode | P1 |
| F11 | Morning notification: "Aaj Mangalvar hai: Hanuman ji ke bhajan" | P1 |
| F12 | Trim a video to the Status length limit before sharing | P1 |
| F13 | Data-saver mode (360p, no autoplay on mobile data) | P1 |
| F14 | Desktop and responsive web layout | P2 |
| F15 | Regional festival sets (North, Maharashtra, Gujarat, South, Bengal) | P2 |

### 1.3 Out of scope

Accounts, servers, comments, uploading your own videos, a Play Store listing (see §9 on ad blocking), iOS.

---

## 2. Tech stack and why

| Layer | Choice | Reason |
|---|---|---|
| Shell | **Tauri v2** (Android and desktop) | It uses the system WebView, so there is no bundled Chromium. Expect an APK of roughly 8–15 MB per ABI, against 80+ MB for an Electron-style app. |
| UI | **Svelte 5 + Vite + TypeScript** | It compiles away, so the JS bundle stays small (under 100 KB gzipped is the target). No UI kit. |
| Styling | Plain CSS with design tokens (custom properties) | Adapted from notch-porch's `DESIGN_SYSTEM.md`. No Tailwind runtime, no web fonts except one optional Devanagari subset. |
| YouTube data and streams | **Rust: [`rustypipe`](https://crates.io/crates/rustypipe)** (an InnerTube client with stream extraction, similar to NewPipe) on the Rust side | One code path for both Android and desktop. It runs outside the WebView, so CORS doesn't apply, and it returns direct stream URLs, which is how playback avoids ads. **Phase 0 must verify it.** |
| Fallback data client | A hand-written InnerTube client in Rust, porting notch-porch's `discover.js` (`call`, `walk`, `runs`, TTL cache) | Used if rustypipe can't search or browse, or doesn't build for Android |
| Fallback player | YouTube embed in a WebView, with Brave's [`adblock`](https://crates.io/crates/adblock) crate for request filtering and notch-porch's `AD_SKIP` script | Used if stream extraction breaks on a given day |
| Native Android | One small **Kotlin Tauri plugin** (`tauri-plugin-bhakti`) | Sharing to WhatsApp (intent + FileProvider), downloads, trimming (Media3 Transformer, P1), notifications (P1) |
| HTTP from the UI | `@tauri-apps/plugin-http` (Rust reqwest) | Thumbnails load directly; API calls go through Rust |
| Storage | `@tauri-apps/plugin-store` (JSON) for settings and favourites; files in the app cache for downloads | No SQLite needed at this size |
| Tests | Vitest (TS), `cargo test` with recorded JSON fixtures, Playwright at a 390×844 viewport, a manual device checklist | |

**Not Electron, not React Native, not Flutter.** Size and simplicity matter more here.

---

## 3. What to reuse from the existing projects

Both source repos are MIT and owned by the same author, so code can be copied freely. Keep a short "ported from" comment at the top of each ported file.

### 3.1 From Focusify ([shubhamcodess/focusify-yt](https://github.com/shubhamcodess/focusify-yt); locally `~/Development/focusify-yt-plugin`)

| Source | Use here | How |
|---|---|---|
| `scripts/logic-engine.js` (`FocusifyLogicEngine.evaluate`) | **F8 relevance filter.** It is already domain-neutral and driven entirely by config. | Port it to `src/lib/filter/engine.ts` as an ES module with types. Keep the scoring behaviour identical. |
| `tests/logic-engine.test.js` | Regression tests for the port | Port to Vitest first, make them pass, then add devotional fixtures |
| `scripts/presets.js` (pattern) | Each category carries its own filter preset (`genre`, `positive`, `negative`) | See the `filter` block in the category schema, §4.2 |
| `scripts/defaults.js` (`negativeKeywords`, `clickbaitPhrases`, `threshold`) | Starting defaults | Swap the "educational signals" list for **devotional signals**: bhajan, aarti, chalisa, kirtan, mantra, stuti, katha, jaap, darshan, bhakti, and their Devanagari spellings |
| Whitelist and blacklist channel logic | Trusted devotional channels always pass (T-Series Bhakti Sagar, Shemaroo Bhakti, Tilak, Rajshri Soul, Sanskar TV, Aastha, ISKCON channels and others; the list is curated in data) | Data file `src/data/channels.json` |
| "Feed patience" idea | Stop paging a query after N rejects in a row and switch to the next query template | `feed.ts` |
| Optional Ollama hybrid mode | **Leave it out.** No local LLM on a phone. | — |

### 3.2 From Notch Porch ([shubhamcodess/notch-porch](https://github.com/shubhamcodess/notch-porch); locally `~/Development/mac-notch-widget`)

| Source | Use here | How |
|---|---|---|
| `widgets/music/main.js` → `AD_SKIP` | The fallback player's in-page ad skipper | Inject it with `WebViewCompat.addDocumentStartJavaScript` (androidx.webkit) into youtube.com frames. Add mobile selectors (`.ad-showing`, `.ytp-ad-skip-button-modern`, `.ytp-skip-ad-button`, `ytm-promoted-*`). |
| Ghostery `ElectronBlocker` + cached engine (`adblock-engine.bin`) | The same idea through **adblock-rust**: EasyList + uBO filter lists compiled to a binary engine, cached in app data, refreshed weekly | Fallback player only |
| `widgets/music/discover.js` (`call`, `walk`, `runs`, `lastThumb`, `cached` with TTL) | The fallback InnerTube client and the caching pattern | Port to Rust (`src-tauri/src/yt/innertube.rs`), using `clientName: "WEB"` or `"MWEB"` for youtube.com, not `WEB_REMIX` |
| Plain Chrome UA trick | Same, for any WebView fallback | |
| `docs/DESIGN_SYSTEM.md` (principles: quiet, honest data, tokens) | The design-token structure | Keep the method, but the palette changes to warm saffron and gold on a deep maroon or black background, large touch targets, and **Devanagari-safe type** |

---

## 4. Architecture

```
┌──────────────────────── Svelte UI (WebView) ─────────────────────────┐
│ Today · Dashboard · Category · Reels · Search · Saved · Settings      │
│ lib/filter (ported Focusify engine)  lib/calendar  lib/i18n          │
│                │ invoke()                         ▲ events            │
└────────────────┼──────────────────────────────────┼──────────────────┘
┌────────────────▼──── Rust core (src-tauri) ───────┴──────────────────┐
│ yt::   search(query) · channel_videos(id) · shorts(query)            │
│        stream(video_id) → {muxed_url, audio_url, video_url, dur}     │
│ feed:: build_feed(category, page) = query templates × yt × filter    │
│ cache:: disk TTL cache (6 h feeds, 1 h stream URLs)                  │
│ download:: fetch muxed mp4 → app cache (progress events)             │
│ adblock:: (fallback player only) adblock-rust engine                 │
└────────────────┬─────────────────────────────────────────────────────┘
┌────────────────▼──── Kotlin plugin (Android only) ───────────────────┐
│ shareVideo(path, text, target: "whatsapp"|"status"|"chooser")       │
│ shareText(text)  trim(path, maxSec)  scheduleMorningNotification()   │
│ installAdGuard(webView) (fallback player: doc-start JS + intercept)  │
└──────────────────────────────────────────────────────────────────────┘
```

### 4.1 Repository layout

```
god-status-app/
  PLAN.md  CLAUDE.md  README.md
  package.json  vite.config.ts  svelte.config.js  tsconfig.json
  src/
    app.css                 tokens, themes, base
    main.ts  App.svelte     router (hash-based, no library)
    routes/                 Today, Dashboard, Category, Reels, Search, Saved, Settings
    components/             Tile, ReelPlayer, ShareSheet, ChipRow, FestivalCard, ...
    lib/
      api.ts                typed wrappers over invoke()
      filter/engine.ts      ported Focusify engine
      filter/engine.test.ts
      calendar/today.ts     weekday deity, festival lookup, tithi observance
      search/local.ts       alias + fuzzy search over categories
      i18n/{en,hi}.json
      store.ts              settings, favourites
    data/
      categories.json       deities, content types, day themes (schema §4.2)
      festivals/2026.json 2027.json 2028.json
      observances/2026.json ...   (Ekadashi, Purnima, Amavasya, Pradosh, Sankashti)
      channels.json         trusted / blocked channels
  src-tauri/
    Cargo.toml  tauri.conf.json  capabilities/
    src/{lib.rs, yt/, feed.rs, cache.rs, download.rs, adblock.rs}
    tests/fixtures/*.json   recorded InnerTube responses
  plugins/tauri-plugin-bhakti/
    android/src/main/java/.../BhaktiPlugin.kt
    android/src/main/res/xml/file_paths.xml
    src/ (Rust bindings)
  tests/e2e/                Playwright, mobile viewport, mocked invoke()
```

### 4.2 Data schemas

**`categories.json`**, one entry per category:

```jsonc
{
  "id": "hanuman",
  "kind": "deity",                 // deity | festival | content | day
  "name": { "en": "Hanuman Ji", "hi": "हनुमान जी" },
  "aliases": ["hanuman", "bajrang bali", "bajrangbali", "maruti", "anjaneya", "pawan putra", "हनुमान", "बजरंगबली"],
  "color": "#E8590C",
  "icon": "hanuman.webp",          // small local illustration, under 20 KB, no copyrighted art
  "days": [2, 6],                  // 0 = Sunday. Tuesday and Saturday
  "contentTypes": ["chalisa", "bhajan", "aarti", "sundarkand", "status"],
  "queries": {                     // templates the feed builder rotates through
    "default": ["hanuman bhajan", "हनुमान भजन", "hanuman ji ke bhajan"],
    "chalisa": ["hanuman chalisa", "हनुमान चालीसा"],
    "status":  ["hanuman ji status", "bajrang bali whatsapp status"]
  },
  "filter": {                      // passed straight to the ported engine
    "focusGenre": "Hanuman devotional",
    "positiveKeywords": "hanuman, bajrang, maruti, chalisa, sundarkand, हनुमान, बजरंग",
    "negativeKeywords": "prank, reaction, roast, comedy, news, vlog, item song",
    "threshold": 50
  }
}
```

Names that double as common words or personal names (ram, uma, hari, shyam, sai, mata, krishna, puri ...) go in an optional `filter.ambiguousKeywords` list. They count only together with a devotional signal. With no category (global search) the engine uses every deity's keywords and a threshold of 65, so a signal alone is not enough.

Seed deities: Ganesh, Shiva, Parvati, Durga, Kali, Lakshmi, Saraswati, Vishnu, Krishna, Radha-Krishna, Ram, Hanuman, Sai Baba, Shani Dev, Surya Dev, Khatu Shyam, Santoshi Mata, Vaishno Devi, Jagannath, Vitthal, Murugan, Ayyappa, Balaji.

Seed content types: Bhajan, Kirtan, Aarti, Chalisa, Mantra / Jaap, Stuti, Katha, Morning bhakti, Status (shorts under 60 s).

**Weekday themes** (data, not code; regional variants allowed):

| Day | Deity (default) | Also common |
|---|---|---|
| Sunday | Surya Dev | Vishnu |
| Monday | Shiva | Chandra, Parvati |
| Tuesday | Hanuman | Ganesh (Maharashtra), Durga, Murugan (South) |
| Wednesday | Ganesh | Krishna, Vitthal |
| Thursday | Vishnu / Brihaspati | Sai Baba, Dattatreya, Guru |
| Friday | Lakshmi | Durga, Santoshi Mata, Vaishno Devi |
| Saturday | Shani Dev | Hanuman |

**`festivals/YYYY.json`**:

```jsonc
{ "id": "diwali-2026", "date": "2026-11-08", "endDate": null,
  "name": { "en": "Diwali", "hi": "दीपावली" },
  "categoryIds": ["lakshmi", "ganesh", "ram"], "regions": ["all"],
  "leadDays": 7 }   // show it as "upcoming" this many days before
```

Festival and tithi dates depend on the lunar calendar and **must not be guessed or computed by the agent**. Fill the 2026–2028 files from an authoritative panchang (Drik Panchang, government holiday lists), checking each date by hand against a second source. Note the source in each file's header. The app also fetches an optional updated copy from a static URL (GitHub Pages or raw file), falling back to the bundled file. Never scrape a panchang site at runtime.

---

## 5. Key designs

### 5.1 Feed builder (F3, F4, F8)

```
build_feed(category, contentType, page):
  templates = category.queries[contentType] ?? category.queries.default
  for each template, round-robin:
      results = yt.search(template, filter: type=video, (status ⇒ duration < 4 min / shorts))
      also pull trusted-channel uploads (channels.json) matching the category
      for each r: verdict = engine.evaluate(r.title, r.channel, category.filter + global devotional signals)
      keep allowed; dedupe by videoId; drop anything over 20 min for reels (keep for the explore list)
      stop a template after 25 rejects in a row (Focusify's "feed patience")
  shuffle lightly (seeded by date, so the feed changes daily but stays stable within a day)
  cache 6 h per (category, contentType, page)
```

Run filtering in TypeScript (the ported engine, with its own tests) on results the Rust side returns. That keeps the engine identical to Focusify's and easy to tune. Rust returns raw items; TS filters, ranks and paginates.

"For you today" feed = weekday deity (50%) + active or upcoming festival (30%) + favourites' categories (20%).

### 5.2 Ad-free playback (F5), the riskiest part

Strategy order, chosen in Phase 0:

1. **Primary: direct streams.** `rustypipe` resolves a videoId to a muxed MP4 (itag 18, 360p, audio and video together) or separate adaptive streams. The UI plays it in a plain HTML5 `<video>`. **No YouTube player and no ads exist at all.** The muxed MP4 is also the file that gets shared to WhatsApp. If only adaptive streams exist, play video-only plus audio-only, kept in sync, or choose a different video. Keep it simple: prefer videos with a muxed stream for reels and Status.
2. **Fallback: embed + blocking.** A dedicated WebView loads `https://www.youtube.com/embed/{id}?autoplay=1&playsinline=1`. The Kotlin plugin calls `WebViewCompat.addDocumentStartJavaScript` for `https://*.youtube.com` (which covers iframes) to inject a JSON prune for `adPlacements`, `playerAds` and `adSlots` plus the ported `AD_SKIP` script. It also blocks ad hosts and paths (`doubleclick.net`, `googleads`, `/pagead/`, `/api/stats/ads`, `/ptracking`) through adblock-rust. Do not replace Tauri's own `WebViewClient`; wrap and delegate to it.
3. If a video fails on both, skip it silently in reels and mark it bad in the cache for 24 h.

> **Phase 0 note (desktop only, not yet on a phone):** a `rustypipe` 0.11.4 survey returned **0 muxed streams in 10 of 10** devotional results (video-only + audio-only only). If that holds on the device, strategy 1 needs an adaptive pair (and an on-device mux for sharing). See `spikes/RESULTS.md`. A later desktop run found worse: only rustypipe's iOS client works, and its stream URLs returned HTTP 403, so even the adaptive-pair path is unproven until PO tokens or the embed fallback are tried.

Stream URLs expire (about 6 h). Cache them for 1 h at most and re-resolve on a playback error.

**Reel player mechanics:** one `<video>` element reused across slides (or at most 3: previous, current, next). CSS `scroll-snap-type: y mandatory`, full-height slides (`100dvh`), an IntersectionObserver to decide the active slide, preloading the *next* slide's stream URL and poster only. Tap toggles pause; double-tap adds to favourites; sound defaults on after the first user gesture. Keep only about 5 slides in the DOM (windowed list).

### 5.3 Share to WhatsApp and Status (F6), the headline feature

Facts to design around:

- WhatsApp has **no public API that posts a Status directly**. The supported route is sending a video file with `Intent.ACTION_SEND` to `com.whatsapp` (or `com.whatsapp.w4b`). WhatsApp then opens its picker, where **"My status"** is the first option. That is the "native" Status flow, and it is what most status apps do.
- Status takes a **file**, not a link, and WhatsApp limits Status video length (about 60 s at the time of writing; check it on the device in Phase 0). Longer videos get cut or rejected, so the Status button should prefer shorts, or trim (F12).

Flow:

```
[Share] button on every reel → bottom sheet:
   🟢 Put on WhatsApp Status     (download → [trim if over limit, P1] → ACTION_SEND video/mp4 to com.whatsapp)
   💬 Send on WhatsApp            (same file, same intent; she picks a chat)
   🔗 Share link                  (ACTION_SEND text: title + https://youtu.be/{id} + "via Bhakti Status")
   ⋯  More apps                   (system chooser)
```

Kotlin plugin details:

- Downloads go to `cacheDir/shares/{videoId}.mp4`, through Rust `download.rs` with progress events to the UI (show a progress ring, cancellable). Clean files older than 7 days.
- Share through a `FileProvider` (`${applicationId}.fileprovider`, `file_paths.xml` exposing `cache/shares/`) with `FLAG_GRANT_READ_URI_PERMISSION`.
- If WhatsApp isn't installed, fall back to the system chooser and show a toast.
- Desktop and web: "Send on WhatsApp" opens `https://wa.me/?text=…` with the link; there is no Status option there.

### 5.4 Search (F7)

1. **Local first:** match the query against category `name`, `aliases` and festival names, with simple fuzzy matching (normalised, diacritics stripped, Hinglish variants such as "shiv"/"shiva"/"shankar"/"bholenath"/"महादेव"). Show matching category tiles at the top.
2. **Then YouTube:** if the query maps to a category, expand it with that category's query templates and filter. Otherwise search the raw query with the global devotional filter (focusGenre "Hindu devotional", the devotional signals, the global negatives).
3. Show a debounced search (300 ms), recent searches, and suggestion chips (today's deity and festival).

### 5.5 UI for this user

- Bottom tab bar, 4 tabs: **Aaj (Today) · Reels · Search · Saved**. The category dashboard sits on the Today screen under the hero card.
- Touch targets ≥ 48 dp, base font 17 px, an optional "large text" level at 20 px, high contrast.
- Hindi first if the system locale is `hi`. Every string goes through i18n. Use the system font stack, which renders Devanagari well on Android (Noto Sans Devanagari).
- No settings she has to understand. Settings holds only language, text size, data saver and notification time.
- Respect safe areas (`env(safe-area-inset-*)`), the back button (Android back closes sheets, then goes back a route), and `prefers-reduced-motion`.
- Responsive: under 600 px, single column with reels full-screen. 600–1024 px, tiles in 3–4 columns. Over 1024 px, a sidebar nav with reels in a centred 9:16 column and the description or share panel beside it.

---

## 6. Phases

Each phase ends with a short `CHANGELOG.md` entry and, from Phase 1 on, a green `npm test && cargo test`.

### Phase 0: Spikes and go/no-go (do this first, about 1–2 days)

The aim is to prove the four risky things on a **real Android phone** before building UI. Put spike code in `spikes/`; it can be thrown away.

| Spike | Prove | Pass criteria |
|---|---|---|
| S0 | A Tauri v2 Android hello-world builds and installs (`npm run tauri android dev` / `build --apk --target aarch64`) | APK installs on the target phone (check its Android version; Tauri needs API 24+) and the release APK is **under 15 MB** |
| S1 | `rustypipe` compiles for `aarch64-linux-android` and can (a) search "hanuman chalisa", (b) list a channel's videos, (c) resolve a muxed stream URL | All three work from a Tauri command on the device. If (a) or (b) fail, use the ported InnerTube client; if (c) fails, try NewPipeExtractor (Kotlin, GPL-3) in the plugin |
| S2 | The stream URL plays in the Tauri WebView's `<video>` with sound and no ads | Plays 5 different devotional videos, including one from a big label channel |
| S3 | A downloaded MP4 can be sent to WhatsApp and appears as **"My status"** in WhatsApp's picker | Posted to Status on the real phone; also record WhatsApp's current Status length limit |
| S4 | Fallback embed with injected `AD_SKIP` + JSON prune | One ad-supported video plays without a visible ad (only needed if S2 is shaky) |

**Definition of done:** a short `spikes/RESULTS.md` recording what worked, APK size, Android version, and the chosen playback strategy. If S1 *and* S4 both fail, stop and report to the owner before going further.

### Phase 1: Foundation

Tasks:
1. Scaffold Tauri v2 + Svelte 5 + TS + Vite. Configure Android (arm64 only for now; `minSdk 24`). Lock down `capabilities/` to only the commands and plugins used.
2. Add `app.css` tokens: colour (saffron `#F59F00`, deep maroon `#3B0A0A`, gold `#FFD43B`, cream text), spacing, radii, type scale, light and dark themes. Write `docs/DESIGN.md` adapted from notch-porch's design system.
3. Hash router, bottom tab bar, safe areas, Android back handling.
4. i18n (en, hi) with a tiny `t()` helper and no library.
5. Write the data files: `categories.json` (all seed deities and content types), weekday themes, `channels.json`, and the 2026–2027 festival and observance files from verified sources.
6. `lib/calendar/today.ts`: weekday deity, festivals today or within `leadDays`, today's observance. Unit-test it with fixed dates (for example 2026-11-08 → Diwali; a Tuesday → Hanuman).
7. Port the Focusify engine to `lib/filter/engine.ts`. Port its tests, then add **≥ 40 devotional fixtures** (real-looking titles in Hindi, English and Hinglish, both good and bad).

Acceptance: the app boots on the phone with the tab bar and an empty Today screen; `npm test` passes with the engine port and calendar tests.

### Phase 2: Content engine (Rust)

Tasks:
1. `yt` module behind a trait `YtClient { search, channel_videos, stream }`, with a `rustypipe` implementation and, if Phase 0 needed it, an InnerTube implementation.
2. Return a normalised `VideoItem { id, title, channel, channelId, durationSec, thumb, isShort, publishedText }`.
3. Disk TTL cache (`cache.rs`): feeds 6 h, streams 1 h, bad videos 24 h.
4. Typed Tauri commands: `search`, `category_feed_raw`, `resolve_stream`, `download_video` (with progress events).
5. `cargo test` against recorded JSON fixtures; no network in tests.
6. `lib/feed.ts`: the feed builder from §5.1 (templates × raw results × filter × dedupe × seeded shuffle).

Acceptance: from a debug screen, `category_feed("hanuman","chalisa")` returns 20+ relevant videos and zero obvious junk across 3 categories checked by eye.

### Phase 3: Today and dashboard

Tasks:
1. Hero "Aaj ka Darshan" card: weekday, deity name and illustration, a one-line greeting ("Jai Bajrang Bali! Aaj Mangalvar hai"), and a big "▶ Bhajan dekhein" button that opens Reels for that deity.
2. A festival strip: today's festival is highlighted, the next 3 upcoming festivals have countdowns ("Diwali in 4 days").
3. Tile grids: "Bhagwan" (deities), "Bhakti type" (content types), "Week days". Thumbnails are lazy-loaded.
4. Category page: header, content-type chip row, a 2-column thumbnail grid with infinite scroll, a "Play all as reels" button.

Acceptance: from a cold start, the Today screen renders in under 1.5 s on the phone (with cached data); tapping any tile shows filtered results.

### Phase 4: Reels

Tasks: implement §5.2's reel mechanics (snap scroll, a reused video element, windowed DOM, next-item preloading, tap to pause, double-tap to favourite, playback-error recovery, skipping bad videos). Overlay title, channel, and buttons: share (the biggest), favourite, open category.

Acceptance: 30 reels scroll in a row with no stutter, no ads, and no audio from two videos at once; memory stays stable (check `adb shell dumpsys meminfo`).

### Phase 5: WhatsApp sharing and Status

Tasks: build the Kotlin plugin from §5.3 (FileProvider, intents for WhatsApp, WhatsApp Business and the chooser), Rust download with progress, the share bottom sheet, cache cleanup, and the not-installed fallback.

Acceptance, on the real phone: (1) a reel goes to Status in **two taps** after download; (2) sending to a chat works; (3) link sharing works; (4) with WhatsApp uninstalled, the chooser appears instead of a crash.

### Phase 6: Search

Tasks: §5.4 local alias search, YouTube search with expansion and filtering, recent searches, suggestion chips. Hindi input works (typing "हनुमान" finds the Hanuman category).

Acceptance: 20 test queries (English, Hindi, Hinglish, misspelt such as "ganpati", "ganesha", "shiv ji", "durga ma aarti") all map to the right category or relevant results.

### Phase 7: Polish for the main user (P1 features)

Favourites and "Saved for Status" offline; Hindi/English toggle; large-text mode; data saver; morning notification at a chosen time with the day's deity (WorkManager or AlarmManager in the plugin); trimming to the Status limit with Media3 Transformer (check what it adds to APK size; skip it if it adds more than 3 MB and keep "shorts only" for Status instead).

Acceptance: a 10-minute session with the real user produces no confusion that isn't recorded as a fix (write the notes in `docs/USER_TEST.md`).

### Phase 8: Desktop, web and release

Tasks: the responsive breakpoints from §5.5; a Tauri desktop build (macOS and Windows) for the owner; optionally a static web build that falls back to embed playback and wa.me links. GitHub Actions workflow to build a signed release APK (keystore in repo secrets, never committed), with versioned releases. A README with sideload install steps for the phone.

Acceptance: signed APK under 15 MB attached to a GitHub release; installs over the previous version without data loss.

---

## 7. Quality bars (checked every phase)

| Area | Budget |
|---|---|
| Release APK (arm64) | ≤ 15 MB |
| JS bundle | ≤ 120 KB gzipped |
| Cold start to Today screen | ≤ 1.5 s (cached), ≤ 3 s (network) |
| Reel swipe to playback | ≤ 800 ms on Wi-Fi |
| Relevance | ≥ 95% devotional in a 100-item sample per top category |
| Accessibility | Touch targets ≥ 48 dp, contrast AA, works at 200% system font size |
| Privacy | No analytics, no accounts, no data leaves the phone except YouTube requests and the optional festival-data fetch |

---

## 8. Testing plan

- **Unit (Vitest):** filter engine (ported tests and devotional fixtures), calendar, local search, feed builder with a mocked client.
- **Rust (`cargo test`):** parsing against recorded fixtures, cache TTL, download resume and cancel.
- **E2E (Playwright, 390×844 and 1280×800):** mock `window.__TAURI_INTERNALS__.invoke` with fixtures; cover Today → tile → reels → share sheet; search flows; Hindi locale.
- **Device checklist (manual, on the real phone) in `docs/DEVICE_CHECKLIST.md`:** install, playback ×10, Status share, chat share, offline saved, back button, notification, low battery and data saver.
- **Daily canary (optional, P2):** a GitHub Action that runs the Rust `search` and `stream` against live YouTube and opens an issue when it breaks. Extraction breaks every few months; this catches it before the user does.

---

## 9. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| YouTube changes break stream extraction | Playback stops | `rustypipe` is updated often: bump the dependency. The fallback embed player, the daily canary, and a quick "update app" release path |
| Ad blocking and stream extraction are against YouTube's Terms of Service | Can't go on the Play Store; possible IP throttling | **Personal sideloaded use only.** No Play Store listing. Keep request rates modest (caching) |
| WhatsApp changes Status limits or intent behaviour | The headline feature degrades | Phase 0 measures it; the length limit is a setting in data; link and chat sharing remain |
| Festival dates are wrong | Lost trust | Verified data files from two sources, with the source noted, and a remote update path |
| Big label videos lack muxed streams or block embeds | Gaps in feeds | Prefer muxed-available videos for reels; skip silently; trusted-channel list |
| Old Android WebView on the phone | Rendering or video bugs | Check the WebView version in Phase 0; ask the user to update "Android System WebView" from the Play Store |
| Illustrations or thumbnails with copyright issues | | Use YouTube thumbnails as served (not redistributed); deity icons generated or CC0 |

---

## 10. Open questions for the owner

1. The target phone's model and Android version (decides the minSdk and the testing device).
2. Region or language preference for festivals and default weekday deities (North-Indian default, or Maharashtra, Gujarat, South?).
3. Is a GPL-3 dependency acceptable if Phase 0 has to fall back to NewPipeExtractor? (Fine for personal use; it matters only if the app is ever published.)
4. A Status length limit to design for after Phase 0 measures it: trim, or offer shorts only?
