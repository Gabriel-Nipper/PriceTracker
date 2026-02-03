import db from "../db.js";
import { filterByIqr, iqr, median, trimmedMedian } from "./metrics.js";

const dateOnly = (dateString) => new Date(dateString).toISOString().slice(0, 10);

const insertRaw = db.prepare(
  `INSERT OR IGNORE INTO raw_sales (
    ebay_item_id,
    sku,
    brand,
    model,
    condition,
    size_us,
    sale_price,
    shipping,
    total_price,
    date_sold,
    authenticated_flag,
    listing_url,
    confidence_score
  ) VALUES (
    @ebay_item_id,
    @sku,
    @brand,
    @model,
    @condition,
    @size_us,
    @sale_price,
    @shipping,
    @total_price,
    @date_sold,
    @authenticated_flag,
    @listing_url,
    @confidence_score
  )`
);

const upsertAggregate = db.prepare(
  `INSERT INTO daily_aggregates (
    sku,
    condition,
    size_us,
    date,
    median_price,
    low_price,
    high_price,
    volume,
    iqr,
    trimmed_median,
    data_quality
  ) VALUES (
    @sku,
    @condition,
    @size_us,
    @date,
    @median_price,
    @low_price,
    @high_price,
    @volume,
    @iqr,
    @trimmed_median,
    @data_quality
  )
  ON CONFLICT (sku, condition, size_us, date) DO UPDATE SET
    median_price = excluded.median_price,
    low_price = excluded.low_price,
    high_price = excluded.high_price,
    volume = excluded.volume,
    iqr = excluded.iqr,
    trimmed_median = excluded.trimmed_median,
    data_quality = excluded.data_quality`
);

export const ingestSneaker = async ({ sneaker, provider, since }) => {
  const listings = await provider.fetchSoldListings({ sku: sneaker.sku, since });
  const inserted = [];

  for (const listing of listings) {
    if (!listing.sku || listing.sku !== sneaker.sku) {
      continue;
    }

    const confidence = listing.sku === sneaker.sku ? 1 : listing.confidence_score || 0;
    if (confidence < 0.85) {
      continue;
    }

    const record = {
      ebay_item_id: listing.ebay_item_id,
      sku: sneaker.sku,
      brand: sneaker.brand,
      model: sneaker.model,
      condition: listing.condition,
      size_us: listing.size_us,
      sale_price: listing.sale_price,
      shipping: listing.shipping,
      total_price: listing.sale_price + listing.shipping,
      date_sold: dateOnly(listing.date_sold),
      authenticated_flag: listing.authenticated_flag ? 1 : 0,
      listing_url: listing.listing_url,
      confidence_score: confidence,
    };

    const result = insertRaw.run(record);
    if (result.changes > 0) {
      inserted.push(record);
    }
  }

  return inserted;
};

export const aggregateForDates = ({ sku, dates }) => {
  const dateList = [...new Set(dates)];
  const byDate = db.prepare(
    `SELECT * FROM raw_sales WHERE sku = ? AND date_sold = ? AND authenticated_flag = 1`
  );

  for (const date of dateList) {
    const rows = byDate.all(sku, date);
    const groups = new Map();

    for (const row of rows) {
      const key = `${row.condition}-${row.size_us}`;
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key).push(row);
    }

    for (const [key, group] of groups.entries()) {
      const [condition, sizeUs] = key.split("-");
      const prices = group.map((item) => item.total_price);
      const volume = prices.length;
      const data_quality = volume < 5 ? "insufficient" : "ok";
      const filtered = filterByIqr(prices);

      const aggregate = {
        sku,
        condition,
        size_us: Number(sizeUs),
        date,
        median_price: data_quality === "ok" ? median(filtered) : null,
        low_price: data_quality === "ok" ? Math.min(...filtered) : null,
        high_price: data_quality === "ok" ? Math.max(...filtered) : null,
        volume,
        iqr: data_quality === "ok" ? iqr(filtered) : null,
        trimmed_median: data_quality === "ok" ? trimmedMedian(prices) : null,
        data_quality,
      };

      upsertAggregate.run(aggregate);
    }
  }
};
