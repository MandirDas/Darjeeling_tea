# Darjeeling Tea AI

A mobile-first hackathon MVP for **Flutter Siliguri + GDG Siliguri** (in partnership with **Darjeeling Himalayan Railway**). Helps tourists and first-time buyers scan a Darjeeling tea packet, view verified tasting & brewing facts, and get personalised tea recommendations.

## How Grounded AI Works

1. **Extract only**: The backend sends the compressed packet photo to Gemini Vision with a strict JSON schema (`estate`, `flush`, `grade`, `tea_type`, `visible_text`, `confidence`) and instructs it to never guess or recall tea facts from memory.
2. **Match locally**: The Express server normalizes text (lowercase, strips apostrophes/punctuation) and fuzzy-matches against `data/teas.json` (`exact`, `partial`, or `none`).
3. **Display grounded facts**: The UI renders only fields from the matched dataset row (plus a manual estate + flush fallback if confidence `< 0.5`, match fails, or the API times out).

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
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Fast Gemini Flash model used for `/api/scan` |
| `GEMINI_FALLBACK_MODELS` | `gemini-3.8-flash,gemini-4-hydrogen` | Comma-separated fallback models on transient 503/429/timeout |
| `DEMO_MODE` | `false` | Set `true` to return a cached extraction without calling Gemini |
| `PORT` | `3001` | Express server port |

## Running in Demo Mode (Stage / Offline Backup)

Set `DEMO_MODE=true` in `.env` and restart `npm run dev`.
- `/api/scan` skips the external Gemini call and returns a cached sample extraction, then runs real local matching against `data/teas.json`.
- A **DEMO MODE** badge and **Run Demo Scan** button appear in the Scan tab for one-tap demos.

## Swapping `data/teas.json`

`data/teas.json` currently ships with 3 clearly labelled `SAMPLE` rows so no real tea facts are invented. Replace the file with your verified array (changes are read live on each API request without restarting):

Required fields per object:
`estate`, `flush`, `tea_type`, `grade_examples`, `flavor_notes`, `aroma`, `liquor_color`, `strength_1to5`, `astringency_1to5`, `best_time_of_day`, `milk_recommended`, `brew_temp_c`, `brew_time_min`, `grams_per_cup`, `estate_story`, `elevation_m`, `source_urls`

Any field set to `"UNVERIFIED"` (or empty `source_urls: []`) is automatically displayed as `Not available` in the UI.

## Scripts

- `npm run dev` — Run Express server and Vite client concurrently
- `npm test` — Run server matching, scoring, and API tests (`node --test`)
- `npm run check:gemini` — Verify `GEMINI_API_KEY` in `.env` and test `gemini-4-hydrogen` (or `-- --model <name>`)
- `npm run build` — Build production client bundle into `client/dist`

## Sensible MVP Assumptions

- Client compresses images to JPEG (`max 1024px`, quality `0.82`) and rejects non-image files or files over 15 MB before upload.
- Gemini Vision calls time out after 12 seconds and surface the manual estate/flush picker immediately.
- `Recommend` uses deterministic scoring (`strength`, `time`, `milk`) on `data/teas.json` with no LLM call.
- `Compare` automatically lists estates in `data/teas.json` that have both `first` and `second` flush entries.
