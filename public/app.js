const formatCurrency = (value) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);

const formatPercent = (value) =>
  value === null || value === undefined ? "—" : `${value.toFixed(2)}%`;

const getBadgeClass = (value) => (value >= 0 ? "positive" : "negative");

const fetchJson = async (url) => {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error(error);
    return null;
  }
};

const renderDashboard = async () => {
  const [indexData, sneakers] = await Promise.all([
    fetchJson("/api/index"),
    fetchJson("/api/sneakers"),
  ]);

  if (!indexData || !sneakers) {
    document.getElementById("topMovers").innerHTML =
      "<p class=\"muted\">API unavailable. Run the backend to load data.</p>";
    return;
  }

  const indexSeries = indexData.series || [];
  const indexLabels = indexSeries.map((row) => row.date);
  const indexValues = indexSeries.map((row) => row.index_value);

  const ctx = document.getElementById("indexChart");
  new Chart(ctx, {
    type: "line",
    data: {
      labels: indexLabels,
      datasets: [
        {
          label: "Sneaker Index",
          data: indexValues,
          borderColor: "#1d4ed8",
          backgroundColor: "rgba(29, 78, 216, 0.15)",
          tension: 0.3,
          fill: true,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
      },
    },
  });

  const movers = [...sneakers]
    .filter((sneaker) => sneaker.metrics)
    .sort((a, b) => (b.metrics.change7d || 0) - (a.metrics.change7d || 0))
    .slice(0, 5);

  const liquidity = [...sneakers]
    .filter((sneaker) => sneaker.metrics)
    .sort((a, b) => (b.metrics.volume || 0) - (a.metrics.volume || 0))
    .slice(0, 5);

  const moversList = document.getElementById("topMovers");
  moversList.innerHTML = movers
    .map(
      (item) => `
      <div class="table-row">
        <div>
          <strong>${item.ticker_symbol}</strong>
          <div class="muted">${item.model}</div>
        </div>
        <div>${formatCurrency(item.metrics.latestPrice)}</div>
        <div class="badge ${getBadgeClass(item.metrics.change7d)}">${formatPercent(
        item.metrics.change7d
      )}</div>
        <div>${item.metrics.volume}</div>
      </div>
    `
    )
    .join("");

  const liquidityList = document.getElementById("liquidList");
  liquidityList.innerHTML = liquidity
    .map(
      (item) => `
      <div class="table-row">
        <div>
          <strong>${item.ticker_symbol}</strong>
          <div class="muted">${item.model}</div>
        </div>
        <div>${formatCurrency(item.metrics.latestPrice)}</div>
        <div>${item.metrics.volume}</div>
        <div>${item.metrics.liquidityScore}</div>
      </div>
    `
    )
    .join("");
};

const resolveTicker = () => {
  const segments = window.location.pathname.split("/").filter(Boolean);
  return (document.body.dataset.ticker || segments[1] || "").toUpperCase();
};

const renderSneaker = async () => {
  const ticker = resolveTicker();
  const sneaker = await fetchJson(`/api/sneakers/${ticker}`);
  if (!sneaker) {
    return;
  }

  const rangeSelect = document.getElementById("range");
  const conditionSelect = document.getElementById("condition");
  const sizeInput = document.getElementById("size");

  let priceChartInstance;
  let volumeChartInstance;

  const renderStats = (metrics) => {
    if (!metrics) {
      return "<p class=\\"muted\\">Insufficient liquidity for this view.</p>";
    }
    return `
      <div class="table-row">
        <div>Latest Price</div>
        <div>${formatCurrency(metrics.latestPrice)}</div>
      </div>
      <div class="table-row">
        <div>1D Change</div>
        <div class="badge ${getBadgeClass(metrics.change1d || 0)}">${formatPercent(
          metrics.change1d
        )}</div>
      </div>
      <div class="table-row">
        <div>7D Change</div>
        <div class="badge ${getBadgeClass(metrics.change7d || 0)}">${formatPercent(
          metrics.change7d
        )}</div>
      </div>
      <div class="table-row">
        <div>30D Change</div>
        <div class="badge ${getBadgeClass(metrics.change30d || 0)}">${formatPercent(
          metrics.change30d
        )}</div>
      </div>
      <div class="table-row">
        <div>Volume</div>
        <div>${metrics.volume}</div>
      </div>
      <div class="table-row">
        <div>Volatility</div>
        <div>${metrics.volatility}</div>
      </div>
      <div class="table-row">
        <div>Liquidity score</div>
        <div>${metrics.liquidityScore}</div>
      </div>
    `;
  };

  const loadSeries = async () => {
    const range = rangeSelect.value;
    const condition = conditionSelect.value;
    const size = sizeInput.value;
    const [seriesData, overviewData, sizeData] = await Promise.all([
      fetchJson(
        `/api/sneakers/${ticker}/prices?range=${range}&condition=${condition}&size=${size}`
      ),
      fetchJson(`/api/sneakers/${ticker}/overview?condition=${condition}&size=${size}`),
      fetchJson(`/api/sneakers/${ticker}/sizes?condition=${condition}`),
    ]);

    if (!seriesData || !overviewData || !sizeData) {
      document.getElementById("statsTable").innerHTML =
        "<p class=\"muted\">API unavailable. Run the backend to load data.</p>";
      return;
    }

    document.getElementById("sneakerTitle").textContent =
      `${sneaker.brand} ${sneaker.model}`;
    document.getElementById("sneakerTicker").textContent = sneaker.ticker_symbol;

    const labels = seriesData.series.map((row) => row.date);
    const values = seriesData.series.map((row) => row.median_price);
    const volumes = seriesData.series.map((row) => row.volume);

    const statsTable = document.getElementById("statsTable");
    statsTable.innerHTML = renderStats(overviewData.metrics);

    const sizeTable = document.getElementById("sizeTable");
    sizeTable.innerHTML = sizeData.sizes.length
      ? sizeData.sizes
          .map(
            (row) => `
        <div class="table-row">
          <div>US ${row.size_us}</div>
          <div>${formatCurrency(row.median_price)}</div>
          <div>${row.volume} sales</div>
        </div>
      `
          )
          .join("")
      : `<p class="muted">No size data available.</p>`;

    const priceCtx = document.getElementById("priceChart");
    const volumeCtx = document.getElementById("volumeChart");

    if (priceChartInstance) priceChartInstance.destroy();
    if (volumeChartInstance) volumeChartInstance.destroy();

    priceChartInstance = new Chart(priceCtx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Median Price",
            data: values,
            borderColor: "#1d4ed8",
            backgroundColor: "rgba(29, 78, 216, 0.15)",
            tension: 0.3,
            fill: true,
          },
        ],
      },
      options: { plugins: { legend: { display: false } } },
    });

    volumeChartInstance = new Chart(volumeCtx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Volume",
            data: volumes,
            backgroundColor: "rgba(16, 24, 40, 0.2)",
          },
        ],
      },
      options: { plugins: { legend: { display: false } } },
    });
  };

  rangeSelect.addEventListener("change", loadSeries);
  conditionSelect.addEventListener("change", loadSeries);
  sizeInput.addEventListener("change", loadSeries);

  loadSeries();
};

const renderWatchlist = async () => {
  const list = await fetchJson("/api/watchlist");
  if (!list) {
    document.getElementById("watchlistItems").innerHTML =
      "<p class=\"muted\">API unavailable. Run the backend to load data.</p>";
    return;
  }
  const container = document.getElementById("watchlistItems");
  container.innerHTML = list
    .map(
      (row) => `
      <div class="table-row">
        <div><strong>${row.ticker_symbol}</strong></div>
        <div class="muted">Added ${new Date(row.created_at).toLocaleDateString()}</div>
      </div>
    `
    )
    .join("");

  const form = document.getElementById("watchlistForm");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = document.getElementById("tickerInput");
    if (!input.value) return;

    await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker: input.value }),
    });

    input.value = "";
    renderWatchlist();
  });
};

const page = document.body.dataset.page;
if (page === "dashboard") {
  renderDashboard();
}
if (page === "sneaker") {
  renderSneaker();
}
if (page === "watchlist") {
  renderWatchlist();
}
