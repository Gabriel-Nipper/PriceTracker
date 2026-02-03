export default class DataProvider {
  async fetchSoldListings() {
    throw new Error("fetchSoldListings must be implemented by provider");
  }
}
