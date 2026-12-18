/**
 * charts.js — Chart.js graphs for the public home page.
 * Fetches data from /api/stats/graphs and renders two charts.
 * Auto-refreshes every 5 minutes.
 */

const REFRESH_MS = 5 * 60 * 1000; // 5 minutes

// Chart.js global defaults for clean light editorial theme
Chart.defaults.color = "#5e5e72";
Chart.defaults.borderColor = "#efe5e6";
Chart.defaults.font.family = "'Inter', system-ui, sans-serif";

const PALETTE = ["#e56b6f", "#c8434a", "#f29b9b", "#f59e0b", "#64748b"];

const TOOLTIP_STYLE = {
  backgroundColor: "#ffffff",
  titleColor: "#18181f",
  bodyColor: "#5e5e72",
  borderColor: "#efe5e6",
  borderWidth: 1,
  padding: 10,
  displayColors: true,
};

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
  const values = labels.map((k) => buckets[k]); // null = hidden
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
          ...TOOLTIP_STYLE,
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
          grid: { color: "#f6ecec" },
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
      indexAxis: "y", // horizontal bar chart
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          ...TOOLTIP_STYLE,
          callbacks: {
            label: (tooltipCtx) => ` ${tooltipCtx.raw} cases recorded`,
          },
        },
      },
      scales: {
        x: {
          title: { display: true, text: "Number of patients" },
          grid: { color: "#f6ecec" },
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
