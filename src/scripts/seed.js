import db from "../db.js";

const universe = [
  {
    sku: "DZ5485-612",
    brand: "Nike",
    model: "Air Jordan 1 Retro High OG",
    colorway: "Chicago Lost & Found",
    release_date: "2022-11-19",
    retail_price: 180,
    image_url: "https://example.com/jordan1.jpg",
    ticker_symbol: "AJ1LF",
  },
  {
    sku: "DD1391-100",
    brand: "Nike",
    model: "Dunk Low",
    colorway: "Panda",
    release_date: "2021-03-10",
    retail_price: 110,
    image_url: "https://example.com/dunkpanda.jpg",
    ticker_symbol: "DUNKP",
  },
  {
    sku: "HQ6319-100",
    brand: "Nike",
    model: "Air Force 1 '07",
    colorway: "Triple White",
    release_date: "2020-01-01",
    retail_price: 110,
    image_url: "https://example.com/af1white.jpg",
    ticker_symbol: "AF1TW",
  },
  {
    sku: "555088-063",
    brand: "Nike",
    model: "Air Jordan 1 Retro High OG",
    colorway: "Shadow",
    release_date: "2018-04-14",
    retail_price: 160,
    image_url: "https://example.com/jordan1shadow.jpg",
    ticker_symbol: "AJ1SH",
  },
  {
    sku: "BQ6472-061",
    brand: "Nike",
    model: "Air Jordan 1 Retro High OG",
    colorway: "Bred Toe",
    release_date: "2018-02-24",
    retail_price: 160,
    image_url: "https://example.com/jordan1bred.jpg",
    ticker_symbol: "AJ1BT",
  },
  {
    sku: "FX4349",
    brand: "Adidas",
    model: "Yeezy Boost 350 V2",
    colorway: "Zebra",
    release_date: "2017-02-25",
    retail_price: 220,
    image_url: "https://example.com/yeezyzebra.jpg",
    ticker_symbol: "YZ350Z",
  },
  {
    sku: "FY5158",
    brand: "Adidas",
    model: "Yeezy Boost 350 V2",
    colorway: "Black Red",
    release_date: "2020-12-05",
    retail_price: 220,
    image_url: "https://example.com/yeezybred.jpg",
    ticker_symbol: "YZ350B",
  },
  {
    sku: "FZ5896",
    brand: "Adidas",
    model: "Yeezy Boost 700",
    colorway: "Wave Runner",
    release_date: "2017-11-01",
    retail_price: 300,
    image_url: "https://example.com/yeezy700.jpg",
    ticker_symbol: "YZ700W",
  },
  {
    sku: "BV0073-301",
    brand: "Nike",
    model: "SB Dunk Low",
    colorway: "Ben & Jerry's",
    release_date: "2020-05-26",
    retail_price: 100,
    image_url: "https://example.com/sbdunkbj.jpg",
    ticker_symbol: "SBDUNK",
  },
  {
    sku: "AQ4211-001",
    brand: "Nike",
    model: "Air Jordan 4 Retro",
    colorway: "Bred",
    release_date: "2019-05-04",
    retail_price: 200,
    image_url: "https://example.com/jordan4bred.jpg",
    ticker_symbol: "AJ4BR",
  }
];

const insert = db.prepare(
  `INSERT OR IGNORE INTO sneaker_universe
   (sku, brand, model, colorway, release_date, retail_price, image_url, ticker_symbol)
   VALUES (@sku, @brand, @model, @colorway, @release_date, @retail_price, @image_url, @ticker_symbol)`
);

const tx = db.transaction(() => {
  for (const sneaker of universe) {
    insert.run(sneaker);
  }
});

tx();

console.log(`Seeded ${universe.length} sneakers.`);
