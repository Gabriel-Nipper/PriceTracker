import db from "../db.js";

const referenceSize = Number(process.env.REFERENCE_SIZE || 9);
const referenceCondition = process.env.REFERENCE_CONDITION || "new";

const dateRows = db.prepare(
  `SELECT DISTINCT date FROM daily_aggregates WHERE condition = ? AND size_us = ? AND data_quality = 'ok' ORDER BY date`
);

const aggregatesForDate = db.prepare(
  `SELECT sku, median_price, volume FROM daily_aggregates
   WHERE date = ? AND condition = ? AND size_us = ? AND data_quality = 'ok'`
);

const upsertIndex = db.prepare(
  `INSERT INTO index_daily (date, index_value)
   VALUES (?, ?)
   ON CONFLICT(date) DO UPDATE SET index_value = excluded.index_value`
);

export const rebuildIndex = () => {
  const dates = dateRows.all(referenceCondition, referenceSize).map((row) => row.date);
  if (dates.length === 0) {
    return;
  }

  let baseValue = null;

  for (const date of dates) {
    const rows = aggregatesForDate.all(date, referenceCondition, referenceSize);
    if (rows.length === 0) {
      continue;
    }

    const totalVolume = rows.reduce((sum, row) => sum + row.volume, 0);
    const weighted = rows.reduce(
      (sum, row) => sum + row.median_price * (row.volume / totalVolume),
      0
    );

    if (baseValue === null) {
      baseValue = weighted || 1;
    }

    const indexValue = (weighted / baseValue) * 100;
    upsertIndex.run(date, Number(indexValue.toFixed(2)));
  }
};
