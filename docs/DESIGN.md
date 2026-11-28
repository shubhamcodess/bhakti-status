# Design

Method adapted from notch-porch's `docs/DESIGN_SYSTEM.md`: quiet UI, honest data, everything through tokens. The palette and sizes are changed for the main user (a non-technical person on a mid-range Android phone).

## Principles

1. **Calm, not busy.** One main action per screen. No badges, no counters. Only the buttons that matter are on screen: search, the god of the day, a god tile, a video, and the WhatsApp button.
2. **Big and obvious.** Touch targets are at least 48 dp. Base text is 17 px (20 px in large-text mode).
3. **Her language first.** Hindi is the default when the system locale is Hindi. Every string goes through `t()`.
4. **Honest.** If something is empty, slow or failed, say so in one plain sentence (in-app toasts and the sheet).
5. **Tokens only.** No hard-coded colours, sizes or radii in components. They come from `src/app.css`.

## Glass look

Dark glassmorphism on a warm backdrop. `body::before` paints saffron, orange and gold glows over a maroon gradient; panels use the `.glass` class: a translucent white fill, `backdrop-filter: blur(20px) saturate(150%)`, a 1 px light border, a soft shadow and an inner top highlight. Buttons (`.btn`) are glass pills; `.primary` is a gold-to-saffron gradient and `.whatsapp` is WhatsApp green. Where `backdrop-filter` is missing the panels fall back to a more opaque maroon so text stays readable. The app is dark only.

## Tokens (`src/app.css`)

| Group | Tokens |
|---|---|
| Palette | `--saffron`, `--saffron-deep`, `--gold`, `--maroon`, `--maroon-2`, `--cream`, `--green` (WhatsApp), `--danger` |
| Glass | `--glass`, `--glass-strong`, `--glass-border`, `--glass-shadow`, `--blur` |
| Text | `--text`, `--text-dim`, `--accent`, `--focus` |
| Spacing (4 px grid) | `--s-1` 4 to `--s-6` 32 |
| Radii | `--r-1` 12, `--r-2` 18, `--r-3` 26, `--r-pill` |
| Type | `--fs-base` 17 px (20 px with `data-text="large"`), then `--fs-sm/md/lg/xl/hero` |
| Touch | `--tap: 48px` |
| Safe areas | `--safe-t/b/l/r` from `env(safe-area-inset-*)` |

System font stack with `Noto Sans Devanagari` listed so Devanagari renders well on Android. No web-font bundle.

## Screens

- **Home**: logo and name, search, "today's god" card (weekday deity) with one big button, today's festival or the next three with countdowns, god tiles (3 columns), video-type chips, and a one-line tip about sharing from YouTube.
- **Results**: back button, title, 2-column grid of short videos with duration badges. Tapping one opens the share sheet.
- **Share sheet** (glass bottom sheet): thumbnail, title, three steps (find, download, prepare), then WhatsApp opens. A "Open WhatsApp again" button stays on the sheet.
- **Toasts**: glass messages at the top for things like "Got a video from YouTube", "WhatsApp opened" and errors.

## Navigation and back button

Hash routes: `#/` and `#/results?q=...&cat=...`. Opening a results page, or the share sheet, pushes a history entry, so Android back closes the sheet first and then returns to the previous screen. From Home back exits the app. There is no tab bar.

## Icon

`assets/app-icon.svg` is a golden temple with a saffron flag and a glowing diya doorway on maroon. `assets/app-icon-foreground.svg` is the same temple scaled into the Android adaptive-icon safe zone (the launcher supplies the maroon background). Regenerate every size with `npx tauri icon assets/app-icon.svg`, then re-run it on the foreground file and copy only the `ic_launcher_foreground.png` files into the Android `res/mipmap-*` folders.
