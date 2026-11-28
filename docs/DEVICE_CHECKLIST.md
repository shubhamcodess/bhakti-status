# Device checklist

Manual checks on a real Android phone. Fill in the phone model, Android version and WebView version first. A box is ticked only by someone who did the check on a device.

| | |
|---|---|
| Phone model | _not recorded_ |
| Android version | _not recorded_ |
| WebView version | _not recorded_ |
| WhatsApp version | _not recorded_ |
| Build | _debug / release, version_ |

## Issue 1: spikes and foundation

- [ ] S0: release APK installs and starts (record APK size: ___ MB)
- [ ] S1: search, channel list and stream resolution work from a Tauri command on the device
- [ ] S2: 5 devotional videos play in the WebView `<video>` with sound and no ads (one from a big label channel)
- [ ] S3: a downloaded MP4 is sent to WhatsApp and appears as "My status"; it posts. Status length limit seen: ___ s
- [ ] S4 (only if S2 is shaky): embed fallback plays with no visible ad
- [ ] App boots with the tab bar and an empty Today screen
- [ ] Tab switching works; back from another tab returns to Today; back from Today exits
- [ ] Hindi shows when the phone language is Hindi
- [ ] Text is readable at 200% system font size; nothing is cut off under the status bar or gesture bar

## Later issues (placeholders)

- [ ] Playback x10, no ads, one audio at a time
- [ ] Share to Status in two taps after download; share to chat; share link
- [ ] WhatsApp not installed: chooser appears, no crash
- [ ] Offline saved videos
- [ ] Back button closes sheets first
- [ ] Notification at the chosen time
- [ ] Low battery and data saver
