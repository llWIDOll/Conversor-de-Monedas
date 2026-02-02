// Seleccionar elementos del DOM
const form = document.getElementById("converter-form");
const amountInput = document.getElementById("amount");
const fromCurrencySelect = document.getElementById("from-currency");
const toCurrencySelect = document.getElementById("to-currency");

// Elementos de resultado
const resultDiv = document.getElementById("result");
const resultText = document.getElementById("result-text");
const exchangeRateSpan = document.getElementById("exchange-rate");
const lastUpdateSpan = document.getElementById("last-update");

// Elementos de estado
const loadingDiv = document.getElementById("loading");
const errorDiv = document.getElementById("error");

// Elementos de la gráfica
const chartContainer = document.getElementById("chart-container");
const chartCanvas = document.getElementById("chart");
const chartTabs = document.querySelectorAll(".chart-tab");

let chartInstance = null;

// Event listener del formulario
form.addEventListener("submit", (e) => {
  e.preventDefault();
  convertCurrency();
});

// Event listeners para los tabs de períodos
chartTabs.forEach((tab) => {
  tab.addEventListener("click", function () {
    // Remover clase 'active' de todos
    chartTabs.forEach((t) => t.classList.remove("active"));

    // Agregar 'active' al tab clickeado
    this.classList.add("active");

    // Obtener el período del atributo data-period
    const period = parseInt(this.dataset.period);

    // Obtener monedas actuales
    const fromCurrency = fromCurrencySelect.value;
    const toCurrency = toCurrencySelect.value;

    // Cargar datos con el nuevo período
    loadChartData(fromCurrency, toCurrency, period);
  });
});

async function convertCurrency() {
  // Obtener valores del formulario
  const amount = parseFloat(amountInput.value);
  const fromCurrency = fromCurrencySelect.value;
  const toCurrency = toCurrencySelect.value;

  // Validación básica
  if (!amount || amount <= 0) {
    showError("Por favor ingresa un monto válido");
    return;
  }

  // Mostrar indicador de carga
  showLoading();

  // Construir la URL de la API
  const url = `https://api.frankfurter.app/latest?from=${fromCurrency}&to=${toCurrency}`;

  // Hacer la petición a la API
  try {
    const response = await fetch(url);
    const data = await response.json();

    // Calcular el resultado
    const rate = data.rates[toCurrency];
    const result = amount * rate;

    // Mostrar el resultado
    showResult(amount, fromCurrency, result, toCurrency, rate, data.date);
  } catch (error) {
    showError("Error al obtener las tasas de cambio. Intenta de nuevo.");
  } finally {
    hideLoading();
  }
}

// Mostrar indicador de carga
function showLoading() {
  loadingDiv.classList.remove("hidden");
  resultDiv.classList.add("hidden");
  errorDiv.classList.add("hidden");
}

// Ocultar indicador de carga
function hideLoading() {
  loadingDiv.classList.add("hidden");
}

// Mostrar resultado
function showResult(amount, fromCurrency, result, toCurrency, rate, date) {
  errorDiv.classList.add("hidden");

  const formattedAmount = amount.toFixed(2);
  const formattedResult = result.toFixed(2);
  const formattedRate = rate.toFixed(4);

  resultText.textContent = `${formattedAmount} ${fromCurrency} = ${formattedResult} ${toCurrency}`;
  exchangeRateSpan.textContent = `1 ${fromCurrency} = ${formattedRate} ${toCurrency}`;
  lastUpdateSpan.textContent = formatDate(date);

  resultDiv.classList.remove("hidden");

  // Mostrar la gráfica y cargar datos de 7 días por defecto
  chartContainer.classList.remove("hidden");
  loadChartData(fromCurrency, toCurrency, 7);
}

// Mostrar error
function showError(message) {
  errorDiv.textContent = message;
  errorDiv.classList.remove("hidden");
  resultDiv.classList.add("hidden");
}

// Formatear fecha
function formatDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();

  // Calcular diferencia en minutos
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 60) {
    return `hace ${diffMins} minuto${diffMins !== 1 ? "s" : ""}`;
  } else if (diffMins < 1440) {
    // menos de 24 horas
    const hours = Math.floor(diffMins / 60);
    return `hace ${hours} hora${hours !== 1 ? "s" : ""}`;
  } else {
    const days = Math.floor(diffMins / 1440);
    return `hace ${days} día${days !== 1 ? "s" : ""}`;
  }
}

// Cargar datos históricos para la gráfica
async function loadChartData(fromCurrency, toCurrency, days) {
  try {
    // Calcular fecha de inicio
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Formatear fechas como YYYY-MM-DD
    const startDateStr = startDate.toISOString().split("T")[0];
    const endDateStr = endDate.toISOString().split("T")[0];

    // URL de la API para rango de fechas
    const url = `https://api.frankfurter.app/${startDateStr}..${endDateStr}?from=${fromCurrency}&to=${toCurrency}`;

    const response = await fetch(url);
    const data = await response.json();

    // Preparar datos para la gráfica
    const dates = Object.keys(data.rates);
    const rates = dates.map((date) => data.rates[date][toCurrency]);

    // Dibujar la gráfica
    drawChart(dates, rates, fromCurrency, toCurrency);
  } catch (error) {
    console.error("Error al cargar datos de la gráfica:", error);
  }
}

// Dibujar la gráfica con Chart.js
function drawChart(dates, rates, fromCurrency, toCurrency) {
  // Destruir gráfica anterior si existe
  if (chartInstance) {
    chartInstance.destroy();
  }

  // Crear nueva gráfica
  chartInstance = new Chart(chartCanvas, {
    type: "line",
    data: {
      labels: dates,
      datasets: [
        {
          label: `${fromCurrency} a ${toCurrency}`,
          data: rates,
          borderColor: "#667eea",
          backgroundColor: "rgba(102, 126, 234, 0.1)",
          borderWidth: 2,
          fill: true,
          tension: 0.4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: true,
          position: "top",
        },
      },
      scales: {
        y: {
          beginAtZero: false,
          ticks: {
            callback: function (value) {
              return value.toFixed(4);
            },
          },
        },
      },
    },
  });
}
