# Working rules for agents on this repo

The product plan is [`PLAN.md`](PLAN.md). The MVP is split into **4 GitHub issues, done strictly in order**, one PR per issue:

| Order | Issue | Covers (PLAN.md) | Suggested developer model |
|---|---|---|---|
| 1 | Spikes + foundation | Phase 0, Phase 1 | `Claude_Opus_5_5` (spike results need judgment) |
| 2 | Content engine + Today, dashboard, category | Phase 2, Phase 3 | `Claude_Sonnet_5_5` |
| 3 | Reels, ad-free playback, WhatsApp share and Status | Phase 4, Phase 5 | `Claude_Opus_5_5` (native plugin + playback) |
| 4 | Search, MVP polish, signed release APK | Phase 6, MVP part of Phase 7, Phase 8 release | `Claude_Sonnet_5_5` |

Pick the **lowest-numbered open issue**. Do not start the next one until the previous PR is merged.

## How to work an issue

1. Read the issue, then the PLAN.md sections it names, then this file.
2. One-time setup per clone: `git config core.hooksPath .githooks` (enforces the commit format below).
3. Branch from up-to-date `main`: `issue-<N>-<short-slug>`, for example `issue-1-spikes-foundation`.
4. Work through the issue's task checklist. Commit in small, reviewable steps.
5. Run `npm test` and `cargo test` (once they exist) before each push.
6. Open a PR against `main` with the template filled in, the body starting `Closes #<N>`, and the PR title in the same format as commits.
7. In the PR, state honestly what was checked on a real Android phone and what the owner still needs to check by hand. Never claim a device check you didn't do.
8. If you have to deviate from PLAN.md, update PLAN.md in the same PR and list the change under "Deviations".
9. Stop after opening the PR. A reviewer agent reviews it; review fixes go on the same branch.

## Commit and PR title format

```
<type>(<scope>): <summary> [<Role> - <Model>]
```

- `type`: feat, fix, refactor, test, docs, chore, build, ci
- `Role`: `Developer` (writing the change) or `Reviewer` (fixes made during review)
- `Model`: the model you are running as, for example `Claude_Opus_5_5`, `Claude_Sonnet_5_5`

Examples:

```
feat(filter): port Focusify logic engine with devotional fixtures [Developer - Claude_Sonnet_5_5]
fix(share): fall back to chooser when WhatsApp is missing [Reviewer - Claude_Opus_5_5]
```

**No AI attribution anywhere:** no `Co-Authored-By:` trailers, no "Generated with ..." lines in commits, PRs, issues, release notes or docs. The role tag above is the only model reference. The hook rejects attribution lines.

Git identity for this repo is `Shubham Prakash <prakashshubham36@gmail.com>` (set in the local git config). Don't change it.

## Engineering rules

- **Lean build.** Tauri v2 + Svelte 5 + TypeScript + plain CSS. Ask before adding any npm or Cargo dependency over 50 KB (gzipped JS) or 1 MB (compiled native). Never add Electron, React, a UI kit, Tailwind, or a web-font bundle.
- **Reuse before writing.** Port Focusify's `logic-engine.js` (and its tests) for filtering, and notch-porch's `AD_SKIP` script and `discover.js` helpers. Sources: <https://github.com/shubhamcodess/focusify-yt> and <https://github.com/shubhamcodess/notch-porch>; file paths are in PLAN.md §3. Keep a "ported from" comment at the top of each ported file.
- **Data, not code.** Deities, aliases, query templates, filter keywords, channels, weekday themes and festival dates live in `src/data/*.json`. The engine must stay domain-neutral, as it is in Focusify.
- **Never guess festival or tithi dates.** Take them from an authoritative panchang, check against a second source, and record the source in the file header.
- **Test on a real phone** for anything touching playback, sharing, notifications or the back button. Record results in `docs/DEVICE_CHECKLIST.md`.
- **Tests stay green.** Rust tests use recorded fixtures, never the live network.
- **The UI is for a non-technical user.** Touch targets of 48 dp or more, base text of 17 px, every string through i18n (en + hi), at most 3 taps from launch to sharing to Status.
- **No secrets in git.** The release keystore and its passwords go in CI secrets only.
- **Privacy:** no analytics, no accounts, no telemetry.
