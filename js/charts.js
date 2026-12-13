/**
 * Modul visualisasi Chart.js (6 chart) dengan palet Tableau 10 Classic.
 * - Bar Chart: PDB per Kapita
 * - Line Chart: Tren Harapan Hidup
 * - Pie Chart: Proporsi Populasi
 * - Line Chart: Tren Emisi CO2 per Kapita
 * - Bubble Chart: Korelasi PDB vs Harapan Hidup (radius = Populasi)
 * - Stacked Area Chart: Tren Populasi Historis (2005-2023)
 * Seluruh pembaruan memakai chart.update() tanpa membuat ulang instance.
 */

(function (global) {
  'use strict';

  // Palet Tableau 10 Classic — konsisten untuk negara yang sama di semua chart
  const COUNTRY_COLORS = {
    IDN: '#E15759',
    SGP: '#4E79A7',
    MYS: '#F28E2B',
    THA: '#76B7B2',
    VNM: '#59A14F',
    PHL: '#EDC948',
    BRN: '#B07AA1',
    KHM: '#FF9DA7',
    LAO: '#9C755F',
    MMR: '#8693A0',
  };

  const CHART_META = {
    gdp: {
      title: 'PDB per Kapita Antarnegara ASEAN',
      sub: 'Bar Chart · Indikator NY.GDP.PCAP.CD (US$ / kapita)',
    },
    lifeExpectancy: {
      title: 'Tren Harapan Hidup saat Lahir (2005–2023)',
      sub: 'Line Chart · Indikator SP.DYN.LE00.IN (Tahun)',
    },
    population: {
      title: 'Proporsi Populasi Negara ASEAN',
      sub: 'Pie Chart · Indikator SP.POP.TOTL (Jiwa)',
    },
    co2: {
      title: 'Tren Emisi CO2 per Kapita (2005–2023)',
      sub: 'Line Chart · Indikator EN.GHG.CO2.PC.CE.AR5 (ton CO2e / kapita)',
    },
    bubble: {
      title: 'Korelasi PDB per Kapita vs Harapan Hidup',
      sub: 'Bubble Chart · X: PDB (US$), Y: Harapan Hidup (tahun), Ukuran: Populasi',
    },
    popTrend: {
      title: 'Komposisi Populasi Historis ASEAN (2005–2023)',
      sub: 'Stacked Area Chart · Indikator SP.POP.TOTL (Juta Jiwa)',
    },
  };

  let datasetRef = null;
  let modalInstance = null;

  const instances = {
    gdp: null,
    lifeExpectancy: null,
    population: null,
    co2: null,
    bubble: null,
    popTrend: null,
  };

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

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
    if (abs >= 1e6) return `${formatNumber(value / 1e6, 0)} jt`;
    if (abs >= 1e3) return `${formatNumber(value / 1e3, 0)} rb`;
    return formatNumber(value, 1);
  }

  function getThemeColors() {
    const styles = getComputedStyle(document.documentElement);
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      textPrimary: styles.getPropertyValue('--text-primary').trim() || (isDark ? '#e6edf3' : '#1f2328'),
      textSecondary: styles.getPropertyValue('--text-secondary').trim() || (isDark ? '#9da7b3' : '#57606a'),
      gridColor: isDark ? 'rgba(230, 237, 243, 0.08)' : 'rgba(31, 35, 40, 0.07)',
      borderSurface: styles.getPropertyValue('--bg-surface').trim() || (isDark ? '#161b22' : '#ffffff'),
      tooltipBg: isDark ? 'rgba(22, 27, 34, 0.96)' : 'rgba(31, 35, 40, 0.94)',
      tooltipText: '#f8fafc',
    };
  }

  function getColor(code) {
    return COUNTRY_COLORS[code] || '#8693A0';
  }

  function buildGdpBarData(year) {
    const yearKey = String(year);
    const indicatorData = datasetRef.data['NY.GDP.PCAP.CD'] || {};
    const items = datasetRef.countries
      .map((c) => ({
        code: c.code,
        name: c.name,
        value: indicatorData[c.code]?.[yearKey] ?? null,
      }))
      .sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity));

    return {
      labels: items.map((i) => i.name),
      values: items.map((i) => i.value),
      colors: items.map((i) => getColor(i.code)),
    };
  }

  function buildLineDatasets(indicatorCode, selectedCountries, opts = {}) {
    const indicatorData = datasetRef.data[indicatorCode] || {};
    const years = datasetRef.years;

    return datasetRef.countries.map((country) => {
      const color = getColor(country.code);
      const isSelected = selectedCountries.includes(country.code);
      const series = years.map((y) => {
        const val = indicatorData[country.code]?.[String(y)] ?? null;
        return val !== null && opts.scale ? val / opts.scale : val;
      });

      return {
        label: country.name,
        countryCode: country.code,
        data: series,
        borderColor: color,
        backgroundColor: opts.fill ? hexToRgba(color, 0.58) : color,
        borderWidth: opts.fill ? 1.4 : 2,
        pointRadius: opts.fill ? 0 : 2,
        pointHoverRadius: 5,
        pointBorderWidth: 0,
        tension: 0.22,
        fill: opts.fill ? 'stack' : false,
        spanGaps: false,
        hidden: !isSelected,
      };
    });
  }

  function buildPopulationPieData(year) {
    const yearKey = String(year);
    const indicatorData = datasetRef.data['SP.POP.TOTL'] || {};
    const items = datasetRef.countries
      .map((c) => ({
        code: c.code,
        name: c.name,
        value: indicatorData[c.code]?.[yearKey] ?? null,
      }))
      .sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity));

    return {
      labels: items.map((i) => i.name),
      values: items.map((i) => i.value),
      colors: items.map((i) => getColor(i.code)),
    };
  }

  function buildBubbleDatasets(year, selectedCountries) {
    const yearKey = String(year);
    const gdpData = datasetRef.data['NY.GDP.PCAP.CD'] || {};
    const leData = datasetRef.data['SP.DYN.LE00.IN'] || {};
    const popData = datasetRef.data['SP.POP.TOTL'] || {};

    return datasetRef.countries.map((country) => {
      const gdp = gdpData[country.code]?.[yearKey] ?? null;
      const le = leData[country.code]?.[yearKey] ?? null;
      const pop = popData[country.code]?.[yearKey] ?? null;
      const color = getColor(country.code);
      const isSelected = selectedCountries.includes(country.code);

      // Radius proporsional terhadap akar populasi (5px - 24px)
      const r = pop !== null ? Math.max(5, Math.min(24, Math.sqrt(pop / 1e6) * 1.45)) : 0;

      return {
        label: country.name,
        countryCode: country.code,
        data: gdp !== null && le !== null && pop !== null ? [{ x: gdp, y: le, r, pop }] : [],
        backgroundColor: hexToRgba(color, 0.72),
        borderColor: color,
        borderWidth: 1.5,
        hidden: !isSelected,
      };
    });
  }

  function createChartConfig(chartId, filterState, isModal = false) {
    const theme = getThemeColors();
    const { year, selectedCountries } = filterState;
    const years = datasetRef.years;
    const periodLabel = `${years[0]}–${years[years.length - 1]}`;
    const titleSize = isModal ? 14 : 12.5;
    const tickSize = isModal ? 11.5 : 10.5;

    if (chartId === 'gdp') {
      const gdp = buildGdpBarData(year);
      return {
        type: 'bar',
        data: {
          labels: gdp.labels,
          datasets: [
            {
              label: `PDB per Kapita (${year})`,
              data: gdp.values,
              backgroundColor: gdp.colors,
              borderRadius: 3,
              maxBarThickness: isModal ? 48 : 30,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 400 },
          plugins: {
            title: {
              display: true,
              text: `PDB per Kapita Antarnegara ASEAN (${year})`,
              align: 'start',
              color: theme.textPrimary,
              font: { size: titleSize, weight: '600' },
              padding: { bottom: 10 },
            },
            legend: { display: false },
            tooltip: {
              backgroundColor: theme.tooltipBg,
              titleColor: theme.tooltipText,
              bodyColor: theme.tooltipText,
              padding: 9,
              callbacks: {
                label(ctx) {
                  const val = ctx.parsed.y;
                  if (val === null || val === undefined) return 'N/A';
                  return `US$ ${formatNumber(val, 2)} / kapita`;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: theme.textSecondary, font: { size: tickSize }, maxRotation: 35 },
              title: { display: isModal, text: 'Negara ASEAN', color: theme.textSecondary, font: { size: 11, weight: '600' } },
            },
            y: {
              beginAtZero: true,
              grid: { color: theme.gridColor },
              ticks: {
                color: theme.textSecondary,
                font: { size: tickSize },
                callback: (v) => `$${formatCompact(v)}`,
              },
              title: { display: true, text: 'US$ / kapita', color: theme.textSecondary, font: { size: 10.5, weight: '600' } },
            },
          },
        },
      };
    }

    if (chartId === 'lifeExpectancy') {
      return {
        type: 'line',
        data: {
          labels: years,
          datasets: buildLineDatasets('SP.DYN.LE00.IN', selectedCountries),
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          animation: { duration: 400 },
          plugins: {
            title: {
              display: true,
              text: `Tren Harapan Hidup (${periodLabel})`,
              align: 'start',
              color: theme.textPrimary,
              font: { size: titleSize, weight: '600' },
              padding: { bottom: 8 },
            },
            legend: {
              position: 'bottom',
              labels: {
                color: theme.textSecondary,
                boxWidth: 8,
                boxHeight: 8,
                usePointStyle: true,
                pointStyle: 'circle',
                padding: 8,
                font: { size: 10.5 },
              },
            },
            tooltip: {
              backgroundColor: theme.tooltipBg,
              titleColor: theme.tooltipText,
              bodyColor: theme.tooltipText,
              padding: 9,
              callbacks: {
                label(ctx) {
                  const val = ctx.parsed.y;
                  return val === null ? `${ctx.dataset.label}: N/A` : `${ctx.dataset.label}: ${formatNumber(val, 2)} th`;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: theme.textSecondary, font: { size: tickSize }, maxTicksLimit: 8 },
            },
            y: {
              grid: { color: theme.gridColor },
              ticks: {
                color: theme.textSecondary,
                font: { size: tickSize },
                callback: (v) => `${formatNumber(v, 0)} th`,
              },
              title: { display: true, text: 'Tahun', color: theme.textSecondary, font: { size: 10.5, weight: '600' } },
            },
          },
        },
      };
    }

    if (chartId === 'population') {
      const pop = buildPopulationPieData(year);
      return {
        type: 'pie',
        data: {
          labels: pop.labels,
          datasets: [
            {
              label: `Populasi (${year})`,
              data: pop.values,
              backgroundColor: pop.colors,
              borderColor: theme.borderSurface,
              borderWidth: 1.5,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 400 },
          plugins: {
            title: {
              display: true,
              text: `Proporsi Populasi Negara ASEAN (${year})`,
              align: 'start',
              color: theme.textPrimary,
              font: { size: titleSize, weight: '600' },
              padding: { bottom: 8 },
            },
            legend: {
              position: window.innerWidth < 640 && !isModal ? 'bottom' : 'right',
              labels: {
                color: theme.textSecondary,
                boxWidth: 9,
                boxHeight: 9,
                usePointStyle: true,
                pointStyle: 'circle',
                padding: 8,
                font: { size: 10.5 },
              },
            },
            tooltip: {
              backgroundColor: theme.tooltipBg,
              titleColor: theme.tooltipText,
              bodyColor: theme.tooltipText,
              padding: 9,
              callbacks: {
                label(ctx) {
                  const val = ctx.parsed;
                  if (val === null || val === undefined) return `${ctx.label}: N/A`;
                  const total = ctx.dataset.data.reduce((s, n) => s + (typeof n === 'number' ? n : 0), 0);
                  const pct = total > 0 ? (val / total) * 100 : 0;
                  return `${ctx.label}: ${formatNumber(val, 0)} jiwa (${formatNumber(pct, 1)}%)`;
                },
              },
            },
          },
        },
      };
    }

    if (chartId === 'co2') {
      return {
        type: 'line',
        data: {
          labels: years,
          datasets: buildLineDatasets('EN.GHG.CO2.PC.CE.AR5', selectedCountries),
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          animation: { duration: 400 },
          plugins: {
            title: {
              display: true,
              text: `Tren Emisi CO2 per Kapita (${periodLabel})`,
              align: 'start',
              color: theme.textPrimary,
              font: { size: titleSize, weight: '600' },
              padding: { bottom: 8 },
            },
            legend: {
              position: 'bottom',
              labels: {
                color: theme.textSecondary,
                boxWidth: 8,
                boxHeight: 8,
                usePointStyle: true,
                pointStyle: 'circle',
                padding: 8,
                font: { size: 10.5 },
              },
            },
            tooltip: {
              backgroundColor: theme.tooltipBg,
              titleColor: theme.tooltipText,
              bodyColor: theme.tooltipText,
              padding: 9,
              callbacks: {
                label(ctx) {
                  const val = ctx.parsed.y;
                  return val === null ? `${ctx.dataset.label}: N/A` : `${ctx.dataset.label}: ${formatNumber(val, 2)} t CO2e`;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: theme.textSecondary, font: { size: tickSize }, maxTicksLimit: 8 },
            },
            y: {
              beginAtZero: true,
              grid: { color: theme.gridColor },
              ticks: {
                color: theme.textSecondary,
                font: { size: tickSize },
                callback: (v) => `${formatNumber(v, 0)} t`,
              },
              title: { display: true, text: 'ton CO2e', color: theme.textSecondary, font: { size: 10.5, weight: '600' } },
            },
          },
        },
      };
    }

    if (chartId === 'bubble') {
      return {
        type: 'bubble',
        data: {
          datasets: buildBubbleDatasets(year, selectedCountries),
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 400 },
          plugins: {
            title: {
              display: true,
              text: `PDB vs Harapan Hidup — Ukuran = Populasi (${year})`,
              align: 'start',
              color: theme.textPrimary,
              font: { size: titleSize, weight: '600' },
              padding: { bottom: 8 },
            },
            legend: {
              position: 'bottom',
              labels: {
                color: theme.textSecondary,
                boxWidth: 8,
                boxHeight: 8,
                usePointStyle: true,
                pointStyle: 'circle',
                padding: 8,
                font: { size: 10.5 },
              },
            },
            tooltip: {
              backgroundColor: theme.tooltipBg,
              titleColor: theme.tooltipText,
              bodyColor: theme.tooltipText,
              padding: 9,
              callbacks: {
                label(ctx) {
                  const pt = ctx.raw;
                  return `${ctx.dataset.label}: PDB $${formatNumber(pt.x, 0)} · Harapan Hidup ${formatNumber(pt.y, 1)} th · Pop ${formatCompact(pt.pop)}`;
                },
              },
            },
          },
          scales: {
            x: {
              beginAtZero: true,
              grid: { color: theme.gridColor },
              ticks: {
                color: theme.textSecondary,
                font: { size: tickSize },
                callback: (v) => `$${formatCompact(v)}`,
              },
              title: { display: true, text: 'PDB per Kapita (US$)', color: theme.textSecondary, font: { size: 10.5, weight: '600' } },
            },
            y: {
              grid: { color: theme.gridColor },
              ticks: {
                color: theme.textSecondary,
                font: { size: tickSize },
                callback: (v) => `${formatNumber(v, 0)} th`,
              },
              title: { display: true, text: 'Harapan Hidup (Tahun)', color: theme.textSecondary, font: { size: 10.5, weight: '600' } },
            },
          },
        },
      };
    }

    // popTrend — Stacked Area Chart (juta jiwa)
    return {
      type: 'line',
      data: {
        labels: years,
        datasets: buildLineDatasets('SP.POP.TOTL', selectedCountries, { fill: true, scale: 1e6 }),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        animation: { duration: 400 },
        plugins: {
          title: {
            display: true,
            text: `Komposisi Populasi Historis ASEAN (${periodLabel})`,
            align: 'start',
            color: theme.textPrimary,
            font: { size: titleSize, weight: '600' },
            padding: { bottom: 8 },
          },
          legend: {
            position: 'bottom',
            labels: {
              color: theme.textSecondary,
              boxWidth: 8,
              boxHeight: 8,
              usePointStyle: true,
              pointStyle: 'rectRounded',
              padding: 8,
              font: { size: 10.5 },
            },
          },
          tooltip: {
            backgroundColor: theme.tooltipBg,
            titleColor: theme.tooltipText,
            bodyColor: theme.tooltipText,
            padding: 9,
            callbacks: {
              label(ctx) {
                const val = ctx.parsed.y;
                return val === null ? `${ctx.dataset.label}: N/A` : `${ctx.dataset.label}: ${formatNumber(val, 1)} jt jiwa`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: theme.textSecondary, font: { size: tickSize }, maxTicksLimit: 8 },
          },
          y: {
            stacked: true,
            beginAtZero: true,
            grid: { color: theme.gridColor },
            ticks: {
              color: theme.textSecondary,
              font: { size: tickSize },
              callback: (v) => `${formatNumber(v, 0)} jt`,
            },
            title: { display: true, text: 'Juta Jiwa', color: theme.textSecondary, font: { size: 10.5, weight: '600' } },
          },
        },
      },
    };
  }

  function initCharts(dataset, initialState) {
    if (typeof global.Chart === 'undefined') {
      throw new Error('Chart.js gagal dimuat dari CDN.');
    }

    datasetRef = dataset;

    const canvasMap = {
      gdp: 'chart-gdp',
      lifeExpectancy: 'chart-life-expectancy',
      population: 'chart-population',
      co2: 'chart-co2',
      bubble: 'chart-bubble',
      popTrend: 'chart-pop-trend',
    };

    for (const [id, canvasId] of Object.entries(canvasMap)) {
      if (instances[id]) {
        instances[id].destroy();
      }
      const el = document.getElementById(canvasId);
      if (el) {
        instances[id] = new global.Chart(el.getContext('2d'), createChartConfig(id, initialState, false));
      }
    }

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

  function updateCharts(filterState) {
    if (!datasetRef) return;
    const { year, selectedCountries } = filterState;

    if (instances.gdp) {
      const gdp = buildGdpBarData(year);
      instances.gdp.data.labels = gdp.labels;
      instances.gdp.data.datasets[0].label = `PDB per Kapita (${year})`;
      instances.gdp.data.datasets[0].data = gdp.values;
      instances.gdp.data.datasets[0].backgroundColor = gdp.colors;
      instances.gdp.options.plugins.title.text = `PDB per Kapita Antarnegara ASEAN (${year})`;
      instances.gdp.update();
    }

    if (instances.population) {
      const pop = buildPopulationPieData(year);
      instances.population.data.labels = pop.labels;
      instances.population.data.datasets[0].label = `Populasi (${year})`;
      instances.population.data.datasets[0].data = pop.values;
      instances.population.data.datasets[0].backgroundColor = pop.colors;
      instances.population.options.plugins.title.text = `Proporsi Populasi Negara ASEAN (${year})`;
      instances.population.update();
    }

    if (instances.bubble) {
      const nextBubble = buildBubbleDatasets(year, selectedCountries);
      instances.bubble.data.datasets.forEach((ds, idx) => {
        ds.data = nextBubble[idx].data;
        instances.bubble.setDatasetVisibility(idx, selectedCountries.includes(ds.countryCode));
      });
      instances.bubble.options.plugins.title.text = `PDB vs Harapan Hidup — Ukuran = Populasi (${year})`;
      instances.bubble.update();
    }

    [instances.lifeExpectancy, instances.co2, instances.popTrend].forEach((chart) => {
      if (!chart) return;
      chart.data.datasets.forEach((ds, idx) => {
        chart.setDatasetVisibility(idx, selectedCountries.includes(ds.countryCode));
      });
      chart.update();
    });
  }

  function applyThemeToChart(chart) {
    if (!chart) return;
    const theme = getThemeColors();
    if (chart.options.plugins?.title) chart.options.plugins.title.color = theme.textPrimary;
    if (chart.options.plugins?.legend?.labels) chart.options.plugins.legend.labels.color = theme.textSecondary;
    if (chart.options.plugins?.tooltip) {
      chart.options.plugins.tooltip.backgroundColor = theme.tooltipBg;
      chart.options.plugins.tooltip.titleColor = theme.tooltipText;
      chart.options.plugins.tooltip.bodyColor = theme.tooltipText;
    }
    if (chart.options.scales) {
      ['x', 'y'].forEach((axis) => {
        const s = chart.options.scales[axis];
        if (!s) return;
        if (s.ticks) s.ticks.color = theme.textSecondary;
        if (s.title) s.title.color = theme.textSecondary;
        if (s.grid && s.grid.display !== false) s.grid.color = theme.gridColor;
      });
    }
    if (chart.config.type === 'pie') {
      chart.data.datasets[0].borderColor = theme.borderSurface;
    }
    chart.update('none');
  }

  function updateChartTheme() {
    Object.values(instances).forEach(applyThemeToChart);
    if (modalInstance) applyThemeToChart(modalInstance);
  }

  function resizeCharts() {
    Object.values(instances).forEach((c) => {
      if (c) c.resize();
    });
    if (modalInstance) modalInstance.resize();
  }

  function openChartModal(chartId, filterState) {
    if (!datasetRef || !CHART_META[chartId]) return;
    const modal = document.getElementById('chart-modal');
    const titleEl = document.getElementById('modal-chart-title');
    const subEl = document.getElementById('modal-chart-sub');
    const canvas = document.getElementById('modal-chart-canvas');
    if (!modal || !canvas) return;

    if (titleEl) titleEl.textContent = CHART_META[chartId].title;
    if (subEl) subEl.textContent = CHART_META[chartId].sub;

    if (modalInstance) {
      modalInstance.destroy();
      modalInstance = null;
    }

    modal.hidden = false;
    modalInstance = new global.Chart(canvas.getContext('2d'), createChartConfig(chartId, filterState, true));
  }

  function closeChartModal() {
    const modal = document.getElementById('chart-modal');
    if (modal) modal.hidden = true;
    if (modalInstance) {
      modalInstance.destroy();
      modalInstance = null;
    }
  }

  global.DashboardCharts = {
    COUNTRY_COLORS,
    CHART_META,
    getColor,
    formatNumber,
    formatCompact,
    initCharts,
    updateCharts,
    updateChartTheme,
    resizeCharts,
    openChartModal,
    closeChartModal,
  };
})(window);
