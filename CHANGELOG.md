# Changelog

## Unreleased

### MVP (installable APK)
- Glass UI: home (god of the day, festivals, god tiles, video types), results grid, share sheet, in-app toasts. The tab bar, Reels and Saved placeholders are gone.
- Android layer (Kotlin): NewPipeExtractor search and stream resolution, 2 MB ranged download of H.264 video and AAC audio, `MediaMuxer` join, WhatsApp / WhatsApp Business / chooser share through `FileProvider`, 150 MB / 7 day cache cleanup, share target for YouTube links, `window.Bhakti` bridge.
- Temple SVG app icon with an adaptive launcher icon.
- Signed release build (about 7 MB) and a GitHub Actions workflow that uploads the APK.

### Issue 1: spikes and foundation (Phase 0 and 1)
- Tauri v2 + Svelte 5 + TypeScript + Vite scaffold, minSdk 24.
- Data files, calendar, i18n (en, hi), Focusify engine port with devotional fixtures.
- Phase 0 spike results in `spikes/RESULTS.md`.
