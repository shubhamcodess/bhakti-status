# Phase 0 spike results

**Status: INCOMPLETE. No spike has been run on an Android phone (the APK build is deferred to a CI build once the UI is presentable).** Desktop (macOS) results are below. The agent that wrote this had no Android SDK, NDK, `adb` or device. Only a desktop (macOS) check of S1 was possible. Nothing below should be read as a pass of S0 to S4.

| Spike | Result | Evidence |
|---|---|---|
| S0 Tauri Android hello-world, APK size, Android and WebView versions | **Not run** | No Android toolchain on the build machine. Owner to run. |
| S1 `rustypipe` on `aarch64-linux-android` | **Not run on Android.** Desktop-only partial result below | `spikes/s1-rustypipe/` |
| S2 play stream in WebView `<video>` | **Not run** | Blocked by S0. Also see the muxed-stream finding below. |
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
