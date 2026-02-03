import express from "express";
import cron from "node-cron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import db from "./db.js";
import { stdDev } from "./services/metrics.js";
import { runIngestion } from "./services/runIngestion.js";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

const referenceSize = Number(process.env.REFERENCE_SIZE || 9);
const referenceCondition = process.env.REFERENCE_CONDITION || "new";

const universeQuery = db.prepare(
  `SELECT * FROM sneaker_universe ORDER BY brand, model`
);

const priceSeriesQuery = db.prepare(
  `SELECT date, median_price, volume FROM daily_aggregates
   WHERE sku = ? AND condition = ? AND size_us = ? AND data_quality = 'ok'
   ORDER BY date`
);

const latestAggregateQuery = db.prepare(
  `SELECT date, median_price, volume FROM daily_aggregates
   WHERE sku = ? AND condition = ? AND size_us = ? AND data_quality = 'ok'
   ORDER BY date DESC LIMIT 30`
);

const indexQuery = db.prepare(`SELECT date, index_value FROM index_daily ORDER BY date`);

const sizeBreakdownQuery = db.prepare(
  `SELECT size_us, median_price, volume, date
   FROM daily_aggregates
   WHERE sku = ? AND condition = ? AND data_quality = 'ok'
   AND date = (
     SELECT MAX(date) FROM daily_aggregates
     WHERE sku = ? AND condition = ? AND data_quality = 'ok'
   )
   ORDER BY size_us`
);

const buildMetrics = (rows) => {
  if (rows.length === 0) {
    return null;
  }
  const latest = rows[0];
  const series = [...rows].reverse();
  const prices = series.map((row) => row.median_price);
  const returns = prices.slice(1).map((price, idx) => price / prices[idx] - 1);

  const change = (days) => {
    if (prices.length <= days) return null;
    const past = prices[prices.length - 1 - days];
    return ((latest.median_price - past) / past) * 100;
  };

  return {
    latestPrice: latest.median_price,
    volume: latest.volume,
    change1d: change(1),
    change7d: change(7),
    change30d: change(30),
    volatility: Number(stdDev(returns).toFixed(4)),
    liquidityScore: Number((latest.volume / (latest.median_price || 1)).toFixed(4)),
  };
};

app.get("/api/sneakers", (req, res) => {
  const universe = universeQuery.all();
  const response = universe.map((sneaker) => {
    const rows = latestAggregateQuery.all(
      sneaker.sku,
      referenceCondition,
      referenceSize
    );
    return {
      ...sneaker,
      metrics: buildMetrics(rows),
    };
  });
  res.json(response);
});

app.get("/api/sneakers/:ticker", (req, res) => {
  const sneaker = db
    .prepare("SELECT * FROM sneaker_universe WHERE ticker_symbol = ?")
    .get(req.params.ticker.toUpperCase());

  if (!sneaker) {
    return res.status(404).json({ error: "Sneaker not found" });
  }

  res.json(sneaker);
});

app.get("/api/sneakers/:ticker/prices", (req, res) => {
  const range = req.query.range || "30d";
  const condition = req.query.condition || referenceCondition;
  const size = Number(req.query.size || referenceSize);

  const sneaker = db
    .prepare("SELECT sku FROM sneaker_universe WHERE ticker_symbol = ?")
    .get(req.params.ticker.toUpperCase());

  if (!sneaker) {
    return res.status(404).json({ error: "Sneaker not found" });
  }

  const rows = priceSeriesQuery.all(sneaker.sku, condition, size);
  const days = Number(range.replace("d", ""));
  const filtered = days
    ? rows.slice(Math.max(rows.length - days, 0))
    : rows;

  res.json({
    ticker: req.params.ticker.toUpperCase(),
    condition,
    size,
    series: filtered,
  });
});

app.get("/api/sneakers/:ticker/overview", (req, res) => {
  const condition = req.query.condition || referenceCondition;
  const size = Number(req.query.size || referenceSize);
  const sneaker = db
    .prepare("SELECT sku, ticker_symbol, brand, model FROM sneaker_universe WHERE ticker_symbol = ?")
    .get(req.params.ticker.toUpperCase());

  if (!sneaker) {
    return res.status(404).json({ error: "Sneaker not found" });
  }

  const rows = latestAggregateQuery.all(sneaker.sku, condition, size);
  res.json({
    sneaker,
    condition,
    size,
    metrics: buildMetrics(rows),
  });
});

app.get("/api/sneakers/:ticker/sizes", (req, res) => {
  const condition = req.query.condition || referenceCondition;
  const sneaker = db
    .prepare("SELECT sku, ticker_symbol FROM sneaker_universe WHERE ticker_symbol = ?")
    .get(req.params.ticker.toUpperCase());

  if (!sneaker) {
    return res.status(404).json({ error: "Sneaker not found" });
  }

  const rows = sizeBreakdownQuery.all(sneaker.sku, condition, sneaker.sku, condition);
  res.json({ ticker: sneaker.ticker_symbol, condition, sizes: rows });
});

app.get("/api/index", (req, res) => {
  res.json({
    name: "Sneaker Index",
    base: 100,
    series: indexQuery.all(),
  });
});

app.post("/api/watchlist", (req, res) => {
  const ticker = (req.body.ticker || "").toUpperCase();
  if (!ticker) {
    return res.status(400).json({ error: "Ticker is required" });
  }

  db.prepare(
    "INSERT INTO watchlist (ticker_symbol, created_at) VALUES (?, datetime('now'))"
  ).run(ticker);
  res.json({ status: "saved", ticker });
});

app.get("/api/watchlist", (req, res) => {
  const rows = db
    .prepare("SELECT ticker_symbol, created_at FROM watchlist ORDER BY created_at DESC")
    .all();
  res.json(rows);
});

app.get("/dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "dashboard.html"));
});

app.get("/s/:ticker", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "sneaker.html"));
});

app.get("/watchlist", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "watchlist.html"));
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Sneaker Market MVP running on http://localhost:${port}`);
});

if (process.env.ENABLE_CRON === "true") {
  cron.schedule("0 2 * * *", async () => {
    console.log("Running scheduled ingestion job...");
    try {
      await runIngestion();
      console.log("Scheduled ingestion complete.");
    } catch (error) {
      console.error("Scheduled ingestion failed.", error);
    }
  });
}
