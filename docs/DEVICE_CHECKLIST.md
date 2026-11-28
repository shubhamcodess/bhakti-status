# Device checklist

Manual checks on a real Android phone. A box is ticked only by someone who did the check on a device.

| | |
|---|---|
| Phone model | Redmi 23090RA98I |
| Android version | 15 (API 35), arm64-v8a |
| WebView version | 157.0.8103.50 |
| Build | release, 0.1.0, signed with the local release key |

## MVP

- [x] Debug build installs, boots and shows the app (done 2026-11-28)
- [x] YouTube Short shared via Share, then Bhakti Status: downloaded, joined and handed to WhatsApp in 6.9 s (done 2026-11-28, debug spike build)
- [ ] Release APK installs and starts without a crash (launched, no crash in the log; owner to confirm what is on screen)
- [ ] Home shows the god of the day, upcoming festivals, god tiles and type chips
- [ ] Tapping a god shows real short videos (not blank, not an error)
- [ ] Tapping a video shows the glass sheet with the three steps, then WhatsApp opens with the video
- [ ] In WhatsApp, "My status" is offered and the video posts (record WhatsApp's Status length limit: ___ s)
- [ ] YouTube app, then Share, then Bhakti Status works from a cold start (app not running)
- [ ] YouTube app, then Share, then Bhakti Status works while the app is already open
- [ ] A video longer than 3 minutes shows the "too long" message
- [ ] No internet shows a plain error and Try again works
- [ ] WhatsApp not installed: the system share chooser appears, no crash
- [ ] Back button: closes the sheet, then returns from Results to Home, then leaves the app
- [ ] Hindi shows when the phone language is Hindi
- [ ] Text is readable at 200% system font size
- [ ] Screen locked during a download: note what happens (the first spike failed with a DNS error)

## Later issues

- [ ] Reels playback, offline saved videos, morning notification, data saver
