# Spike: NewPipeExtractor on the phone (reference only)

`SpikeNp.kt` was dropped into the generated Android project (`src-tauri/gen/android/app/src/main/java/app/bhakti/status/`) and called from `MainActivity.onCreate` on a background thread. It is **not built by this repo** and has a GPL-3 dependency, so it is kept here only as a record. Gradle changes used:

- `build.gradle.kts` (root): `maven { url = uri("https://jitpack.io") }` in `allprojects.repositories`
- `app/build.gradle.kts`: `compileOptions { isCoreLibraryDesugaringEnabled = true }` and
  `implementation("com.github.TeamNewPipe:NewPipeExtractor:v0.27.1")`, `implementation("com.squareup.okhttp3:okhttp:4.12.0")`, `coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.5")`

Results: see `spikes/RESULTS.md`.
