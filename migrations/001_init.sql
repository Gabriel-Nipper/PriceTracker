CREATE TABLE IF NOT EXISTS sneaker_universe (
  sku TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  colorway TEXT NOT NULL,
  release_date TEXT,
  retail_price REAL,
  image_url TEXT,
  ticker_symbol TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS raw_sales (
  ebay_item_id TEXT PRIMARY KEY,
  sku TEXT NOT NULL,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  condition TEXT NOT NULL,
  size_us REAL NOT NULL,
  sale_price REAL NOT NULL,
  shipping REAL NOT NULL,
  total_price REAL NOT NULL,
  date_sold TEXT NOT NULL,
  authenticated_flag INTEGER NOT NULL,
  listing_url TEXT NOT NULL,
  confidence_score REAL NOT NULL,
  FOREIGN KEY (sku) REFERENCES sneaker_universe (sku)
);

CREATE TABLE IF NOT EXISTS daily_aggregates (
  sku TEXT NOT NULL,
  condition TEXT NOT NULL,
  size_us REAL NOT NULL,
  date TEXT NOT NULL,
  median_price REAL,
  low_price REAL,
  high_price REAL,
  volume INTEGER NOT NULL,
  iqr REAL,
  trimmed_median REAL,
  data_quality TEXT NOT NULL,
  PRIMARY KEY (sku, condition, size_us, date),
  FOREIGN KEY (sku) REFERENCES sneaker_universe (sku)
);

CREATE TABLE IF NOT EXISTS index_daily (
  date TEXT PRIMARY KEY,
  index_value REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS watchlist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticker_symbol TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_raw_sales_sku_date ON raw_sales (sku, date_sold);
CREATE INDEX IF NOT EXISTS idx_daily_aggregates_sku_date ON daily_aggregates (sku, date);
