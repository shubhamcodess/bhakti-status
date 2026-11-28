# Design

Method adapted from notch-porch's `docs/DESIGN_SYSTEM.md`: quiet UI, honest data, everything through tokens. The palette and sizes are changed for the main user (a non-technical person on a mid-range Android phone).

## Principles

1. **Calm, not busy.** One main action per screen. No badges, no counters, no pop-ups.
2. **Big and obvious.** Touch targets are at least 48 dp. Base text is 17 px (20 px in large-text mode). Contrast is AA or better.
3. **Her language first.** Hindi is the default when the system locale is Hindi. Every string goes through `t()`.
4. **Honest.** If something is empty or offline, say so in one plain sentence.
5. **Tokens only.** No hard-coded colours, sizes or radii in components. They come from `src/app.css`.

## Tokens (`src/app.css`)

| Group | Tokens |
|---|---|
| Palette | `--saffron #F59F00`, `--gold #FFD43B`, `--maroon #3B0A0A`, `--maroon-2`, `--cream #FFF8E7` |
| Semantic | `--bg`, `--surface`, `--surface-2`, `--text`, `--text-dim`, `--accent`, `--accent-text`, `--focus`, `--border` |
| Spacing (4 px grid) | `--s-1` 4, `--s-2` 8, `--s-3` 12, `--s-4` 16, `--s-5` 24, `--s-6` 32 |
| Radii | `--r-1` 8, `--r-2` 14, `--r-3` 24, `--r-pill` |
| Type | `--fs-base` 17 px (20 px with `data-text="large"`), then `--fs-sm/md/lg/xl/hero` as rem multiples |
| Touch | `--tap: 48px`, `--tabbar-h: 64px` |
| Safe areas | `--safe-t/b/l/r` from `env(safe-area-inset-*)` |

Dark (deep maroon, cream text) is the default look. `prefers-color-scheme: light` switches to a cream background with dark maroon text. `prefers-reduced-motion` turns animations off.

## Type

System font stack with `Noto Sans Devanagari` listed so Devanagari renders well on Android. No web-font bundle.

## Layout rules

- Under 600 px: single column, bottom tab bar (Today, Reels, Search, Saved).
- 600 to 1024 px: tiles in 3 to 4 columns. Over 1024 px: sidebar nav (later phases).
- Screens pad for safe areas and for the tab bar height.

## Navigation and back button

- Hash routes: `#/today`, `#/reels`, `#/search`, `#/saved`.
- Leaving Today pushes one history entry. Moving between the other tabs replaces it. Android back from any other tab returns to Today; from Today it exits the app.
- Sheets (later phases) must close on back before navigating.
