/**
 * Script untuk mengambil snapshot data asli dari World Bank Open Data API
 * dan menyimpannya ke data/fallback.json (Node.js 18+ dengan fetch bawaan).
 *
 * Jalankan: node scripts/build-fallback.mjs
 */

import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, '../data/fallback.json');

const API_BASE = 'https://api.worldbank.org/v2';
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
    // Pengganti resmi World Bank untuk EN.ATM.CO2E.PC yang telah diarsipkan
    code: 'EN.GHG.CO2.PC.CE.AR5',
    label: 'Emisi CO2 per Kapita',
    unit: 'ton CO2e',
  },
];

const YEARS = Array.from(
  { length: END_YEAR - START_YEAR + 1 },
  (_, idx) => START_YEAR + idx
);

async function fetchIndicator(indicatorCode) {
  const countryCodes = COUNTRIES.map((c) => c.code).join(';');
  const url = `${API_BASE}/country/${countryCodes}/indicator/${indicatorCode}?format=json&date=${START_YEAR}:${END_YEAR}&per_page=1000`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} saat mengambil ${indicatorCode}`);
  }

  const payload = await response.json();
  if (!Array.isArray(payload) || !Array.isArray(payload[1])) {
    throw new Error(`Format respons API tidak valid untuk ${indicatorCode}`);
  }

  const normalized = {};
  for (const { code } of COUNTRIES) {
    normalized[code] = {};
    for (const year of YEARS) {
      normalized[code][String(year)] = null;
    }
  }

  for (const row of payload[1]) {
    const iso3 = row.countryiso3code;
    const year = String(row.date);
    if (normalized[iso3] && Object.prototype.hasOwnProperty.call(normalized[iso3], year)) {
      normalized[iso3][year] = typeof row.value === 'number' ? row.value : null;
    }
  }

  return normalized;
}

async function main() {
  console.log(`Mengambil data World Bank API (${START_YEAR}-${END_YEAR}) untuk ${COUNTRIES.length} negara ASEAN...`);

  const data = {};
  for (const indicator of INDICATORS) {
    process.stdout.write(`- Fetch ${indicator.code} (${indicator.label})... `);
    const result = await fetchIndicator(indicator.code);
    data[indicator.code] = result;

    let filled = 0;
    let total = 0;
    for (const country of COUNTRIES) {
      for (const year of YEARS) {
        total += 1;
        if (result[country.code][String(year)] !== null) filled += 1;
      }
    }
    console.log(`OK (${filled}/${total} data terisi)`);
  }

  const snapshot = {
    meta: {
      source: 'World Bank Open Data API (https://api.worldbank.org/v2)',
      fetchedAt: new Date().toISOString(),
      period: { start: START_YEAR, end: END_YEAR },
      note: 'EN.GHG.CO2.PC.CE.AR5 digunakan sebagai kode resmi aktif pengganti EN.ATM.CO2E.PC yang diarsipkan World Bank.',
    },
    countries: COUNTRIES,
    years: YEARS,
    indicators: INDICATORS,
    data,
  };

  await writeFile(OUTPUT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  console.log(`\nBerhasil menyimpan snapshot ke ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error('Gagal membuat fallback.json:', err);
  process.exit(1);
});
