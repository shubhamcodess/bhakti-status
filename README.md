# Bhakti Status

A small Android app for devotional video. Pick a god or search, tap a short video, and WhatsApp opens with the video ready to post as a **Status** or send to a chat. You can also start from the YouTube app: **Share, then Bhakti Status**.

Built with Tauri v2 (Rust shell), Svelte 5 and a small Kotlin layer. The release APK is about 7 MB.

- Product plan: [`PLAN.md`](PLAN.md)
- Rules for contributors and agents: [`CLAUDE.md`](CLAUDE.md)
- Design notes: [`docs/DESIGN.md`](docs/DESIGN.md)

## Install on an Android phone

1. Get the APK: open the latest **Android APK** run in the [Actions tab](../../actions/workflows/android.yml) and download the `bhakti-status-apk` artifact (a zip containing the `.apk`), or download the `.apk` from the [Releases](../../releases) page when a version has been tagged.
2. Copy the `.apk` to the phone (cable, Drive, WhatsApp to yourself).
3. Open it on the phone and allow **Install unknown apps** for the app you opened it from.
4. Open **Bhakti Status**. Use YouTube's Share menu to send it a video, or browse inside the app.

On Xiaomi/Redmi phones installing with `adb install` also needs **Install via USB** switched on in Developer options.

## How it works

1. Browsing shows a list of short videos (titles and thumbnails only, nothing is downloaded).
2. Tapping one downloads just that video at up to 480p (about 1 to 3 MB for a 30 second clip), joins the picture and sound into one MP4, and opens WhatsApp's share screen.
3. Downloaded clips live in the app cache: at most 150 MB, and anything older than 7 days is deleted.

Only videos up to 3 minutes can be sent. Video data comes from YouTube through [NewPipeExtractor](https://github.com/TeamNewPipe/NewPipeExtractor) (GPL-3.0), so this app is for **personal, sideloaded use**, not for the Play Store.

## Develop

```bash
npm install
git config core.hooksPath .githooks   # enforces the commit format
npm test                               # Vitest
npm run check                          # svelte-check
npm run dev                            # UI in a browser (a mock stands in for the Android bridge)
```

Building the APK needs JDK 17, the Android SDK and NDK 27, and the Rust target `aarch64-linux-android`:

```bash
npx tauri android build --apk --target aarch64
```

### Signing

A release key is read from `src-tauri/gen/android/keystore.properties` (git-ignored) or from the environment (`KEYSTORE_FILE`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`). Without one the build is signed with the Android debug key, which installs but cannot update an app signed with a different key. CI reads the same four values from the repository secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. Keep the keystore file backed up: without it, future versions cannot install over an existing one.

## Privacy

No analytics, no accounts, no telemetry. The app talks only to YouTube to search and download the video you pick.
