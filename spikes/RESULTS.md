# Phase 0 spike results

**Status: INCOMPLETE. S0 and S1 were run on a real phone on 2026-11-28; S2, S3 and S4 have not been.** Desktop (macOS) results are also below. The agent that wrote this had no Android SDK, NDK, `adb` or device. Only a desktop (macOS) check of S1 was possible. Nothing below should be read as a pass of S0 to S4.

| Spike | Result | Evidence |
|---|---|---|
| S0 Tauri Android hello-world, APK size, Android and WebView versions | **Partly done on a phone (2026-11-28).** Debug APK builds, installs over USB and boots with the tab bar and an empty Today screen (owner confirmed by eye). Release APK size not measured (the debug APK is 129 MB, which is not the release size). | Phone: Redmi 23090RA98I, Android 15 (API 35), arm64-v8a, WebView 157.0.8103.50, WhatsApp installed. Needs "Install via USB" on (Xiaomi). |
| S1 `rustypipe` on `aarch64-linux-android` | **Run on the phone.** Compiles only with a workaround; search and channel listing work; **stream URLs return HTTP 403**; 0 muxed streams (see below) | local branch `spike-device` (not pushed, GPL code) |
| S2 play stream in WebView `<video>` | **Not possible yet** | Nothing to play: stream URLs return 403 on desktop and on the phone. |
| S3 send MP4 to WhatsApp, "My status", Status length limit | **Not run** | Needs a phone with WhatsApp. |
| S4 embed fallback with `AD_SKIP` | **Not run** | Needed only if S2 is shaky; given the finding below, S2 is already in doubt. |

## S1 desktop check (macOS, `rustypipe` 0.11.4, 2026-11-28)

Run with `cd spikes/s1-rustypipe && cargo run --release`.

- (a) `search("hanuman chalisa")`: **works**, 19 items, Hindi titles returned.
- (b) `channel_videos` for the channel of the first hit (T-Series Bhakti Sagar): **works**, 30 items.
- (c) `player(video_id)`: **works as a call**, but **returned 0 muxed streams** (`video_streams` empty), only video-only streams (15 to 22) and audio streams (5 to 60).
- Survey of the first 10 search results: **0 of 10** had a muxed (audio + video) stream. This matters because PLAN.md section 5.2 assumes a muxed itag 18 MP4 for both in-app playback and the file shared to WhatsApp.

This is one client, one machine, one day. It may differ on the phone or with a different rustypipe client configuration, so the first job of the on-device S1/S2 run is to re-measure this.

## Desktop follow-up (macOS, 2026-11-28): stream bytes could not be downloaded

Run with `cd spikes/s1-rustypipe && cargo run --release -- survey` and `-- fetch <video_id> <out_dir>`.

1. **Only the iOS client works.** For 5 videos x 5 player clients, `Ios` returned streams (still **0 muxed**; 18 to 22 video-only and 5 audio). `Desktop`, `Mobile`, `Tv` and `Android` all **failed with "deobfuscation error"** (`could not extract sig fn name` / `could not get deobf data`). So rustypipe 0.11.4 (the latest release on crates.io) can no longer read YouTube's current player JavaScript. Earlier results (`player()` working) were the iOS fallback.
2. **The stream URLs return HTTP 403.** Downloading the H.264 360p video-only stream and the AAC audio stream with `curl` (iOS user agent, `Range: bytes=0-`) gave 403 for both. `rustypipe-downloader` 0.3.1 (which also joins video and audio with ffmpeg) got 403 as well, so this is not just my curl flags.
3. Likely cause (not confirmed): the iOS-client URLs now need a PO token, which rustypipe provides through the separate `rustypipe-botguard` crate. Not tried. It is also possible that this network or IP is being limited. I did not get a ground-truth comparison from another tool (for example yt-dlp).

**Consequence:** the PLAN section 5.2 primary strategy (resolve a URL and play it in `<video>`) is **not proven**, and S2 could not be run even on desktop because no media bytes could be fetched. The risk in PLAN section 9 ("YouTube changes break stream extraction") is real today, and the fallback player (S4, embed + AD_SKIP) now matters more. Next steps for whoever continues:
- try `rustypipe-botguard` (PO tokens) with the iOS client, and re-run `fetch`;
- run a one-off comparison with yt-dlp on the same machine to separate "library is stale" from "network blocked";
- run S4 (embed with injected `AD_SKIP`) in the Tauri desktop window, which needs no stream download.

