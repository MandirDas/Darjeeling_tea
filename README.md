# Chiya — Darjeeling Tea Atlas (Darjeeling Tea AI)

A mobile-first showcase app for **Flutter Siliguri + GDG Siliguri** (in partnership with **Darjeeling Himalayan Railway**). Helps tourists and first-time buyers scan a Darjeeling tea packet, inspect visible authenticity cues, learn verified tasting & brewing facts with visual infographics in multiple languages, time their steep, and ask the **Chiya Concierge** grounded questions.

## How Grounded AI Works

1. **Extract only**: The backend sends 1 or 2 compressed packet photos (front and optional back) to Gemini Vision with a strict JSON schema (`estate`, `flush`, `grade`, `tea_type`, `visible_text`, `confidence`, plus packaging `darjeeling_logo_visible`, `tea_board_mark_visible`, `certification_number_text`, `notes`) and instructs it to never guess or recall tea facts from memory.
2. **Match locally**: The Express server normalizes text (lowercase, strips apostrophes/punctuation) and fuzzy-matches against `data/teas.json` (`exact`, `partial`, or `none`), picking the best matching row if an estate has multiple variants for the same flush.
3. **Display grounded facts**: The UI renders only fields from the matched dataset row (plus a manual estate + flush fallback if confidence `< 0.5`, match fails, or the API is busy).

## Features

- **Mobile-First UI & 5-Tab Bottom Nav**: Styled with Fraunces + DM Sans, deep tea green (`#1F4D3A`), warm amber (`#D98E04`), cream (`#FAF5E9`), and soft sage (`#EDF3EE`), with 5 bottom tabs: **Scan**, **Discover**, **Recommend**, **Compare**, and **Saved**.
- **Discover Estates & History (`Discover` tab)**: Browse all 10 Darjeeling estates as cards (name, elevation, available flushes, one-line story), filter by **Flush** (`First`, `Second`, `Autumn`) and **Strength** (`Mild`, `Medium`, `Bold`), and tap any estate to open its dedicated estate page with all harvest rows, full story, sources, and **View Estate on Map ↗** button.
- **1- or 2-Image Scan + Viewfinder + Sample Thumbnails**: Camera viewfinder frame with corner guides, separate gallery upload and optional back-label capture (`<= 1024px`), `"Reading the label..."` progress state, and 4 sample packet thumbnails in `client/public/samples/` (`Try a sample`).
- **Dedicated Scan Result Page**: Scanning or picking a tea opens the Result Card cleanly on its own page (`← Scan another tea`) instead of scrolling past the camera view.
- **Rich Grounded Result Card + Dark Card Variant + Language Redesign Animation**: Includes a Dark/Light mode toggle on the result card only, **top-to-bottom shimmering & staggered waterfall cascade** while switching between **English**, **Hindi**, **Bengali**, and **Nepali** (`POST /api/translate`), grade chips, flavor & **Best For** chips, **Liquor Colour swatch**, **Caffeine**, 1–5 bars, 3 brewing icon tiles, estate story, **View Estate on Map ↗**, `♡ Save` bookmark, and optional `"Was this right?"` feedback sheet.
- **Authenticity Cues**: Reports `seen` / `not seen` / `unclear` for Darjeeling GI Logo, Tea Board Mark, and printed certification number, with the disclaimer: *"Based on what is visible in the photo. This is not proof of authenticity."*
- **Chiya Concierge Visual Chat (`POST /api/chat`)**: Memory- & catalog-aware assistant using structured JSON responses (`intent`, `highlights`, and grounded `visualCard`) to render inline brewing ritual cards, food-pairing graphics, liquor/strength summaries, origin contours, and comparison tea picks right inside chat bubbles while prefixing general tips with `"General suggestion:"`.
- **Circular Steep Timer**: Circular SVG countdown timer in the result card initialized from `brew_time_min` showing water temperature and leaf grams, with Pause, Reset, and gentle chime/vibration completion alert.
- **Read Aloud (`Listen` / `Stop`)**: Speaks a concise (~15–20s) grounded summary using the browser's `window.speechSynthesis` (`en-IN`, `hi-IN`, `bn-IN`, `ne-NP`), skipping `UNVERIFIED` fields, using any active translated card text without extra API calls, checking `speechSynthesis.getVoices()` (plus `voiceschanged`) before enabling, and stopping cleanly on tab change, unmount, or new scan.
- **Shareable 1080×1350 Tea Card (`Share`)**: Renders a downloadable 1080×1350 PNG card on canvas from grounded catalog facts (estate, flush badge, 2–3 flavour notes, brew temp/time/grams, strength bar, `"Verified Darjeeling tea data"`, `VITE_APP_URL`, and no user photo) with live preview, `navigator.share` file sharing when supported, and PNG download + `"Share text on WhatsApp"` fallback.
- **Seasonal "Fresh Now" Harvest Badge**: Uses `data/seasons.json` via `getSeasonStatus()` to display `In season now`, `Recently harvested`, or neutral `Typically harvested <months>` (`"Teas on shelves now are from that harvest."`) badges on `TeaResultCard` and `Discover` cards, with a `?date=YYYY-MM-DD` query-param preview override (`Demo date` chip).
- **Personalised Quiz, Saved Tab & Flush Comparison**: Deterministic scoring (`Recommend`) with an optional 4th `best_for` cup-goal question (`relaxation` / `focus` / `refreshment`), a dedicated **Saved** bottom tab (and Saved list in Recommend) backed by `localStorage`, and side-by-side First vs Second Flush comparison (`Compare`).

