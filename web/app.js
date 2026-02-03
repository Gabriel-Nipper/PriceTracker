const productRows = document.getElementById("product-rows");
const indexPrice = document.getElementById("index-price");
const indexChange = document.getElementById("index-change");
const productCount = document.getElementById("product-count");
const coverage = document.getElementById("coverage");
const companyName = document.getElementById("company-name");
const searchInput = document.getElementById("search");
const sortSelect = document.getElementById("sort");
const refreshButton = document.getElementById("refresh-data");
const toggleMetrics = document.getElementById("toggle-metrics");

let catalog = [];
let showMetrics = true;

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);

const computeChange = (history) => {
  if (!history || history.length < 2) return 0;
  const first = history[0];
  const latest = history[history.length - 1];
  return ((latest - first) / first) * 100;
};

const renderSparkline = (history) => {
  const max = Math.max(...history);
  const min = Math.min(...history);
  return history
    .map((value) => {
      const height = ((value - min) / (max - min || 1)) * 100;
      return `<span style="height: ${Math.max(height, 12)}%"></span>`;
    })
    .join("");
};

const renderTable = () => {
  const query = searchInput.value.toLowerCase();
  const sortBy = sortSelect.value;

  const filtered = catalog
    .filter((item) => item.name.toLowerCase().includes(query))
    .sort((a, b) => {
      if (sortBy === "price") {
        return b.latestPrice - a.latestPrice;
      }
      if (sortBy === "change") {
        return computeChange(b.history) - computeChange(a.history);
      }
      return a.name.localeCompare(b.name);
    });

  productRows.innerHTML = filtered
    .map((item) => {
      const change = computeChange(item.history);
      const changeClass = change >= 0 ? "positive" : "negative";
      const sign = change >= 0 ? "+" : "";

      return `
        <div class="table-row">
          <div>
            <strong>${item.name}</strong>
            <p class="muted">${item.ticker}</p>
          </div>
          <div>${formatCurrency(item.latestPrice)}</div>
          <div>
            <span class="badge ${changeClass}">${sign}${change.toFixed(1)}%</span>
          </div>
          <div class="sparkline">${renderSparkline(item.history)}</div>
        </div>
      `;
    })
    .join("");
};

const renderSummary = (data) => {
  companyName.textContent = data.company;
  productCount.textContent = data.products.length;
  coverage.textContent = `${data.products.length} verified SKUs`;

  const latestPrices = data.products.map((product) => product.latestPrice);
  const index = latestPrices.reduce((sum, value) => sum + value, 0) / latestPrices.length;
  const indexHistory = data.products.flatMap((product) => product.history);
  const indexMomentum = computeChange(indexHistory);

  indexPrice.textContent = formatCurrency(index);
  indexChange.textContent = `${indexMomentum >= 0 ? "+" : ""}${indexMomentum.toFixed(
    1
  )}% weekly momentum`;
  indexChange.className = `metric-sub ${indexMomentum >= 0 ? "positive" : "negative"}`;
};

const hydrate = async () => {
  const response = await fetch("../data/sample-data.json");
  const data = await response.json();
  catalog = data.products;
  renderSummary(data);
  renderTable();
};

const toggleMetricVisibility = () => {
  showMetrics = !showMetrics;
  document.querySelectorAll(".metric-sub").forEach((el) => {
    el.classList.toggle("hidden", !showMetrics);
  });
};

searchInput.addEventListener("input", renderTable);
sortSelect.addEventListener("change", renderTable);
refreshButton.addEventListener("click", hydrate);
toggleMetrics.addEventListener("click", toggleMetricVisibility);

hydrate();
