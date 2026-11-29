<div align="center">
  <img src="public/logo.png" alt="Better Tracker logo" width="180" height="180">
  <h1>Better Fitness Tracker</h1>
  <p><strong>Train, eat and track your body — all local.</strong></p>
  <p>Training, body composition, nutrition, and weekly load in a local-first desktop app.<br>
  Everything you log stays in a folder you choose. No accounts, no cloud, no telemetry.</p>

  <p>
    <a href="VERSION"><img src="https://img.shields.io/badge/version-0.10.9-4f7cff?style=flat-square" alt="Version 0.10.9"></a>
    <a href="https://github.com/wulflo/BetterTracker/actions/workflows/ci.yml"><img src="https://github.com/wulflo/BetterTracker/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2ea44f?style=flat-square" alt="MIT license"></a>
    <img src="https://img.shields.io/badge/platforms-Linux%20%7C%20Windows%20%7C%20Android-6b7280?style=flat-square" alt="Platforms">
    <img src="https://img.shields.io/badge/Tauri-v2-24c8d8?style=flat-square&logo=tauri&logoColor=white" alt="Tauri v2">
    <img src="https://img.shields.io/badge/Rust-stable-b7410e?style=flat-square&logo=rust&logoColor=white" alt="Rust">
  </p>

  <p>
    <a href="#platforms">Platforms</a> ·
    <a href="#features">Features</a> ·
    <a href="#screenshots">Screenshots</a> ·
    <a href="#build">Build</a> ·
    <a href="CONTRIBUTING.md">Contributing</a> ·
    <a href="README.es.md">Español</a>
  </p>

  <p>Current version: <strong>0.10.9</strong></p>
</div>

<img src="docs/screenshots/dashboard.en.png" alt="Better Tracker Nutrition view with food search, macros, water and recipes">

## Screenshots

| Body composition | Nutrition |
| :---: | :---: |
| <img src="docs/screenshots/body.en.png" alt="Body composition with adaptive silhouette, fat estimates and weight projection"> | <img src="docs/screenshots/nutrition.en.png" alt="Nutrition log with food search, macros and dual satiety"> |

| Training | History |
| :---: | :---: |
| <img src="docs/screenshots/training.en.png" alt="Training view with routines, weekly plan and muscle heatmap"> | <img src="docs/screenshots/history.en.png" alt="Session history with sets, volume and personal records"> |

## Contents

