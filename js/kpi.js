/**
 * Modul KPI & animasi count-up untuk Dashboard Indikator Pembangunan Dunia.
 * Menghitung ringkasan indikator pada tahun terpilih dan menangani nilai null sebagai "N/A".
 */

(function (global) {
  'use strict';

  const ANIMATION_DURATION_MS = 950;
  const activeFrames = new Map();
  const previousValues = new Map();

  function prefersReducedMotion() {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function formatLocale(value, decimals = 0) {
    return Number(value).toLocaleString('id-ID', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  function formatPopulation(value) {
    if (value >= 1e9) {
      return `${formatLocale(value / 1e9, 2)} M`;
    }
    if (value >= 1e6) {
      return `${formatLocale(value / 1e6, 1)} Jt`;
    }
    return formatLocale(value, 0);
  }

  function animateValue(elementId, targetValue, formatter) {
    const el = document.getElementById(elementId);
    if (!el) return;

    if (activeFrames.has(elementId)) {
      cancelAnimationFrame(activeFrames.get(elementId));
      activeFrames.delete(elementId);
    }

    if (targetValue === null || targetValue === undefined || Number.isNaN(targetValue)) {
      previousValues.delete(elementId);
      el.textContent = 'N/A';
      return;
    }

    if (prefersReducedMotion()) {
      previousValues.set(elementId, targetValue);
      el.textContent = formatter(targetValue);
      return;
    }

    const startValue = previousValues.has(elementId) ? previousValues.get(elementId) : 0;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / ANIMATION_DURATION_MS, 1);
      // Ease-out cubic agar transisi terasa halus
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue + (targetValue - startValue) * eased;

      el.textContent = formatter(current);

      if (progress < 1) {
        const frameId = requestAnimationFrame(step);
        activeFrames.set(elementId, frameId);
      } else {
        el.textContent = formatter(targetValue);
        previousValues.set(elementId, targetValue);
        activeFrames.delete(elementId);
      }
    }

    const frameId = requestAnimationFrame(step);
    activeFrames.set(elementId, frameId);
  }

  function collectValidValues(dataset, indicatorCode, year) {
    const yearKey = String(year);
    const indicatorData = dataset.data[indicatorCode] || {};
    const valid = [];

    for (const country of dataset.countries) {
      const value = indicatorData[country.code]?.[yearKey];
      if (typeof value === 'number' && !Number.isNaN(value)) {
        valid.push({ code: country.code, name: country.name, value });
      }
    }

    return valid;
  }

  function updateKPIs(dataset, year) {
    if (!dataset) return;

    document.querySelectorAll('[data-kpi-year]').forEach((node) => {
      node.textContent = String(year);
    });

    // 1. PDB per Kapita Tertinggi
    const gdpItems = collectValidValues(dataset, 'NY.GDP.PCAP.CD', year);
    const gdpSub = document.getElementById('kpi-gdp-sub');
    if (gdpItems.length > 0) {
      gdpItems.sort((a, b) => b.value - a.value);
      const top = gdpItems[0];
      const idn = gdpItems.find((i) => i.code === 'IDN');
      animateValue('kpi-gdp-value', top.value, (v) => `$${formatLocale(Math.round(v), 0)}`);
      if (gdpSub) {
        gdpSub.textContent = idn
          ? `${top.name} tertinggi · Indonesia $${formatLocale(Math.round(idn.value), 0)}`
          : `${top.name} (${gdpItems.length} negara terdata)`;
      }
    } else {
      animateValue('kpi-gdp-value', null, () => 'N/A');
      if (gdpSub) gdpSub.textContent = 'Data tidak tersedia untuk tahun ini';
    }

    // 2. Rata-rata Harapan Hidup
    const leItems = collectValidValues(dataset, 'SP.DYN.LE00.IN', year);
    const leSub = document.getElementById('kpi-le-sub');
    if (leItems.length > 0) {
      const avg = leItems.reduce((sum, i) => sum + i.value, 0) / leItems.length;
      leItems.sort((a, b) => b.value - a.value);
      const top = leItems[0];
      animateValue('kpi-le-value', avg, (v) => `${formatLocale(v, 1)} th`);
      if (leSub) {
        leSub.textContent = `Tertinggi: ${top.name} (${formatLocale(top.value, 1)} tahun)`;
      }
    } else {
      animateValue('kpi-le-value', null, () => 'N/A');
      if (leSub) leSub.textContent = 'Data tidak tersedia untuk tahun ini';
    }

    // 3. Total Populasi ASEAN
    const popItems = collectValidValues(dataset, 'SP.POP.TOTL', year);
    const popSub = document.getElementById('kpi-pop-sub');
    if (popItems.length > 0) {
      const total = popItems.reduce((sum, i) => sum + i.value, 0);
      popItems.sort((a, b) => b.value - a.value);
      const top = popItems[0];
      const share = total > 0 ? (top.value / total) * 100 : 0;
      animateValue('kpi-pop-value', total, formatPopulation);
      if (popSub) {
        popSub.textContent = `Terbesar: ${top.name} (${formatLocale(share, 1)}% dari ASEAN)`;
      }
    } else {
      animateValue('kpi-pop-value', null, () => 'N/A');
      if (popSub) popSub.textContent = 'Data tidak tersedia untuk tahun ini';
    }

    // 4. Rata-rata Emisi CO2 per Kapita
    const co2Items = collectValidValues(dataset, 'EN.GHG.CO2.PC.CE.AR5', year);
    const co2Sub = document.getElementById('kpi-co2-sub');
    if (co2Items.length > 0) {
      const avg = co2Items.reduce((sum, i) => sum + i.value, 0) / co2Items.length;
      co2Items.sort((a, b) => b.value - a.value);
      const top = co2Items[0];
      animateValue('kpi-co2-value', avg, (v) => `${formatLocale(v, 2)} t`);
      if (co2Sub) {
        co2Sub.textContent = `Tertinggi: ${top.name} (${formatLocale(top.value, 2)} ton CO2e)`;
      }
    } else {
      animateValue('kpi-co2-value', null, () => 'N/A');
      if (co2Sub) co2Sub.textContent = 'Data tidak tersedia untuk tahun ini';
    }
  }

  global.DashboardKPI = {
    updateKPIs,
  };
})(window);