## On-device S1 (Redmi 23090RA98I, Android 15, 2026-11-28)

A local-only branch (`spike-device`) added `rustypipe` to the Tauri app and ran the checks at startup, writing a report file that was read back with `adb run-as`.

- **Build:** `rustypipe` does **not** compile for `aarch64-linux-android` out of the box: `rquickjs-sys` has no prebuilt Android bindings. It builds with `rquickjs-sys = { version = "0.9", features = ["bindgen"] }`, `LIBCLANG_PATH` pointing at Xcode's libclang, and `BINDGEN_EXTRA_CLANG_ARGS_aarch64_linux_android="--sysroot=<NDK>/toolchains/llvm/prebuilt/darwin-x86_64/sysroot --target=aarch64-linux-android24"`. TLS: `rustls-tls-webpki-roots` (no OpenSSL). CI will need the same settings.
- **(a) search** "hanuman chalisa": works, 19 items. **(b) channel_videos:** works, 30 items.
- **(c) streams:** `Desktop` and `Android` clients fail with deobfuscation errors; `Ios` returns 15 to 22 video-only and 5 audio streams, **0 muxed**. Fetching the first 1 MB of a stream (with and without the iOS user agent, `Range` header) returned **HTTP 403 Forbidden** for all 3 videos tried.

So the desktop result reproduces on the phone: the library can browse YouTube but cannot yet deliver playable media bytes. The phone and the Mac may share the same public IP (same home network), so an IP block is not ruled out.

## Ground truth: yt-dlp downloads fine from the same Mac (2026-11-28)

`yt-dlp` 2026.11.23 (standalone macOS binary, kept in the git-ignored `.android-workspace/`) on the same machine and network:

- Listed all formats for the same video (`AETFvQonfV8`) and downloaded a 20 s clip (video itag 134, H.264 360p, plus audio itag 140, AAC), which `ffmpeg` joined into one MP4 (`h264 640x360` + `aac`, 1.6 MB, 7 s).
- **There is no muxed format** (no itag 18): only video-only and audio-only formats. So the "0 muxed" finding is YouTube's current behaviour, not a rustypipe bug. Playback and sharing need an adaptive pair joined into one MP4.

So the 403s are **not** a network or IP block. They come from the `rustypipe` 0.11.4 client (stale player-script handling and/or missing PO tokens). Stream delivery is possible today; the open question is which extractor we can run inside the app: rustypipe with PO tokens, NewPipeExtractor in the Kotlin plugin, or another approach.

## NewPipeExtractor on the phone (Redmi 23090RA98I, Android 15, 2026-11-28): WORKS

NewPipeExtractor v0.27.1 (Kotlin/Java, GPL-3.0, via JitPack, OkHttp downloader, core-library desugaring) was called from `MainActivity` at startup. Reference code: `spikes/newpipe/`.

