# Philippine Herbal Medicine Dashboard

A mobile-first dashboard of Philippine medicinal plants — **Herbal PH**. Browse 1,000+ photographs of traditional medicinal plants found in the Philippines, with local names, traditional uses, and preparation notes. Installable PWA and Android app (Capacitor).

> **Disclaimer:** Educational plant database only. Not medical advice — never use for self-medication. Consult a physician or licensed herbal practitioner before using any plant medicinally.

## Setup

```bash
npm install
npm run dev        # dev server at http://localhost:3000
npm run build      # static export to out/
npx cap sync android
cd android && gradlew assembleDebug   # debug APK
```

Requires Node 20+, Python 3.10+, Pillow (`pip install pillow requests`).

## Data pipeline

`scripts/fetch_dataset.py` queries the iNaturalist API (`INATURALIST_API_BASE` in `.env`) for research-grade observations of ~30 medicinal plant species, filtered to the Philippines bounding box (4–22°N, 116–127°E). It downloads photos, resizes to ≤512px WebP, generates 128px thumbnails, and writes `public/data/metadata.json` with:

- `id`, `filename`, `species` (scientific name), `localName`, `uses`, `traditional preparation`
- dimensions, file size, mean brightness, thumbnail
- `source`, `license`, `attribution` (photographer), `observedOn`, `obsId`

```bash
python scripts/fetch_dataset.py
```

`scripts/train_classifier.mjs` embeds every dataset image with MobileNet (bundled in `public/models/mobilenet/`) and trains a softmax classifier head, writing `public/data/classifier.json` used by the on-device identifier. Re-run after dataset changes.

```bash
node scripts/train_classifier.mjs
```

`scripts/make_icons.py` regenerates the leaf icons (PWA + Android launcher).

## Features

- Sidebar tabs: **Overview** (stat cards + charts), **Gallery** (search, species filter, sort, paginated lazy grid, detail modal with traditional-use info), **Plants** (per-species explorer), **Scan** (capture or upload a plant photo, on-device AI species suggestion via MobileNet + trained classifier, compare against reference species, save captures on-device), **About** (dataset stats, license breakdown, safety cautions)
- Dark mode, installable PWA with offline support (service worker precaches all thumbnails)
- Per-image photographer credit and iNaturalist observation link
- Caution flags for species with toxic compounds (e.g., *Catharanthus roseus*, *Calotropis gigantea*, *Quisqualis indica*)

## Run on another device

- **Android phone**: copy `herbal-ph-debug.apk` to the device and allow installation from unknown sources, or `adb install herbal-ph-debug.apk`.
- **Any device (PWA)**: `npx serve out` (or any static server), open the LAN URL on your phone, then "Add to Home Screen" — works offline after first load.
- **iOS**: `npx cap add ios` and open in Xcode (requires macOS).
- **Live reload**: `npm run dev`, then `adb reverse tcp:3000 tcp:3000` and `npx cap run android --livereload --external`.

## Dataset & licensing

Images are iNaturalist observation photos under Creative Commons licenses (mostly CC-BY / CC-BY-NC). Each image's license, photographer, and observation date are recorded in `metadata.json` and credited in the app. Non-commercial use only.

## Repo

https://github.com/KixxFTW/mushroom-dashboard