## Quick Start

```bash
cp .env.example .env
# Add your GEMINI_API_KEY in .env (or set DEMO_MODE=true for offline demo)
npm install
npm run dev
```

- Frontend (Vite + React): `http://localhost:5173` (proxies `/api` to backend)
- Backend (Express): `http://localhost:3001`

To test on a phone on the same Wi-Fi, open the Network URL printed by Vite (`vite --host`).

## Environment Variables (`.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | — | Server-side Google AI Studio API key (never exposed to browser) |
| `GEMINI_MODEL` | `gemini-4-hydrogen` | Primary vision model used for `/api/scan` (`thinkingLevel: "LOW"`) |
| `GEMINI_FALLBACK_MODELS` | `gemini-3.8-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite` | Automatic fallback chain on transient 429/503/timeout |
| `GEMINI_TEXT_MODEL` | `gemini-3.5-flash-lite` | Fast model used for `/api/translate` and `/api/chat` |
| `DEMO_MODE` | `false` | Set `true` to return cached sample responses across `/api/scan`, `/api/translate`, and `/api/chat` |
| `RATE_LIMIT_MAX_PER_MIN` | `30` | Per-IP rate limit across all `/api/*` endpoints |
| `PORT` | `3001` | Express server port |
| `VITE_APP_URL` | current origin | Public app URL rendered onto 1080×1350 Share Tea Cards and share captions |

## Cost & Safety Guardrails

- Per-IP rate limiting (`30 req/min` default) on all `/api/*` routes returning `429 RATE_LIMITED`.
- Server logs never print `GEMINI_API_KEY` or image base64 bytes.
- Client compresses uploaded images (`<= 1024px`) and rejects non-image files or files over 15 MB.
- Set `DEMO_MODE=true` in `.env` as an offline/stage backup: `/api/scan`, `/api/translate`, and `/api/chat` all return cached grounded responses without external API calls.

## Dataset (`data/teas.json`)

Contains 30 verified rows across 10 Darjeeling estates (`Makaibari`, `Castleton`, `Margaret's Hope`, `Jungpana`, `Thurbo`, `Goomtee`, `Happy Valley`, `Singell`, `Glenburn`, `Badamtam`), read live on each request. Includes optional `best_for` (array of strings), `caffeine_level` (`"low"` | `"moderate"` | `"high"` | `"UNVERIFIED"`), `estate_lat` / `estate_lng` (`number | null`), and `image_url`. Any field set to `"UNVERIFIED"` or `null` (or empty `source_urls: []`) renders as `Not available` in the UI.

### Seasonal Harvest Windows (`data/seasons.json`)

Defines typical monthly windows (`first`: 3–4, `second`: 5–6, `monsoon`: 7–9, `autumn`: 10–11) for the Seasonal badge and `?date=YYYY-MM-DD` demo override. Marked `"verified": false` with a verification note—these are typical harvest windows that should be confirmed against Tea Board / individual estate sources before treating them as exact dates.