- **Search** "hanuman chalisa": OK, 19 items.
- **Stream info** for 3 videos: OK, each with 12 to 16 video-only streams (up to 2160p; H.264, VP9, AV1) and 5 to 60 audio streams (AAC/HE-AAC `m4a`, Opus), all `PROGRESSIVE_HTTP` direct URLs. **0 muxed**, as with yt-dlp.
- **Downloading bytes:** for all 3 videos, a `Range` request for the first 1 MB returned **HTTP 206 with 1,048,576 bytes** for both the 480p H.264 video-only stream and the AAC audio stream. This is the check that failed (403) with rustypipe.
- **Gotcha:** the first run failed with `UnknownHostException` while the phone screen was locked (Android/HyperOS paused the app's network); it worked with the screen on. Downloads and sharing should run in a foreground service or while the app is visible.
- **No build workarounds** were needed, unlike rustypipe (no bindgen). The cost is the Kotlin side only: JitPack repo, desugaring, OkHttp.

**Decision input for the owner (not yet taken):** NewPipeExtractor is a working extractor today. Suggested playback/share strategy for issue 2/3: resolve streams in the Kotlin plugin (NewPipeExtractor), prefer an H.264 (`avc1`) video-only stream <= 480p plus AAC (`mp4a.40.2`) audio, play the pair in the WebView with a small MediaSource player (or have the plugin download both), and join them into one MP4 with Android `MediaMuxer` for WhatsApp. Still unproven on the device: S2 (playing the pair in the WebView), the `MediaMuxer` step, S3 (WhatsApp Status) and whether the extractor keeps working as YouTube changes (NewPipe ships fixes quickly, so a dependency bump is the maintenance path). GPL-3 applies to the whole app if distributed (PLAN section 10, question 3).

## S2 and S3 on the phone (Redmi 23090RA98I, Android 15, 2026-11-28)

Reference code: `spikes/newpipe/` (`SpikeClip.kt`, `SpikePlayActivity.kt`, `MainActivity.kt`; local-only, GPL dependency).

- **S2, play in the WebView: PASS.** NewPipeExtractor resolved a 30 s video; the plugin downloaded the 480p H.264 video-only stream (2290 KB) and the AAC audio stream (474 KB) in 1651 ms, joined them with `MediaMuxer` in 275 ms (2.7 MB MP4), and a WebView `<video>` (served through `WebViewAssetLoader`) played it: 854x480, no errors, 115 frames and 69 KB of decoded audio bytes after 5 s. The owner was asked to confirm picture and sound by ear/eye; the decode counters above are the machine evidence. (Playing the pair directly via MediaSource, without joining first, was NOT tested; joining first works and is simpler.)
- **S3, WhatsApp: PASS up to the Status screen.** The app registered as an Android share target for `text/plain`, so a YouTube Short shared from the YouTube app (Share, then "Bhakti Status") was resolved, downloaded (1356 KB), joined and handed to WhatsApp with `ACTION_SEND` + `FileProvider`. **Total time from tapping our share target to WhatsApp opening: 6.9 s** (resolve + download + mux, on home Wi-Fi). The owner confirmed the video arrived in WhatsApp at the Status stage. **Not recorded:** whether the Status was actually posted, WhatsApp's current Status length limit, and the "WhatsApp not installed" fallback (coded, untested).
- **Not tested:** S4 (embed fallback) is not needed for now; extractor drift over time; background/foreground-service behaviour when the screen is locked (the first extractor run failed with a DNS error while locked).

## Playback/share strategy, as shown by the spikes (proposal for the owner)

1. Resolve streams with NewPipeExtractor in the Kotlin plugin (not rustypipe).
2. Browse lists show metadata and thumbnails only; download only the tapped video: H.264 video-only <= 480p + AAC audio, joined with `MediaMuxer`, played from the local file.
3. Share to WhatsApp (chat or Status) with the same file through `FileProvider`.
4. Also register the app as a share target so YouTube -> Share -> Bhakti Status works (verified).
5. Size-capped LRU cache plus 7-day cleanup; favourites kept separately.

## What this means for the playback strategy

Not decided. Candidates, in the order I would test them on the phone:

1. **Adaptive pair:** play a video-only stream and an audio-only stream together (two media elements kept in sync, or MediaSource). For sharing, mux into one MP4 on the device (needs a muxer in the Kotlin plugin, for example Media3 `Transformer`/`MediaMuxer`, which also covers the later trim feature).
2. **Check other rustypipe player clients / options** for a muxed stream (rustypipe lets you choose the client order); re-run the survey.
3. **S4 embed fallback** with `AD_SKIP` and JSON prune (PLAN.md section 5.2, fallback). The shared file would then still need option 1.

The go/no-go rule in the issue ("if S1 and S4 both fail, stop") is not triggered yet because neither has been run on a device.

## Licence flag (PLAN.md section 10, question 3)

`rustypipe` is **GPL-3.0** (crate metadata and README). Linking it into the app makes the app GPL-3 if the app is ever distributed. This is fine for personal sideloaded use (PLAN.md section 9), but the owner should confirm before issue 2 depends on it.

## Owner to do on the phone

1. Install the Android SDK + NDK (`npm run tauri android init`), build the release APK for `aarch64`, install it, and record APK size, Android version and WebView version here.
2. Port `spikes/s1-rustypipe` into a Tauri command and repeat (a), (b), (c) on the device, including the muxed survey.
3. Run S2, S3 (and S4 if needed) and fill the table above and `docs/DEVICE_CHECKLIST.md`.
