/**
 * Data layer untuk Dashboard Indikator Pembangunan Dunia (World Bank).
 * Strategi hybrid: fetch World Bank API (timeout 8 detik) -> fallback ke data/fallback.json.
 */

(function (global) {
  'use strict';

  const API_BASE = 'https://api.worldbank.org/v2';
  const FALLBACK_URL = 'data/fallback.json';
  const REQUEST_TIMEOUT_MS = 8000;
  const START_YEAR = 2005;
  const END_YEAR = 2023;

  const COUNTRIES = [
    { code: 'IDN', name: 'Indonesia' },
    { code: 'MYS', name: 'Malaysia' },
    { code: 'SGP', name: 'Singapura' },
    { code: 'THA', name: 'Thailand' },
    { code: 'VNM', name: 'Vietnam' },
    { code: 'PHL', name: 'Filipina' },
    { code: 'BRN', name: 'Brunei Darussalam' },
    { code: 'KHM', name: 'Kamboja' },
    { code: 'LAO', name: 'Laos' },
    { code: 'MMR', name: 'Myanmar' },
  ];

  const INDICATORS = [
    {
      code: 'NY.GDP.PCAP.CD',
      label: 'PDB per Kapita',
      unit: 'US$',
    },
    {
      code: 'SP.DYN.LE00.IN',
      label: 'Harapan Hidup saat Lahir',
      unit: 'tahun',
    },
    {
      code: 'SP.POP.TOTL',
      label: 'Total Populasi',
      unit: 'jiwa',
    },
    {
      code: 'EN.GHG.CO2.PC.CE.AR5',
      label: 'Emisi CO2 per Kapita',
      unit: 'ton CO2e',
    },
  ];

  const YEARS = Array.from(
    { length: END_YEAR - START_YEAR + 1 },
    (_, idx) => START_YEAR + idx
  );

  function fetchWithTimeout(url, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    return fetch(url, { signal: controller.signal }).finally(() => {
      clearTimeout(timer);
    });
  }

  function normalizeIndicatorRows(rows) {
    const result = {};
    for (const { code } of COUNTRIES) {
      result[code] = {};
      for (const year of YEARS) {
        result[code][String(year)] = null;
      }
    }

    for (const row of rows) {
      const iso3 = row.countryiso3code;
      const year = String(row.date);
      if (result[iso3] && Object.prototype.hasOwnProperty.call(result[iso3], year)) {
        result[iso3][year] = typeof row.value === 'number' ? row.value : null;
      }
    }

    return result;
  }

  async function fetchFromApi() {
    const countryCodes = COUNTRIES.map((c) => c.code).join(';');

    const entries = await Promise.all(
      INDICATORS.map(async (indicator) => {
        const url = `${API_BASE}/country/${countryCodes}/indicator/${indicator.code}?format=json&date=${START_YEAR}:${END_YEAR}&per_page=1000`;
        const response = await fetchWithTimeout(url, REQUEST_TIMEOUT_MS);

        if (!response.ok) {
          throw new Error(`World Bank API HTTP ${response.status} (${indicator.code})`);
        }

        const payload = await response.json();
        if (!Array.isArray(payload) || !Array.isArray(payload[1])) {
          throw new Error(`Format respons API tidak valid (${indicator.code})`);
        }

        return [indicator.code, normalizeIndicatorRows(payload[1])];
      })
    );

    const data = Object.fromEntries(entries);

    return {
      source: 'api',
      fetchedAt: new Date().toISOString(),
      countries: COUNTRIES,
      years: YEARS,
      indicators: INDICATORS,
      data,
    };
  }

  async function fetchFromFallback(fallbackUrl) {
    const response = await fetch(fallbackUrl || FALLBACK_URL);
    if (!response.ok) {
      throw new Error(`Gagal memuat data fallback (HTTP ${response.status})`);
    }

    const snapshot = await response.json();
    if (!snapshot || !snapshot.data) {
      throw new Error('Format file fallback.json tidak valid');
    }

    return {
      source: 'fallback',
      fetchedAt: snapshot.meta?.fetchedAt || null,
      countries: snapshot.countries || COUNTRIES,
      years: snapshot.years || YEARS,
      indicators: snapshot.indicators || INDICATORS,
      data: snapshot.data,
    };
  }

  /**
   * Memuat seluruh data indikator dengan fallback otomatis.
   * @param {{ forceFallback?: boolean, fallbackUrl?: string }} [options]
   */
  async function loadData(options = {}) {
    if (options.forceFallback) {
      return fetchFromFallback(options.fallbackUrl);
    }

    try {
      return await fetchFromApi();
    } catch (apiError) {
      console.warn('[DataLayer] World Bank API gagal, beralih ke fallback lokal:', apiError.message);
      return await fetchFromFallback(options.fallbackUrl);
    }
  }

  const api = {
    API_BASE,
    FALLBACK_URL,
    START_YEAR,
    END_YEAR,
    COUNTRIES,
    INDICATORS,
    YEARS,
    loadData,
  };

  global.DashboardData = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
