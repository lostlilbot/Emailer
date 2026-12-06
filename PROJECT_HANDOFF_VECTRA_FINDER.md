# Vectra Finder — Project Handoff

Last updated: 2026-12-06

## Repository and branch
- Repository: `lostlilbot/Emailer`
- Working branch: `vectra-finder-android`
- Android source: `android-app/app/src/main/java/hn/vectra/finder/MainActivity.kt`
- Manifest: `android-app/app/src/main/AndroidManifest.xml`
- Launcher drawable: `android-app/app/src/main/res/drawable/ic_launcher.xml`
- Build workflow: `.github/workflows/vectra-finder-apk.yml`

## Product identity — preserve
- App display name: **VECTRA FINDER**
- Android application/package ID: `hn.vectra.finder`
- Keep this package ID so updates replace the existing installation rather than creating a second app.
- Custom navy/blue/gold globe-and-magnifier launcher icon was explicitly approved. Keep it.

## Product requirements
- Prioritize free public web discovery; no API key or paid service should be required for the baseline search.
- Current no-key search implementation attempts public search pages from DuckDuckGo HTML, Mojeek, Bing and Brave Search website, then extracts email addresses from result pages.
- Optional API providers/keys remain optional extras only.
- UI communicates that free public search works without API keys.
- Important validation caveat: public search-page HTML and anti-bot behavior can change. Test the no-key search against live results and report failures honestly; do not claim broad engine coverage until tested.

## Build and delivery
- Build with GitHub Actions on pushes to `vectra-finder-android`.
- Workflow build command: `gradle assembleDebug`.
- Artifact name: `Vectra-Finder-APK`.
- Desired delivered APK filename: `Vectra-Finder.apk`.
- Extract `app-debug.apk` from the Actions artifact ZIP, rename it to `Vectra-Finder.apk`, and verify the file exists and is a valid non-empty APK before sharing.
- Build environment in this workstream did not have a local Android SDK/Gradle installation; GitHub Actions is the free build route.
- Do not deliver an old artifact as if it includes the current free-search and icon changes.

## Source history / important commits
- `ea86a93f4843be82bd11998cf128acd4d5c1151a` — initial no-key public search implementation.
- `e9ec7842746f83432c781c5c39442f05d3e69ce5` — UI copy / URLDecoder update.
- `1da86df04529fd52f8c840f25a6c8bf8caa9cb24` — approved launcher icon drawable.
- `9131def1c3c5aeb9e471ee072179ee80b34e5b6e` — manifest app label and icon.
- `84a48ccf0afe168ea662decee100130b467cb271` — Kotlin generic declaration syntax correction.

## Build history at handoff
- Earlier Actions runs failed on Kotlin compilation because `List<Pair<String,String>>=when(e)` was parsed incorrectly.
- Corrected to `val pairs: List<Pair<String,String>> = when(e){` in commit `84a48cc...`.
- New Actions run `47693455837` was reported in progress at the last check (2026-12-06). Recheck its final status before proceeding.
- Previous successful artifact from run `47691732439` predates the free-search and icon work. It is obsolete for current delivery.

## Next actions
1. Check Actions run `47693455837` for completion.
2. If it fails, inspect the exact failing step and compiler/build log, fix only the actual issue, commit to `vectra-finder-android`, and re-run.
3. If it succeeds, retrieve artifact `Vectra-Finder-APK`, extract and verify `Vectra-Finder.apk`.
4. Smoke-test installation and free search where possible; distinguish build success from functional search validation.
5. Deliver the verified APK directly to the user. Keep the work zero-cost/free-tier.

## Operating constraints
- Preserve existing app identity and approved icon.
- Do not introduce paid APIs, subscriptions, or required API keys.
- Do not ask the user to perform GitHub/technical steps; handle repository and build work through connected tools where available.
- Never claim a build, test, download, or delivery succeeded until verified.
