/**
 * Orkestrasi utama Dashboard Indikator Pembangunan Dunia (World Bank).
 * Mengelola state filter (tahun, grup negara, chip negara), KPI count-up,
 * status sumber data, serta toggle mode terang/gelap.
 */

(function () {
  'use strict';

  const THEME_STORAGE_KEY = 'wb-asean-theme';

  const COUNTRY_PRESETS = {
    all: ['IDN', 'MYS', 'SGP', 'THA', 'VNM', 'PHL', 'BRN', 'KHM', 'LAO', 'MMR'],
    asean5: ['IDN', 'MYS', 'SGP', 'THA', 'PHL'],
    emerging: ['IDN', 'VNM', 'PHL', 'KHM', 'LAO', 'MMR'],
    'high-income': ['SGP', 'BRN', 'MYS', 'THA'],
  };

  let dataset = null;
  const filterState = {
    year: 2023,
    selectedCountries: [...COUNTRY_PRESETS.all],
  };

  /* -------------------- Theme Management -------------------- */

  function applyTheme(theme) {
    const normalized = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', normalized);

    const toggleBtn = document.getElementById('theme-toggle');
    const toggleLabel = document.getElementById('theme-toggle-label');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(normalized === 'dark'));
    }
    if (toggleLabel) {
      toggleLabel.textContent = normalized === 'dark' ? 'Mode Terang' : 'Mode Gelap';
    }

    try {
      localStorage.setItem(THEME_STORAGE_KEY, normalized);
    } catch (_) {
      // Abaikan jika storage diblokir
    }

    if (window.DashboardCharts) {
      window.DashboardCharts.updateChartTheme();
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY);
    } catch (_) {
      saved = null;
    }

    const initialTheme = saved === 'dark' ? 'dark' : 'light';
    applyTheme(initialTheme);

    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        applyTheme(current === 'dark' ? 'light' : 'dark');
      });
    }
  }

  /* -------------------- Filter Controls -------------------- */

  function populateYearSelect(years) {
    const select = document.getElementById('year-select');
    if (!select) return;

    select.innerHTML = '';
    const descYears = [...years].sort((a, b) => b - a);
    for (const year of descYears) {
      const opt = document.createElement('option');
      opt.value = String(year);
      opt.textContent = String(year);
      if (year === filterState.year) opt.selected = true;
      select.appendChild(opt);
    }

    select.addEventListener('change', () => {
      filterState.year = Number(select.value);
      window.DashboardCharts.updateCharts(filterState);
      window.DashboardKPI.updateKPIs(dataset, filterState.year);
    });
  }

  function detectPresetKey(selected) {
    const sortedSelected = [...selected].sort().join(',');
    for (const [key, list] of Object.entries(COUNTRY_PRESETS)) {
      if ([...list].sort().join(',') === sortedSelected) {
        return key;
      }
    }
    return 'custom';
  }

  function syncCountryUI() {
    const chipsContainer = document.getElementById('country-chips');
    const counter = document.getElementById('selected-country-count');
    const presetSelect = document.getElementById('country-preset');

    if (chipsContainer) {
      chipsContainer.querySelectorAll('.country-chip').forEach((btn) => {
        const code = btn.dataset.code;
        const active = filterState.selectedCountries.includes(code);
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    if (counter && dataset) {
      counter.textContent = `${filterState.selectedCountries.length} / ${dataset.countries.length} negara`;
    }

    if (presetSelect) {
      presetSelect.value = detectPresetKey(filterState.selectedCountries);
    }
  }

  function renderCountryChips(countries) {
    const container = document.getElementById('country-chips');
    if (!container) return;

    container.innerHTML = '';

    for (const country of countries) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'country-chip';
      btn.dataset.code = country.code;

      const swatch = document.createElement('span');
      swatch.className = 'country-chip-swatch';
      swatch.style.backgroundColor = window.DashboardCharts.getColor(country.code);
      swatch.setAttribute('aria-hidden', 'true');

      const label = document.createElement('span');
      label.textContent = country.name;

      btn.appendChild(swatch);
      btn.appendChild(label);

      btn.addEventListener('click', () => {
        const isSelected = filterState.selectedCountries.includes(country.code);
        if (isSelected) {
          // Pertahankan minimal 1 negara terpilih agar grafik tren tetap informatif
          if (filterState.selectedCountries.length <= 1) return;
          filterState.selectedCountries = filterState.selectedCountries.filter(
            (c) => c !== country.code
          );
        } else {
          filterState.selectedCountries = [...filterState.selectedCountries, country.code];
        }

        syncCountryUI();
        window.DashboardCharts.updateCharts(filterState);
      });

      container.appendChild(btn);
    }

    const presetSelect = document.getElementById('country-preset');
    if (presetSelect) {
      presetSelect.addEventListener('change', () => {
        const key = presetSelect.value;
        if (COUNTRY_PRESETS[key]) {
          filterState.selectedCountries = [...COUNTRY_PRESETS[key]];
          syncCountryUI();
          window.DashboardCharts.updateCharts(filterState);
        }
      });
    }

    syncCountryUI();
  }

  /* -------------------- Data Bootstrap -------------------- */

  function setStatus({ loading = false, error = null }) {
    const banner = document.getElementById('status-banner');
    const spinner = document.getElementById('status-spinner');
    const message = document.getElementById('status-message');
    const retryBtn = document.getElementById('retry-button');

    if (!banner) return;

    if (loading) {
      banner.hidden = false;
      banner.classList.remove('is-error');
      if (spinner) spinner.hidden = false;
      if (message) message.textContent = 'Mengambil data dari World Bank API…';
      if (retryBtn) retryBtn.hidden = true;
      return;
    }

    if (error) {
      banner.hidden = false;
      banner.classList.add('is-error');
      if (spinner) spinner.hidden = true;
      if (message) message.textContent = `Gagal memuat data: ${error}`;
      if (retryBtn) retryBtn.hidden = false;
      return;
    }

    banner.hidden = true;
  }

  function updateSourceBadge(source) {
    const badge = document.getElementById('source-badge');
    const badgeText = document.getElementById('source-badge-text');
    if (!badge || !badgeText) return;

    badge.classList.remove('is-loading', 'is-api', 'is-fallback', 'is-error');

    if (source === 'api') {
      badge.classList.add('is-api');
      badgeText.textContent = 'Sumber: API';
    } else if (source === 'fallback') {
      badge.classList.add('is-fallback');
      badgeText.textContent = 'Sumber: data lokal (fallback)';
    } else {
      badge.classList.add('is-error');
      badgeText.textContent = 'Gagal memuat data';
    }
  }

  async function loadAndRender() {
    setStatus({ loading: true });

    try {
      dataset = await window.DashboardData.loadData();
      filterState.year = dataset.years[dataset.years.length - 1];
      filterState.selectedCountries = dataset.countries.map((c) => c.code);

      populateYearSelect(dataset.years);
      renderCountryChips(dataset.countries);

      window.DashboardCharts.initCharts(dataset, filterState);
      window.DashboardKPI.updateKPIs(dataset, filterState.year);

      updateSourceBadge(dataset.source);
      setStatus({ loading: false });
    } catch (err) {
      updateSourceBadge('error');
      setStatus({ error: err.message });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();

    const retryBtn = document.getElementById('retry-button');
    if (retryBtn) {
      retryBtn.addEventListener('click', loadAndRender);
    }

    loadAndRender();
  });
})();
