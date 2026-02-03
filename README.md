# PriceTracker

PriceTracker is a lightweight prototype for a company-wide price index built from eBay listing data.
It models each official product as a ticker and rolls the most recent prices into a synthetic
"stock" so you can monitor price momentum across the entire catalog.

## What this prototype includes

- A static web UI that shows product pricing, weekly change, and momentum sparklines.
- Sample catalog data that mimics official SKUs and eBay price history.
- A clear workflow for turning product prices into an aggregate index.

## How to run

Use any static file server from the repository root, for example:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/web/` in your browser.

## Next steps for real data

1. Ingest your official product catalog (CSV, PIM, or internal API).
2. Use the eBay Browse API to search verified listings for each product SKU.
3. Normalize listings into a single daily price per product (median or VWAP).
4. Store historical prices and compute the index with a simple average.

The UI is intentionally framework-free so you can swap in a real API once the data pipeline is ready.
