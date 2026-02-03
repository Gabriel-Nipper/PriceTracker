import fs from "node:fs";
import path from "node:path";
import DataProvider from "./DataProvider.js";

export default class MockEbayProvider extends DataProvider {
  constructor({ dataPath } = {}) {
    super();
    this.dataPath =
      dataPath || path.join(process.cwd(), "data", "sample-sales.json");
  }

  async fetchSoldListings({ sku, since }) {
    const raw = JSON.parse(fs.readFileSync(this.dataPath, "utf8"));
    return raw
      .filter((listing) => listing.sku === sku)
      .filter((listing) => {
        const soldDate = new Date(listing.date_sold);
        return !since || soldDate > since;
      })
      // Authentication filtering happens here. Only authenticated or eligible sales.
      .filter((listing) => listing.authenticated_flag === true);
  }
}
