import db from "../db.js";
import MockEbayProvider from "../providers/MockEbayProvider.js";
import { ingestSneaker, aggregateForDates } from "./ingest.js";
import { rebuildIndex } from "./indexer.js";

export const runIngestion = async () => {
  const provider = new MockEbayProvider();
  const sneakers = db.prepare("SELECT * FROM sneaker_universe").all();

  for (const sneaker of sneakers) {
    const inserted = await ingestSneaker({ sneaker, provider });
    const dates = inserted.map((row) => row.date_sold);
    if (dates.length > 0) {
      aggregateForDates({ sku: sneaker.sku, dates });
    }
  }

  rebuildIndex();
};