### Community Shops & Estate Counters (`data/places.json`)

Stores local Darjeeling tea counters and estate tasting rooms rendered in **"Where to buy"** sections (Discover and estate pages). By default, `data/places.json` ships with clearly labelled `SAMPLE` entries set to `"verified": false` so unverified shops stay hidden cleanly.

To add a real verified location:
1. Add an object to `data/places.json` with:
   ```json
   {
     "id": "unique-slug",
     "name": "Verified Shop or Tasting Room Name",
     "type": "shop",
     "area": "Neighbourhood / Valley",
     "estate": "Makaibari",
     "mapUrl": "https://www.google.com/maps/search/?api=1&query=...",
     "website": "https://example.com",
     "verified": true,
     "addedOn": "YYYY-MM-DD"
   }
   ```
   (`type` must be `"shop"` or `"estate_counter"`; `estate` and `website` are optional).
2. Remove `"SAMPLE"` / `"UNVERIFIED"` markers and set `"verified": true` only after confirming the place. `/api/places` and `getVerifiedPlaces()` automatically hide empty results and unverified entries.

### Editorial Copy & Configurable Links (`client/src/config/content.js`)

Static copy for the Ghum Festival theme panels (`Buy local, buy authentic`, `What is a flush?`, `Darjeeling Tea Glossary`, `Darjeeling GI Protection`, and the Home `Why This App` strip) lives in [client/src/config/content.js](./client/src/config/content.js).
- Glossary definitions include a verification TODO comment until confirmed against Tea Board / estate references.
- Set `VITE_TEA_BOARD_URL` in `.env` (or Vercel Env Vars) to display the Tea Board external link inside the GI explainer card; leave it unset to hide the button cleanly.

## Tea Passport Stamp Rules

Stamps are stored offline per browser under `localStorage` key `"teaPassport.v1"` (`"Stamps are saved on this phone only."`). No backend state or additional API calls are used.

A stamp is awarded **only** when all conditions pass:
1. Scan originates from a real photo submitted to `/api/scan` (blocked for `DEMO_MODE` and sample thumbnails unless `?demo=1` is present in the URL).
2. Either `matchType === "exact"` with extraction confidence `>= 0.5`, or `matchType === "partial"` where the visitor taps a flush button resolving to a real row in `data/teas.json`.
3. The estate exists in `data/teas.json` (manually picked teas, Discover pages, recommendations, Saved shelf, and Surprise Me never award stamps).

One stamp is kept per estate; scanning another flush from the same estate appends that flush to the estate record without creating a new stamp or changing its `firstDate`.

## Scripts

- `npm run dev` — Run Express server and Vite client concurrently
- `npm test` — Run server unit & mocked API tests (`node --test`)
- `npm run check:gemini` — Verify `GEMINI_API_KEY` in `.env` and test `gemini-4-hydrogen` (or `-- --model <name>`)
- `npm run build` — Build production client bundle into `client/dist`
# Darjeeling_tea

## Deploying to GitHub & Vercel

1. Push the repository to GitHub (`.env` is gitignored so your API key stays local):
   ```bash
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```
2. Import the repository in **Vercel** (configured for **Vercel Services** via [vercel.json](./vercel.json)):
   - `client` service (`root: "client"`, `framework: "vite"`, `outputDirectory: "dist"`) serves `/`
   - `server` service (`root: "server"`, `framework: "express"`, `entrypoint: "index.js"`) serves `/api/*`
   - Test both services locally with `vercel dev` (after `vercel login`) or `npm run dev`.
   - Add Environment Variables in Vercel Project Settings:
     - `GEMINI_API_KEY` (required for live scan, translate, and chat)
     - `GEMINI_MODEL=gemini-4-hydrogen`
     - `GEMINI_FALLBACK_MODELS=gemini-3.8-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite`
     - `GEMINI_TEXT_MODEL=gemini-3.5-flash-lite`
     - `DEMO_MODE=false` (or `true` as an offline/stage fallback)
   - Note: Vercel serverless functions have a 4.5 MB request body limit; client-side `<= 1024px` JPEG compression keeps 1–2 attached photos well under 1 MB.