- [Platforms](#platforms)
- [Features](#features)
- [Data and privacy](#data-and-privacy)
- [Build](#build)
- [Verification](#verification)
- [Contributing](#contributing)
- [Known limitations](#known-limitations)
- [License and third-party notices](#license-and-third-party-notices)

## Platforms

Better Fitness Tracker is built and published for Linux, Windows and Android.

| System | Artifacts | Built-in updates |
| --- | --- | --- |
| Linux x86_64 | `.AppImage`, `.deb`, `.rpm`, `.snap`, `.flatpak` | AppImage only. `.deb`/`.rpm` update by installing the new package; `.snap`/`.flatpak` update through their store. |
| Windows 10/11 x64 | NSIS `.exe` (per-user install), `.msi` | NSIS. |
| Microsoft Store (Windows 10/11 x64) | `.msix` (signed by the Store) | No in-app updater; the Microsoft Store installs updates. |
| Android (arm64) | Signed `.apk` | Requires Android 13 or later (minSdk 33). The app downloads and verifies the APK, saves it to `Downloads/BetterTracker`, and the user installs it manually. |

The Microsoft Store build is produced separately with
`npm run build:store` and does not compile `tauri-plugin-updater`; the update
panel only explains that updates come from the Store. See
[Microsoft Store (MSIX)](docs/MICROSOFT_STORE.md).

On Linux the app uses GTK/WebKit and runs natively on Wayland. When the proprietary NVIDIA driver is detected, the app automatically disables WebKit's DMA-BUF renderer to avoid the `libnvidia-eglcore` crash that can freeze the desktop. The same compatibility path is enabled on virtual machines (QEMU/KVM, VirtualBox, VMware, Hyper-V, Xen, Parallels…) and on systems without a GPU render node, where the virtual or software GPU makes WebKit repaint several times slower. Setting `WEBKIT_DISABLE_DMABUF_RENDERER`, `WEBKIT_DMABUF_RENDERER_FORCE_SHM`, `WEBKIT_DISABLE_COMPOSITING_MODE`, `__NV_DISABLE_EXPLICIT_SYNC` or `LIBGL_ALWAYS_SOFTWARE` yourself overrides that detection. Only one instance of the app runs at a time; launching it again focuses the existing window.

## Features

The full interface is available in Spanish and English, switchable in Settings and stored on the device. Food, recipe, body-zone and metric labels are translated too.

### Alimentación

- Daily overview with current weight, BMI, estimated body-fat percentage, and weekly training volume.
- Quick weight logging plus a full measurement form without leaving the dashboard.
- Body-composition summary, macro targets, water target, and fiber target.
- Water banner with quick-add buttons (+250 ml, +500 ml, +1 L) that save the day's total to the intake log immediately.
- Dual-satiety model: gastric pressure from food volume and biochemical fullness from protein, fiber, and meal composition.
- Fat-loss trend based on saved measurements, independent of the scale.
- Weekly training summary with a muscle heatmap and the most-loaded zone.
- Overtraining alerts by muscle zone, comparing weekly sets and minutes with reasonable ranges.
- Local reminders while the app is open.

### Training

- Exercise library with muscle zones and instructions, plus custom exercises stored in the local vault.
- Reusable routines with ordered exercises, target sets and reps, and notes.
- Weekly plan to assign routines to days and keep the schedule visible.
- Mesocycles with duration, goal, and weekly progression.
- Live workout session with sets, reps, weight, RPE, rest timer, and elapsed duration.
- Automatic personal-record detection when a set beats the previous best weight for an exercise.
- Session calendar, recent sessions, weekly load, and per-exercise performance.
- Muscle heatmap, load alerts, training by zone, personal records, and zone progress.
- Exercise and training history designed to work with the append-only vault.

### History

- Complete session log with date, routine, duration, RPE, and every set.
- Workout and personal-record views with filters.
- Visible deletion of individual records or the full history, implemented as new vault events rather than destructive rewrites.

### Body

- Adaptive silhouette whose shape follows the saved circumferences; nodes can be dragged to preview changes.
- Measurements for weight, height, age, sex, neck, chest, waist, abdomen (navel), hip, arm, forearm, thigh, calf, and wrist.
- Body-fat estimates from RFM, US Navy, Deurenberg, CUN-BAE, Army (Vogel and the 2023 one-site equation), Marine Corps, and Friedl, shown separately and combined in a weighted consensus by measurement family.
- BMI, waist-to-hip ratio, waist-to-height ratio, fat mass, and lean mass.
- BMR estimates using Mifflin-St Jeor, Katch-McArdle, and Cunningham when the required data is available.
- Estimated TDEE and fat-loss trend. Body-fat percentage and waist can be tracked with measurements alone, without a scale; fat mass in kilograms appears when weight is also available.
- Weight projection with future dates based on body composition, declared or logged training frequency, monthly strength sessions, average daily steps, and average calorie intake. Expenditure is recalculated week by week with the simulated weight, and the target weight is recalculated from lean and fat mass instead of relying only on BMI.

### Nutrition

- Local food database with more than 200 common foods across 16 categories.
- Accent-insensitive search, category filters, and meal slots for breakfast, lunch, dinner, and snacks.
- Custom foods saved to the vault and available in later sessions.
- Quantities in grams, milliliters, units, cups, tablespoons, teaspoons, portions, slices, glasses, cans, bottles, fillets, and handfuls.
- Dynamic calculation of calories, protein, carbohydrates, fat, and fiber from the selected quantity and unit.
- Ephemeral daily meal draft: it is cleared when the day changes and never becomes permanent history by itself.
- One saved nutrition log per date. Saving again on the same day updates that day's log deterministically while preserving the append-only event history.
- Optional manual adjustment of macros, plus water intake and the dual-satiety indicators.
- Approximate nutritional values intended for estimation, not medical or dietary prescription.

## Data and privacy

- No accounts, cloud dependency, telemetry, or LAN/P2P synchronization.
- The vault is a folder you choose. All app data lives in `<vault>/omega`. Every new event is written as its own file (`omega/devices/<id>/events/<event-id>.json`); legacy `events.jsonl` files are still read and deduplicated by `id`.
- On Android the vault is selected with the system folder picker (SAF) and the read/write permission is kept across restarts. Daily backups live in `longlife/<device>/<date>`; the legacy `Longlife` folder is migrated when the vault is opened (desktop) and keeps being read as legacy until the user renames it via SAF.
- The app creates one copy of `omega` per day in `<vault>/longlife/<device>/<YYYY-MM-DD>` and keeps the 7 most recent copies **in total, across all devices**; older ones are overwritten. Legacy copies in `<vault>/longlife/<YYYY-MM-DD>` are still listed.
- **Settings → Backups** lets you create a copy, see each copy's date, device, and size, and **restore** it safely: only events missing from `omega` are imported into `omega/devices/restored-<copy>-<stamp>/`, without deleting or overwriting anything. Each copy stores a manifest with file count and bytes: if a sync leaves it half-copied, it shows as **damaged** and today's copy is rebuilt automatically.
- Settings includes a high-risk action to delete every `longlife` backup. It asks for confirmation, cannot be undone, and the daily backup is not recreated until the next day.
- If the event count drops below the last count seen for that vault, the app warns: an append-only vault should never shrink (this usually means an external sync tool or another machine reverted files). If you sync with a third-party tool, use incremental copy mode from the phone to the PC (do not propagate deletions) and never sync an old PC copy back over the phone.
- Barcodes are entered by hand in Intake: type or paste 6–14 digits and press "Search" (or use a USB/Bluetooth scanner that ends with Enter). UPC-A/EAN-13/GTIN codes are tried in their zero-padded and unpadded forms (12/13/14 digits), both in the app and against Open Food Facts. The app does not request camera permission and does not read images.
- **There is no encryption:** the vault is stored as plain JSON under `<vault>/omega`, and backups under `<vault>/longlife`. Do not sync it to a cloud service or share the machine without encrypting it yourself. Photos and files are not stored; pasted content is limited to plain text.
- The only network connections are the **manual** update check and the optional Open Food Facts barcode lookup when searching a code. The searched barcode is sent to `world.openfoodfacts.org`; nothing is sent in the background. Microsoft Store builds do not include the in-app updater and update through the Store.
- Desktop updates are signed with minisign and verified before installation. Android downloads a release APK with a published SHA-256 hash, verifies it, and saves it to Downloads for manual installation.
- Because events are immutable JSON files (legacy JSONL is still readable), the data remains readable and portable without the app.

The full privacy policy, including the Microsoft Store case, is in
[PRIVACY_POLICY.md](PRIVACY_POLICY.md).

## Build

Requirements: Node 22, stable Rust, and the Tauri 2 dependencies for your system.

```bash
npm ci
npm run build            # TypeScript + Vite
cargo test --manifest-path src-tauri/Cargo.toml
npm run tauri build      # package for the current platform
```

For development: `npm run tauri dev`.

On Android, after `npx tauri android init`, run once:

```bash
npm run icons
```

That command regenerates the icons from `src-tauri/icons/app-icon.png` (desktop and Android mipmaps). It is idempotent and the release workflow runs it automatically. The app does not request camera permission: barcodes are entered by hand.

The version lives in `VERSION`. After changing it:

```bash
node scripts/sync-version.mjs
```

Publishing a release requires pushing a `vX.Y.Z` tag that matches `VERSION`; a normal push to `main` only runs CI. The release workflow then builds Linux, Windows and Android, signs the updater artifacts and the APK, generates `latest.json` with the `android-aarch64` entry (URL, size, SHA-256), `release-manifest.json`, and `SHA256SUMS.txt`, and publishes the release. See [docs/VERSIONING.md](docs/VERSIONING.md) and [docs/RELEASE_SECRETS.md](docs/RELEASE_SECRETS.md).

## Verification

- `npm test` runs unit tests for metrics, food calculations, custom foods, and the daily meal draft.
- `npx tsc --noEmit` checks TypeScript types.
- `cargo test`, `cargo clippy`, and the CI workflow check Rust.
- `cargo deny` and `cargo audit` run in CI to keep dependency licenses and known advisories in check.
- The release workflow verifies each platform's artifacts and requires the updater signatures before publishing.

The full list of checks is in [CONTRIBUTING.md](CONTRIBUTING.md#tests-and-continuous-integration).

## Contributing

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md) for the development setup, the project's non-negotiable constraints, coding conventions, and the review process.

Please report security vulnerabilities privately through GitHub's advisory form rather than in a public issue:
**https://github.com/wulflo/BetterTracker/security/advisories/new**

## Known limitations

- The vault is not encrypted.
- Windows code signing is optional and no certificate is included in the repository. Without it, installers are published unsigned at the OS level, although updater artifacts remain signed.
- Windows builds are verified in GitHub Actions; Linux is verified locally and in CI.
- Body-composition and training-load estimates are orientative, not medical diagnosis.
- The bundled food database uses approximate values per 100 g/ml and is meant for estimation. It does not replace labels, official tables, or professional advice.

## License and third-party notices

The project is released under the **MIT** license. See [LICENSE](LICENSE).

The bundled Open Food Facts-derived barcode catalog is distributed under the
Open Database License (ODbL-1.0), and its contents under the Database Contents
License (DbCL-1.0). Dependency licenses, the MPL-2.0 exceptions, and the full
attribution notes are listed in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
