/**
 * charts.js — Chart.js graphs for the public home page.
 * Fetches data from /api/stats/graphs and renders two charts.
 * Auto-refreshes every 5 minutes.
 */

const REFRESH_MS = 5 * 60 * 1000;   // 5 minutes

// Chart.js global defaults for dark theme (#000 ground · teal accent · risk orange)
Chart.defaults.color = "#8b97a0";
Chart.defaults.borderColor = "#1c2227";
Chart.defaults.font.family = "'Inter', system-ui, sans-serif";

const PALETTE = ["#2dd4bf", "#ff6a2b", "#60a5fa", "#a78bfa", "#facc15"];

let cancerChart = null;
let diseasesChart = null;

async function fetchAndRender() {
  let data;
  try {
    const res = await fetch("/api/stats/graphs");
    if (!res.ok) return;
    data = await res.json();
  } catch (e) {
    console.error("Failed to fetch graph data:", e);
    return;
  }

  renderCancerChart(data.cancer_by_smoking_years);
  renderTopDiseasesChart(data.top_diseases);
}

function renderCancerChart(buckets) {
  const labels = Object.keys(buckets || {});
  const values = labels.map((k) => buckets[k]);        // null = hidden
  const displayValues = values.map((v) => (v === null ? 0 : v));
  const colors = labels.map((_, i) => PALETTE[i % PALETTE.length]);

  const ctx = document.getElementById("cancerAgeChart");
  if (!ctx) return;

  if (cancerChart) cancerChart.destroy();

  cancerChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels.map((l) => `${l} yrs smoked`),
      datasets: [{
        label: "Avg age at cancer diagnosis",
        data: displayValues,
        backgroundColor: colors,
        borderRadius: 6,
        borderSkipped: false,
      }],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (tooltipCtx) => {
              const raw = values[tooltipCtx.dataIndex];
              if (raw === null) return "Hidden (< 5 cases)";
              return `Avg age: ${raw} years`;
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: false,
          min: 30,
          title: { display: true, text: "Average age at diagnosis (years)" },
          grid: { color: "rgba(28, 34, 39, 0.85)" },
        },
        x: {
          title: { display: true, text: "Years smoked before diagnosis" },
          grid: { display: false },
        },
      },
    },
  });
}

function renderTopDiseasesChart(topDiseases) {
  const labels = Object.keys(topDiseases || {});
  const values = Object.values(topDiseases || {});
  const colors = labels.map((_, i) => PALETTE[i % PALETTE.length]);

  const ctx = document.getElementById("topDiseasesChart");
  if (!ctx) return;

  if (diseasesChart) diseasesChart.destroy();

  diseasesChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "Number of cases",
        data: values,
        backgroundColor: colors,
        borderRadius: 6,
        borderSkipped: false,
      }],
    },
    options: {
      indexAxis: "y",    // horizontal bar chart
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (tooltipCtx) => ` ${tooltipCtx.raw} cases recorded`,
          },
        },
      },
      scales: {
        x: {
          title: { display: true, text: "Number of patients" },
          grid: { color: "rgba(28, 34, 39, 0.85)" },
        },
        y: { grid: { display: false } },
      },
    },
  });
}

// Initial load
fetchAndRender();

// Auto-refresh every 5 minutes
setInterval(fetchAndRender, REFRESH_MS);