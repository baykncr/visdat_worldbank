/**
 * Orkestrasi BI Workspace — Dashboard Indikator Pembangunan Dunia (World Bank).
 * Mengelola navigasi sidebar, pencarian, favorit & recents (localStorage),
 * filter tahun & multi-negara, tabel data + export CSV, modal zoom, dan tema gelap.
 */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    theme: 'wb-asean-theme',
    favorites: 'wb-asean-favorites',
    recents: 'wb-asean-recents',
  };

  const COUNTRY_PRESETS = {
    all: ['IDN', 'MYS', 'SGP', 'THA', 'VNM', 'PHL', 'BRN', 'KHM', 'LAO', 'MMR'],
    asean5: ['IDN', 'MYS', 'SGP', 'THA', 'PHL'],
    emerging: ['IDN', 'VNM', 'PHL', 'KHM', 'LAO', 'MMR'],
    'high-income': ['SGP', 'BRN', 'MYS', 'THA'],
  };

  const VIEW_META = {
    overview: {
      crumb: 'Overview',
      title: 'Indikator Pembangunan ASEAN',
    },
    explore: {
      crumb: 'Explore',
      title: 'Explore Visualisasi',
    },
    favorites: {
      crumb: 'Favorites',
      title: 'Visualisasi Favorit',
    },
    recents: {
      crumb: 'Recents',
      title: 'Baru Dilihat',
    },
    table: {
      crumb: 'Data Table',
      title: 'Tabel Data Indikator ASEAN',
    },
    sources: {
      crumb: 'Data Sources',
      title: 'Sumber Data & Koneksi API',
    },
  };

  let dataset = null;
  let listenersBound = false;

  const state = {
    view: 'overview',
    year: 2023,
    selectedCountries: [...COUNTRY_PRESETS.all],
    search: '',
    category: 'all',
    sort: 'default',
    layout: 'grid',
    favorites: loadJsonStorage(STORAGE_KEYS.favorites, ['gdp', 'lifeExpectancy']),
    recents: loadJsonStorage(STORAGE_KEYS.recents, []),
  };

  function loadJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJsonStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      // Abaikan jika storage diblokir
    }
  }

  /* -------------------- Theme -------------------- */

  function applyTheme(theme) {
    const normalized = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', normalized);

    const toggleBtn = document.getElementById('theme-toggle');
    const iconSvg = document.getElementById('theme-icon-svg');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(normalized === 'dark'));
      toggleBtn.title = normalized === 'dark' ? 'Ubah ke mode terang' : 'Ubah ke mode gelap';
    }
    if (iconSvg) {
      iconSvg.innerHTML =
        normalized === 'dark'
          ? '<circle cx="10" cy="10" r="3.5"/><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" stroke-linecap="round"/>'
          : '<path d="M16.5 11.8A6.8 6.8 0 0 1 8.2 3.5a6.8 6.8 0 1 0 8.3 8.3z" stroke-linejoin="round"/>';
    }

    try {
      localStorage.setItem(STORAGE_KEYS.theme, normalized);
    } catch (_) {}

    if (window.DashboardCharts) {
      window.DashboardCharts.updateChartTheme();
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEYS.theme);
    } catch (_) {}
    applyTheme(saved === 'dark' ? 'dark' : 'light');
  }

  /* -------------------- Sidebar & View Switching -------------------- */

  function closeMobileSidebar() {
    document.getElementById('app-layout')?.classList.remove('sidebar-open');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (backdrop) backdrop.hidden = true;
  }

  function setView(viewName) {
    if (!VIEW_META[viewName]) return;
    state.view = viewName;

    document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.view === viewName);
    });

    const meta = VIEW_META[viewName];
    const crumbEl = document.getElementById('breadcrumb-current');
    const titleEl = document.getElementById('page-title');
    if (crumbEl) crumbEl.textContent = meta.crumb;
    if (titleEl) titleEl.textContent = meta.title;

    const isChartView = ['overview', 'explore', 'favorites', 'recents'].includes(viewName);
    document.getElementById('kpi-section').hidden = viewName !== 'overview';
    document.getElementById('charts-view').hidden = !isChartView;
    document.getElementById('table-view').hidden = viewName !== 'table';
    document.getElementById('sources-view').hidden = viewName !== 'sources';
    document.getElementById('chart-toolbar-controls').hidden = !isChartView;

    const grid = document.getElementById('workbook-grid');
    if (grid) {
      grid.classList.toggle('is-explore', viewName === 'explore' && state.layout === 'grid');
      grid.classList.toggle('is-list', state.layout === 'list');
    }

    if (isChartView) {
      applyCardFiltersAndSort();
      setTimeout(() => window.DashboardCharts?.resizeCharts(), 60);
    } else if (viewName === 'table') {
      renderDataTable();
    } else if (viewName === 'sources') {
      renderSourcesMeta();
    }

    closeMobileSidebar();
  }

  function updateSidebarCounts() {
    const favCount = document.getElementById('nav-count-fav');
    const recCount = document.getElementById('nav-count-recents');
    if (favCount) favCount.textContent = String(state.favorites.length);
    if (recCount) recCount.textContent = String(state.recents.length);
  }

  function syncStarButtons() {
    document.querySelectorAll('.star-btn[data-star]').forEach((btn) => {
      const id = btn.dataset.star;
      const starred = state.favorites.includes(id);
      btn.classList.toggle('is-starred', starred);
      btn.setAttribute('aria-pressed', String(starred));
    });
    updateSidebarCounts();
  }

  function toggleFavorite(chartId) {
    if (state.favorites.includes(chartId)) {
      state.favorites = state.favorites.filter((id) => id !== chartId);
    } else {
      state.favorites = [...state.favorites, chartId];
    }
    saveJsonStorage(STORAGE_KEYS.favorites, state.favorites);
    syncStarButtons();
    if (state.view === 'favorites') {
      applyCardFiltersAndSort();
    }
  }

  function recordRecent(chartId) {
    state.recents = [chartId, ...state.recents.filter((id) => id !== chartId)].slice(0, 6);
    saveJsonStorage(STORAGE_KEYS.recents, state.recents);
    updateSidebarCounts();
  }

  function applyCardFiltersAndSort() {
    const grid = document.getElementById('workbook-grid');
    const emptyState = document.getElementById('empty-state');
    const emptyText = document.getElementById('empty-state-text');
    if (!grid) return;

    const cards = Array.from(grid.querySelectorAll('.wb-card'));
    const q = state.search.trim().toLowerCase();

    // Sort cards
    cards.sort((a, b) => {
      if (state.view === 'recents') {
        return state.recents.indexOf(a.dataset.chartId) - state.recents.indexOf(b.dataset.chartId);
      }
      if (state.sort === 'name') {
        return a.dataset.title.localeCompare(b.dataset.title, 'id');
      }
      if (state.sort === 'category') {
        return a.dataset.category.localeCompare(b.dataset.category, 'id');
      }
      return Number(a.dataset.order) - Number(b.dataset.order);
    });

    let visibleCount = 0;
    for (const card of cards) {
      const id = card.dataset.chartId;
      const cat = card.dataset.category;
      const hay = `${card.dataset.title} ${cat} ${card.querySelector('.wb-card-type')?.textContent || ''}`.toLowerCase();

      let show = true;
      if (state.view === 'favorites' && !state.favorites.includes(id)) show = false;
      if (state.view === 'recents' && !state.recents.includes(id)) show = false;
      if (state.category !== 'all' && cat !== state.category) show = false;
      if (q && !hay.includes(q)) show = false;

      card.hidden = !show;
      if (show) visibleCount += 1;
      grid.appendChild(card);
    }

    if (emptyState && emptyText) {
      emptyState.hidden = visibleCount > 0;
      if (visibleCount === 0) {
        if (state.view === 'favorites') {
          emptyText.textContent = 'Belum ada visualisasi yang ditandai favorit (★).';
        } else if (state.view === 'recents') {
          emptyText.textContent = 'Belum ada visualisasi yang dibuka. Klik judul chart untuk membuka tampilan penuh.';
        } else {
          emptyText.textContent = 'Tidak ada visualisasi yang cocok dengan filter pencarian.';
        }
      }
    }
  }

  /* -------------------- Country & Year Controls -------------------- */

  function populateYearSelect(years) {
    const select = document.getElementById('year-select');
    if (!select) return;

    select.innerHTML = '';
    const descYears = [...years].sort((a, b) => b - a);
    for (const year of descYears) {
      const opt = document.createElement('option');
      opt.value = String(year);
      opt.textContent = String(year);
      if (year === state.year) opt.selected = true;
      select.appendChild(opt);
    }
  }

  function detectPresetKey(selected) {
    const sorted = [...selected].sort().join(',');
    for (const [key, list] of Object.entries(COUNTRY_PRESETS)) {
      if ([...list].sort().join(',') === sorted) return key;
    }
    return 'custom';
  }

  function syncCountryUI() {
    const container = document.getElementById('country-chips');
    const counter = document.getElementById('selected-country-count');
    const presetSelect = document.getElementById('country-preset');

    if (container) {
      container.querySelectorAll('.country-chip').forEach((btn) => {
        const active = state.selectedCountries.includes(btn.dataset.code);
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    if (counter) counter.textContent = String(state.selectedCountries.length);
    if (presetSelect) presetSelect.value = detectPresetKey(state.selectedCountries);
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
        const isSelected = state.selectedCountries.includes(country.code);
        if (isSelected) {
          if (state.selectedCountries.length <= 1) return;
          state.selectedCountries = state.selectedCountries.filter((c) => c !== country.code);
        } else {
          state.selectedCountries = [...state.selectedCountries, country.code];
        }
        syncCountryUI();
        window.DashboardCharts.updateCharts(state);
        if (state.view === 'table') renderDataTable();
      });

      container.appendChild(btn);
    }

    syncCountryUI();
  }

  /* -------------------- Data Table & Export CSV -------------------- */

  function renderDataTable() {
    if (!dataset) return;
    const tbody = document.getElementById('data-table-body');
    const yearLabel = document.getElementById('table-year-label');
    if (!tbody) return;

    const yearKey = String(state.year);
    if (yearLabel) yearLabel.textContent = yearKey;

    const q = state.search.trim().toLowerCase();
    const fmt = window.DashboardCharts.formatNumber;

    const rows = dataset.countries
      .filter((c) => {
        if (!state.selectedCountries.includes(c.code)) return false;
        if (!q) return true;
        return c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
      })
      .map((c) => {
        const gdp = dataset.data['NY.GDP.PCAP.CD']?.[c.code]?.[yearKey] ?? null;
        const le = dataset.data['SP.DYN.LE00.IN']?.[c.code]?.[yearKey] ?? null;
        const pop = dataset.data['SP.POP.TOTL']?.[c.code]?.[yearKey] ?? null;
        const co2 = dataset.data['EN.GHG.CO2.PC.CE.AR5']?.[c.code]?.[yearKey] ?? null;
        return { ...c, gdp, le, pop, co2 };
      })
      .sort((a, b) => (b.gdp ?? -Infinity) - (a.gdp ?? -Infinity));

    tbody.innerHTML = rows
      .map(
        (r) => `
        <tr>
          <td>
            <span class="country-cell">
              <span class="country-chip-swatch" style="background:${window.DashboardCharts.getColor(r.code)}"></span>
              ${r.name}
            </span>
          </td>
          <td><code>${r.code}</code></td>
          <td class="num">${r.gdp !== null ? `$${fmt(r.gdp, 2)}` : 'N/A'}</td>
          <td class="num">${r.le !== null ? fmt(r.le, 2) : 'N/A'}</td>
          <td class="num">${r.pop !== null ? fmt(r.pop, 0) : 'N/A'}</td>
          <td class="num">${r.co2 !== null ? fmt(r.co2, 2) : 'N/A'}</td>
        </tr>`
      )
      .join('');
  }

  function exportTableToCsv() {
    if (!dataset) return;
    const yearKey = String(state.year);
    const headers = [
      'Negara',
      'Kode_ISO3',
      'Tahun',
      'PDB_per_Kapita_USD',
      'Harapan_Hidup_Tahun',
      'Total_Populasi',
      'Emisi_CO2_per_Kapita_tCO2e',
    ];

    const lines = [headers.join(',')];
    for (const c of dataset.countries) {
      if (!state.selectedCountries.includes(c.code)) continue;
      const gdp = dataset.data['NY.GDP.PCAP.CD']?.[c.code]?.[yearKey] ?? '';
      const le = dataset.data['SP.DYN.LE00.IN']?.[c.code]?.[yearKey] ?? '';
      const pop = dataset.data['SP.POP.TOTL']?.[c.code]?.[yearKey] ?? '';
      const co2 = dataset.data['EN.GHG.CO2.PC.CE.AR5']?.[c.code]?.[yearKey] ?? '';
      lines.push([`"${c.name}"`, c.code, yearKey, gdp, le, pop, co2].join(','));
    }

    const blob = new Blob([`${lines.join('\n')}\n`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `asean-worldbank-${yearKey}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /* -------------------- Data Sources Meta -------------------- */

  function renderSourcesMeta() {
    if (!dataset) return;
    const modeEl = document.getElementById('meta-source-mode');
    const fetchedEl = document.getElementById('meta-fetched-at');

    if (modeEl) {
      modeEl.textContent =
        dataset.source === 'api'
          ? 'Live World Bank Open Data API (online)'
          : 'Data Lokal Snapshot (data/fallback.json)';
    }
    if (fetchedEl) {
      fetchedEl.textContent = dataset.fetchedAt
        ? new Date(dataset.fetchedAt).toLocaleString('id-ID')
        : '—';
    }
  }

  /* -------------------- Status & Bootstrap -------------------- */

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
      badgeText.textContent = 'Error';
    }
  }

  async function loadAndRender(options = {}) {
    setStatus({ loading: true });

    try {
      dataset = await window.DashboardData.loadData(options);
      if (!dataset.years.includes(state.year)) {
        state.year = dataset.years[dataset.years.length - 1];
      }

      populateYearSelect(dataset.years);
      renderCountryChips(dataset.countries);

      window.DashboardCharts.initCharts(dataset, state);
      window.DashboardKPI.updateKPIs(dataset, state.year);

      updateSourceBadge(dataset.source);
      renderSourcesMeta();
      renderDataTable();
      syncStarButtons();
      applyCardFiltersAndSort();
      setStatus({ loading: false });
    } catch (err) {
      updateSourceBadge('error');
      setStatus({ error: err.message });
    }
  }

  /* -------------------- Event Wiring (Once) -------------------- */

  function bindStaticListeners() {
    if (listenersBound) return;
    listenersBound = true;

    // Sidebar nav items
    document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.dataset.view));
    });

    // Desktop sidebar collapse
    document.getElementById('sidebar-collapse-btn')?.addEventListener('click', () => {
      document.getElementById('app-layout')?.classList.toggle('sidebar-collapsed');
      setTimeout(() => window.DashboardCharts?.resizeCharts(), 200);
    });

    // Mobile sidebar open/close
    document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
      document.getElementById('app-layout')?.classList.add('sidebar-open');
      const backdrop = document.getElementById('sidebar-backdrop');
      if (backdrop) backdrop.hidden = false;
    });

    document.getElementById('sidebar-backdrop')?.addEventListener('click', closeMobileSidebar);

    // Theme toggle
    document.getElementById('theme-toggle')?.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    // Global search
    document.getElementById('global-search')?.addEventListener('input', (e) => {
      state.search = e.target.value;
      if (state.view === 'table') {
        renderDataTable();
      } else {
        applyCardFiltersAndSort();
      }
    });

    // Year select
    document.getElementById('year-select')?.addEventListener('change', (e) => {
      state.year = Number(e.target.value);
      window.DashboardCharts.updateCharts(state);
      window.DashboardKPI.updateKPIs(dataset, state.year);
      if (state.view === 'table') renderDataTable();
    });

    // Country preset select
    document.getElementById('country-preset')?.addEventListener('change', (e) => {
      const key = e.target.value;
      if (COUNTRY_PRESETS[key]) {
        state.selectedCountries = [...COUNTRY_PRESETS[key]];
        syncCountryUI();
        window.DashboardCharts.updateCharts(state);
        if (state.view === 'table') renderDataTable();
      }
    });

    // Toggle country drawer
    document.getElementById('toggle-country-bar')?.addEventListener('click', (e) => {
      const drawer = document.getElementById('country-filter-drawer');
      if (!drawer) return;
      drawer.hidden = !drawer.hidden;
      e.currentTarget.setAttribute('aria-expanded', String(!drawer.hidden));
    });

    document.getElementById('select-all-countries')?.addEventListener('click', () => {
      state.selectedCountries = [...COUNTRY_PRESETS.all];
      syncCountryUI();
      window.DashboardCharts.updateCharts(state);
      if (state.view === 'table') renderDataTable();
    });

    // Category & Sort
    document.getElementById('category-filter')?.addEventListener('change', (e) => {
      state.category = e.target.value;
      applyCardFiltersAndSort();
    });

    document.getElementById('sort-select')?.addEventListener('change', (e) => {
      state.sort = e.target.value;
      applyCardFiltersAndSort();
    });

    // Grid / List layout toggle
    const gridBtn = document.getElementById('layout-grid-btn');
    const listBtn = document.getElementById('layout-list-btn');
    gridBtn?.addEventListener('click', () => {
      state.layout = 'grid';
      gridBtn.classList.add('is-active');
      listBtn?.classList.remove('is-active');
      setView(state.view);
    });
    listBtn?.addEventListener('click', () => {
      state.layout = 'list';
      listBtn.classList.add('is-active');
      gridBtn?.classList.remove('is-active');
      setView(state.view);
    });

    // Star buttons
    document.querySelectorAll('.star-btn[data-star]').forEach((btn) => {
      btn.addEventListener('click', () => toggleFavorite(btn.dataset.star));
    });

    // Open chart modal
    document.querySelectorAll('[data-open-chart]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chartId = btn.dataset.openChart;
        recordRecent(chartId);
        window.DashboardCharts.openChartModal(chartId, state);
      });
    });

    // Close modal
    document.getElementById('modal-close-btn')?.addEventListener('click', () => {
      window.DashboardCharts.closeChartModal();
    });
    document.getElementById('modal-backdrop')?.addEventListener('click', () => {
      window.DashboardCharts.closeChartModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        window.DashboardCharts.closeChartModal();
        closeMobileSidebar();
      }
    });

    // Empty state reset
    document.getElementById('empty-reset-btn')?.addEventListener('click', () => {
      state.search = '';
      state.category = 'all';
      const searchEl = document.getElementById('global-search');
      const catEl = document.getElementById('category-filter');
      if (searchEl) searchEl.value = '';
      if (catEl) catEl.value = 'all';
      setView('explore');
    });

    // Export CSV
    document.getElementById('export-csv-btn')?.addEventListener('click', exportTableToCsv);

    // Data sources actions
    document.getElementById('reload-api-btn')?.addEventListener('click', () => loadAndRender());
    document.getElementById('test-fallback-btn')?.addEventListener('click', () =>
      loadAndRender({ forceFallback: true })
    );
    document.getElementById('retry-button')?.addEventListener('click', () => loadAndRender());
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    bindStaticListeners();
    setView('overview');
    loadAndRender();
  });
})();
