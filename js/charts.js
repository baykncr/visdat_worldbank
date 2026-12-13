/**
 * Modul visualisasi Chart.js untuk Dashboard Indikator Pembangunan Dunia.
 * Mengelola 4 chart: Bar (PDB), Line (Harapan Hidup), Pie (Populasi), Line (Emisi CO2).
 * Seluruh pembaruan memakai chart.update() tanpa membuat ulang instance.
 */

(function (global) {
  'use strict';

  // Palet 10 warna Warm Editorial — konsisten untuk negara yang sama di semua chart
  const COUNTRY_COLORS = {
    IDN: '#C65D3B', // Terracotta
    SGP: '#1E5646', // Forest Green
    MYS: '#2A7B88', // Deep Teal
    THA: '#C9932C', // Ochre Gold
    VNM: '#7C4D8B', // Plum
    PHL: '#3B6EA5', // Steel Blue
    BRN: '#5E8C3A', // Olive Green
    KHM: '#B84A62', // Rose Crimson
    LAO: '#8C6239', // Warm Umber
    MMR: '#5C6F7E', // Cool Slate
  };

  let datasetRef = null;
  const instances = {
    gdp: null,
    lifeExpectancy: null,
    population: null,
    co2: null,
  };

  function formatNumber(value, maxDecimals = 0) {
    if (value === null || value === undefined || Number.isNaN(value)) {
      return 'N/A';
    }
    return Number(value).toLocaleString('id-ID', {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxDecimals,
    });
  }

  function formatCompact(value) {
    if (value === null || value === undefined || Number.isNaN(value)) {
      return 'N/A';
    }
    const abs = Math.abs(value);
    if (abs >= 1e9) return `${formatNumber(value / 1e9, 2)} M`;
    if (abs >= 1e6) return `${formatNumber(value / 1e6, 1)} jt`;
    if (abs >= 1e3) return `${formatNumber(value / 1e3, 1)} rb`;
    return formatNumber(value, 1);
  }

  function getThemeColors() {
    const styles = getComputedStyle(document.documentElement);
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      textPrimary: styles.getPropertyValue('--text-primary').trim() || (isDark ? '#f1ede4' : '#1f2421'),
      textSecondary: styles.getPropertyValue('--text-secondary').trim() || (isDark ? '#bcc4be' : '#545d58'),
      gridColor: isDark ? 'rgba(241, 237, 228, 0.09)' : 'rgba(31, 36, 33, 0.08)',
      borderSurface: styles.getPropertyValue('--bg-surface').trim() || (isDark ? '#1b221f' : '#fffdf9'),
      tooltipBg: isDark ? 'rgba(19, 24, 22, 0.96)' : 'rgba(31, 36, 33, 0.94)',
      tooltipText: '#f8f5ee',
    };
  }

  function getCountryName(code) {
    const found = datasetRef?.countries?.find((c) => c.code === code);
    return found ? found.name : code;
  }

  function getColor(code) {
    return COUNTRY_COLORS[code] || '#5C6F7E';
  }

  function buildGdpBarData(year) {
    const yearKey = String(year);
    const indicatorData = datasetRef.data['NY.GDP.PCAP.CD'] || {};

    const items = datasetRef.countries.map((country) => ({
      code: country.code,
      name: country.name,
      value: indicatorData[country.code]?.[yearKey] ?? null,
    }));

    // Urutkan menurun agar perbandingan antarnegara langsung terbaca
    items.sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity));

    return {
      labels: items.map((item) => item.name),
      codes: items.map((item) => item.code),
      values: items.map((item) => item.value),
      colors: items.map((item) => getColor(item.code)),
    };
  }

  function buildLineDatasets(indicatorCode, selectedCountries) {
    const indicatorData = datasetRef.data[indicatorCode] || {};
    const years = datasetRef.years;

    return datasetRef.countries.map((country) => {
      const color = getColor(country.code);
      const isSelected = selectedCountries.includes(country.code);
      const series = years.map((y) => indicatorData[country.code]?.[String(y)] ?? null);

      return {
        label: country.name,
        countryCode: country.code,
        data: series,
        borderColor: color,
        backgroundColor: color,
        borderWidth: 2.2,
        pointRadius: 2.5,
        pointHoverRadius: 5.5,
        pointBorderWidth: 0,
        tension: 0.25,
        fill: false,
        spanGaps: false,
        hidden: !isSelected,
      };
    });
  }

  function buildPopulationPieData(year) {
    const yearKey = String(year);
    const indicatorData = datasetRef.data['SP.POP.TOTL'] || {};

    const items = datasetRef.countries
      .map((country) => ({
        code: country.code,
        name: country.name,
        value: indicatorData[country.code]?.[yearKey] ?? null,
      }))
      .sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity));

    return {
      labels: items.map((item) => item.name),
      values: items.map((item) => item.value),
      colors: items.map((item) => getColor(item.code)),
    };
  }

  function initCharts(dataset, initialState) {
    if (typeof global.Chart === 'undefined') {
      throw new Error('Chart.js gagal dimuat dari CDN.');
    }

    datasetRef = dataset;
    const theme = getThemeColors();
    const year = initialState.year;
    const selectedCountries = initialState.selectedCountries;

    // 1. Bar Chart — PDB per Kapita
    const gdpData = buildGdpBarData(year);
    const gdpCtx = document.getElementById('chart-gdp').getContext('2d');
    instances.gdp = new global.Chart(gdpCtx, {
      type: 'bar',
      data: {
        labels: gdpData.labels,
        datasets: [
          {
            label: `PDB per Kapita (${year})`,
            data: gdpData.values,
            backgroundColor: gdpData.colors,
            borderRadius: 6,
            borderSkipped: false,
            maxBarThickness: 38,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 500 },
        plugins: {
          title: {
            display: true,
            text: `PDB per Kapita Antarnegara ASEAN (${year})`,
            align: 'start',
            color: theme.textPrimary,
            font: { size: 13, weight: '600' },
            padding: { bottom: 12 },
          },
          legend: { display: false },
          tooltip: {
            backgroundColor: theme.tooltipBg,
            titleColor: theme.tooltipText,
            bodyColor: theme.tooltipText,
            padding: 10,
            callbacks: {
              label(ctx) {
                const val = ctx.parsed.y;
                if (val === null || val === undefined) return 'Data tidak tersedia (N/A)';
                return `US$ ${formatNumber(val, 2)} / kapita`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: theme.textSecondary,
              font: { size: 11 },
              maxRotation: 35,
              minRotation: 0,
            },
            title: {
              display: true,
              text: 'Negara ASEAN',
              color: theme.textSecondary,
              font: { size: 11, weight: '600' },
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: theme.gridColor },
            ticks: {
              color: theme.textSecondary,
              font: { size: 11 },
              callback(value) {
                return `$${formatCompact(value)}`;
              },
            },
            title: {
              display: true,
              text: 'PDB per Kapita (US$)',
              color: theme.textSecondary,
              font: { size: 11, weight: '600' },
            },
          },
        },
      },
    });

    // 2. Line Chart — Tren Harapan Hidup
    const leCtx = document.getElementById('chart-life-expectancy').getContext('2d');
    instances.lifeExpectancy = new global.Chart(leCtx, {
      type: 'line',
      data: {
        labels: datasetRef.years,
        datasets: buildLineDatasets('SP.DYN.LE00.IN', selectedCountries),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        animation: { duration: 450 },
        plugins: {
          title: {
            display: true,
            text: `Tren Harapan Hidup saat Lahir (${datasetRef.years[0]}–${datasetRef.years[datasetRef.years.length - 1]})`,
            align: 'start',
            color: theme.textPrimary,
            font: { size: 13, weight: '600' },
            padding: { bottom: 10 },
          },
          legend: {
            position: 'bottom',
            labels: {
              color: theme.textSecondary,
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              pointStyle: 'circle',
              padding: 10,
              font: { size: 11 },
            },
          },
          tooltip: {
            backgroundColor: theme.tooltipBg,
            titleColor: theme.tooltipText,
            bodyColor: theme.tooltipText,
            padding: 10,
            callbacks: {
              label(ctx) {
                const val = ctx.parsed.y;
                if (val === null || val === undefined) return `${ctx.dataset.label}: N/A`;
                return `${ctx.dataset.label}: ${formatNumber(val, 2)} tahun`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: theme.textSecondary,
              font: { size: 11 },
              maxTicksLimit: 10,
            },
            title: {
              display: true,
              text: 'Tahun',
              color: theme.textSecondary,
              font: { size: 11, weight: '600' },
            },
          },
          y: {
            grid: { color: theme.gridColor },
            ticks: {
              color: theme.textSecondary,
              font: { size: 11 },
              callback(value) {
                return `${formatNumber(value, 0)} th`;
              },
            },
            title: {
              display: true,
              text: 'Harapan Hidup (Tahun)',
              color: theme.textSecondary,
              font: { size: 11, weight: '600' },
            },
          },
        },
      },
    });

    // 3. Pie Chart — Proporsi Populasi
    const popData = buildPopulationPieData(year);
    const popCtx = document.getElementById('chart-population').getContext('2d');
    instances.population = new global.Chart(popCtx, {
      type: 'pie',
      data: {
        labels: popData.labels,
        datasets: [
          {
            label: `Populasi (${year})`,
            data: popData.values,
            backgroundColor: popData.colors,
            borderColor: theme.borderSurface,
            borderWidth: 2,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 500 },
        plugins: {
          title: {
            display: true,
            text: `Proporsi Populasi Negara ASEAN (${year})`,
            align: 'start',
            color: theme.textPrimary,
            font: { size: 13, weight: '600' },
            padding: { bottom: 10 },
          },
          legend: {
            position: 'right',
            labels: {
              color: theme.textSecondary,
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              pointStyle: 'circle',
              padding: 10,
              font: { size: 11 },
            },
          },
          tooltip: {
            backgroundColor: theme.tooltipBg,
            titleColor: theme.tooltipText,
            bodyColor: theme.tooltipText,
            padding: 10,
            callbacks: {
              label(ctx) {
                const val = ctx.parsed;
                if (val === null || val === undefined) return `${ctx.label}: N/A`;
                const total = ctx.dataset.data.reduce((sum, n) => sum + (typeof n === 'number' ? n : 0), 0);
                const pct = total > 0 ? (val / total) * 100 : 0;
                return `${ctx.label}: ${formatNumber(val, 0)} jiwa (${formatNumber(pct, 1)}%)`;
              },
            },
          },
        },
      },
    });

    // 4. Line Chart — Emisi CO2 per Kapita
    const co2Ctx = document.getElementById('chart-co2').getContext('2d');
    instances.co2 = new global.Chart(co2Ctx, {
      type: 'line',
      data: {
        labels: datasetRef.years,
        datasets: buildLineDatasets('EN.GHG.CO2.PC.CE.AR5', selectedCountries),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        animation: { duration: 450 },
        plugins: {
          title: {
            display: true,
            text: `Tren Emisi CO2 per Kapita (${datasetRef.years[0]}–${datasetRef.years[datasetRef.years.length - 1]})`,
            align: 'start',
            color: theme.textPrimary,
            font: { size: 13, weight: '600' },
            padding: { bottom: 10 },
          },
          legend: {
            position: 'bottom',
            labels: {
              color: theme.textSecondary,
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              pointStyle: 'circle',
              padding: 10,
              font: { size: 11 },
            },
          },
          tooltip: {
            backgroundColor: theme.tooltipBg,
            titleColor: theme.tooltipText,
            bodyColor: theme.tooltipText,
            padding: 10,
            callbacks: {
              label(ctx) {
                const val = ctx.parsed.y;
                if (val === null || val === undefined) return `${ctx.dataset.label}: N/A`;
                return `${ctx.dataset.label}: ${formatNumber(val, 2)} ton CO2e`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: theme.textSecondary,
              font: { size: 11 },
              maxTicksLimit: 10,
            },
            title: {
              display: true,
              text: 'Tahun',
              color: theme.textSecondary,
              font: { size: 11, weight: '600' },
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: theme.gridColor },
            ticks: {
              color: theme.textSecondary,
              font: { size: 11 },
              callback(value) {
                return `${formatNumber(value, 0)} t`;
              },
            },
            title: {
              display: true,
              text: 'Emisi CO2 (ton CO2e / kapita)',
              color: theme.textSecondary,
              font: { size: 11, weight: '600' },
            },
          },
        },
      },
    });

    adjustPieLegendPosition();
    window.addEventListener('resize', adjustPieLegendPosition);
  }

  function adjustPieLegendPosition() {
    if (!instances.population) return;
    const desired = window.innerWidth < 640 ? 'bottom' : 'right';
    if (instances.population.options.plugins.legend.position !== desired) {
      instances.population.options.plugins.legend.position = desired;
      instances.population.update('none');
    }
  }

  /**
   * Memperbarui seluruh chart menggunakan chart.update() tanpa recreate instance.
   * @param {{ year: number, selectedCountries: string[] }} filterState
   */
  function updateCharts(filterState) {
    if (!datasetRef) return;
    const { year, selectedCountries } = filterState;

    // Update Bar Chart (PDB per kapita)
    if (instances.gdp) {
      const gdpData = buildGdpBarData(year);
      instances.gdp.data.labels = gdpData.labels;
      instances.gdp.data.datasets[0].label = `PDB per Kapita (${year})`;
      instances.gdp.data.datasets[0].data = gdpData.values;
      instances.gdp.data.datasets[0].backgroundColor = gdpData.colors;
      instances.gdp.options.plugins.title.text = `PDB per Kapita Antarnegara ASEAN (${year})`;
      instances.gdp.update();
    }

    // Update Pie Chart (Populasi)
    if (instances.population) {
      const popData = buildPopulationPieData(year);
      instances.population.data.labels = popData.labels;
      instances.population.data.datasets[0].label = `Populasi (${year})`;
      instances.population.data.datasets[0].data = popData.values;
      instances.population.data.datasets[0].backgroundColor = popData.colors;
      instances.population.options.plugins.title.text = `Proporsi Populasi Negara ASEAN (${year})`;
      instances.population.update();
    }

    // Update Line Charts visibility (menggunakan setDatasetVisibility agar sinkron dengan toggle legend)
    [instances.lifeExpectancy, instances.co2].forEach((chart) => {
      if (!chart) return;
      chart.data.datasets.forEach((ds, idx) => {
        const shouldShow = selectedCountries.includes(ds.countryCode);
        chart.setDatasetVisibility(idx, shouldShow);
      });
      chart.update();
    });
  }

  /**
   * Menyelaraskan warna teks, grid, dan border chart saat mode Light/Dark diubah.
   */
  function updateChartTheme() {
    const theme = getThemeColors();
    Object.values(instances).forEach((chart) => {
      if (!chart) return;

      if (chart.options.plugins?.title) {
        chart.options.plugins.title.color = theme.textPrimary;
      }
      if (chart.options.plugins?.legend?.labels) {
        chart.options.plugins.legend.labels.color = theme.textSecondary;
      }
      if (chart.options.plugins?.tooltip) {
        chart.options.plugins.tooltip.backgroundColor = theme.tooltipBg;
        chart.options.plugins.tooltip.titleColor = theme.tooltipText;
        chart.options.plugins.tooltip.bodyColor = theme.tooltipText;
      }

      if (chart.options.scales) {
        ['x', 'y'].forEach((axis) => {
          const scale = chart.options.scales[axis];
          if (!scale) return;
          if (scale.ticks) scale.ticks.color = theme.textSecondary;
          if (scale.title) scale.title.color = theme.textSecondary;
          if (scale.grid && scale.grid.display !== false) {
            scale.grid.color = theme.gridColor;
          }
        });
      }

      if (chart.config.type === 'pie') {
        chart.data.datasets[0].borderColor = theme.borderSurface;
      }

      chart.update('none');
    });
  }

  global.DashboardCharts = {
    COUNTRY_COLORS,
    getColor,
    getCountryName,
    formatNumber,
    formatCompact,
    initCharts,
    updateCharts,
    updateChartTheme,
  };
})(window);
