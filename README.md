# Mushroom Image Dashboard

A mobile-first dashboard for exploring a dataset of 1,000 mushroom images across 24 genera. Built with Next.js (static export), TypeScript, Tailwind CSS, and Recharts. Ships as an installable PWA and an Android APK via Capacitor.

> **Disclaimer:** This dashboard is for visualizing image data only. It is not a field guide and must not be used to identify edible or poisonous mushrooms. Never consume wild mushrooms based on photographs or this app — always consult a qualified mycologist.

## Setup

```bash
npm install
npm run dev        # dev server at http://localhost:3000
```

## Features

- Sidebar navigation (drawer on mobile, fixed sidebar on desktop) with four tabs:
  - **Overview** — summary cards and all charts
  - **Gallery** — lazy-loaded, paginated thumbnail grid with genus filter chips, search, sort (genus / brightness / file size / ID), and tap-to-open detail view
  - **Genera** — per-genus explorer cards (count, avg file size, avg brightness) that jump into the filtered gallery
  - **About** — dataset stats, licensing breakdown, and disclaimer
- Image detail modal: prev/next navigation (buttons, arrow keys, swipe-wrap), full metadata, iNaturalist observation link, and image download
- Dark mode toggle (persisted, respects system preference)
- Installable PWA with offline support via service worker
- Responsive from 360px, 44px+ touch targets

## Dataset

- **Source:** [iNaturalist](https://www.inaturalist.org/) open data, via the [iNaturalist API](https://api.inaturalist.org/v1)
- **Selection:** 1,000 research-grade observations with photos, balanced across 24 genera (~42 images per genus): Amanita, Agaricus, Russula, Lactarius, Boletus, Suillus, Cortinarius, Entoloma, Clitocybe, Marasmius, Mycena, Pluteus, Tricholoma, Hygrocybe, Coprinopsis, Leccinum, Ramaria, Morchella, Helvella, Calvatia, Lycoperdon, Paxillus, Pholiota, Stropharia
- **License:** Images are contributed by iNaturalist observers under Creative Commons licenses — predominantly **CC-BY-NC**, with some CC-BY, CC0, and CC-BY-NC-SA (per-image license recorded in `public/data/metadata.json`). iNaturalist observation data is released under CC0 / CC-BY.
- **Processing:** Downloaded at large size, resized to max 512px, converted to WebP (quality 82); 128px WebP thumbnails generated alongside. Photographer attribution and observation date are stored per image (`scripts/enrich_metadata.py`).

## Project structure

```
public/
  images/          # full WebP images (max 512px)
  thumbs/          # 128px WebP thumbnails
  data/metadata.json
  manifest.webmanifest
  sw.js            # service worker (offline caching)
src/
  app/             # Next.js pages (static export)
  components/      # dashboard UI components
  lib/types.ts
scripts/
  fetch_dataset.py # dataset download + processing pipeline
android/           # Capacitor Android project
screenshots/       # emulator screenshots
mushroom-dashboard-debug.apk
```

## Data pipeline

```bash
python scripts/fetch_dataset.py
```

Requires Python 3.11+ with `requests` and `Pillow`. The iNaturalist API base URL is configured in `.env` (`INATURALIST_API_BASE`, see `.env.example`); both scripts load it automatically and fall back to the public API if unset. The script queries iNaturalist for genus taxa, collects photo candidates from research-grade observations, downloads and converts images to WebP + thumbnails, and writes `public/data/metadata.json` (id, filename, genus, width, height, file size, mean brightness, source, license, observation id).

## Build (web / PWA)

```bash
npm run build      # outputs static site to out/
npx serve out      # or any static file server
```

The service worker precaches the shell and caches images/thumbnails on demand, so the app works offline once visited.

## Build the Android APK

Requirements: Node.js, Java JDK (21+), Android SDK with platform 34+.

```bash
npm install
npm run build
npx cap sync android
cd android
./gradlew assembleDebug        # Windows: gradlew.bat assembleDebug
```

The debug APK is produced at `android/app/build/outputs/apk/debug/app-debug.apk` (also copied to `mushroom-dashboard-debug.apk` in the repo root). `minSdkVersion` is 24.

To install on a device/emulator:

```bash
adb install -r mushroom-dashboard-debug.apk
```

## Run on another device

### Android phone (easiest — the APK)

1. Copy `mushroom-dashboard-debug.apk` to the phone (USB cable, `adb install`, Google Drive, etc.).
2. On the phone, open the file and allow "install unknown apps" for your file manager/browser when prompted.
3. Launch **Mushroom Survey** from the app drawer. Everything is bundled — it works fully offline.

Or via adb over Wi-Fi/USB:

```bash
adb devices                 # enable USB debugging on the phone first
adb install mushroom-dashboard-debug.apk
```

### Any phone or desktop — as a PWA (no APK needed)

1. Serve the static build from any web server reachable by the device:

   ```bash
   npm run build
   npx serve out            # or: python -m http.server -d out 8000
   ```

   For a phone on the same Wi-Fi, bind to all interfaces and open the machine's LAN IP:

   ```bash
   python -m http.server 8000 --bind 0.0.0.0 -d out
   # on the phone browser: http://<your-pc-ip>:8000
   ```

2. In Chrome (Android) or Safari (iOS), use **Install app / Add to Home Screen**. The app then runs standalone and caches itself for offline use.

### iOS via Capacitor (optional)

The project is a standard Capacitor app, so iOS works too — it just needs a Mac with Xcode:

```bash
npm install @capacitor/ios
npx cap add ios
npx cap sync
npx cap open ios     # build & run from Xcode onto a device or simulator
```

### Physical Android device via live reload (development)

```bash
npm run dev          # on the PC
adb reverse tcp:3000 tcp:3000
npx cap run android --livereload --external
```

## Testing

Verified on an Android emulator (`Medium_Phone_API_37.0`, API 37, 1080x2400). Screenshots in `screenshots/`:

- `tab-overview.png` — overview tab: summary cards, bar chart, pie chart
- `tab-menu.png` — mobile navigation drawer
- `tab-genera.png` — genera explorer tab
- `tab-gallery.png` — gallery tab with thumbnails
- `tab-modal.png` — image detail modal with metadata and navigation
- `tab-about.png` — about tab with dataset stats and licensing
- `shot1-home.png` … `shot4-modal.png` — earlier single-page layout captures
- `ui2-overview.png`, `ui2-gallery.png`, `ui2-menu.png` — redesigned UI (editorial serif + earthy palette)
