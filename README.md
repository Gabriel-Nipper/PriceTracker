# Sneaker Market MVP

A minimal “stock market for sneakers” MVP that tracks authenticated eBay *sold* listings, aggregates daily prices by SKU/size/condition, and builds a volume-weighted Sneaker Index. This repo uses a pluggable data provider (no HTML scraping), a SQLite database, and a lightweight HTML/CSS/JS frontend with Chart.js.

## Core architecture

- **Backend**: Node.js + Express (`src/server.js`)
- **Database**: SQLite (`data/sneaker-market.db`) with SQL migrations
- **Frontend**: Static HTML/CSS/JS in `public/`
- **Jobs**: `npm run ingest` for daily ingestion (cron-ready)

## Setup

```bash
npm install
npm run migrate
npm run seed
npm run ingest
npm run dev
```

Open `http://localhost:3000/dashboard`.

## Ingestion flow

1. Load the sneaker universe from SQLite (`sneaker_universe`).
2. Fetch *sold* listings via a provider (`DataProvider` interface).
3. Filter for authenticated listings only.
4. Insert raw sales and aggregate daily metrics by SKU + size + condition.
5. Rebuild the Sneaker Index using reference size 9 (configurable).

## Expand the sneaker universe

Update `src/scripts/seed.js` or insert rows into `sneaker_universe`. A CSV import script can be added later by following the seed pattern.

## Environment variables

- `PORT` (default: 3000)
- `DB_PATH` (default: `data/sneaker-market.db`)
- `REFERENCE_SIZE` (default: 9)
- `REFERENCE_CONDITION` (default: `new`)

## Data provider notes

A mock provider (`src/providers/MockEbayProvider.js`) reads from `data/sample-sales.json`. Swap in an eBay API provider by implementing `fetchSoldListings()` in a new class and wiring it into `src/scripts/run-ingest.js`.

## Security & compliance

This repo does **not** include HTML scraping. Replace the mock provider with an official eBay API integration to stay within rate limits and TOS.
