/**
 * Skrip Interaktif Panduan HRMIS: Permohonan Keluar Negara
 * Menguruskan kalkulator tempoh permohonan, tab aliran HRMIS, dan senarai semak.
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'hrmis_keluar_negara_checklist_v1';
  const MS_PER_DAY = 24 * 60 * 60 * 1000;

  /* ========================================================================
     1. Kalkulator Tempoh Permohonan Kepada Ketua Jabatan
     ======================================================================== */
  const departureInput = document.getElementById('departure-date');
  const agencyRuleSelect = document.getElementById('agency-rule');
  const statusBanner = document.getElementById('calc-status-banner');
  const targetSubmitEl = document.getElementById('target-submit-date');
  const minSubmitEl = document.getElementById('min-submit-date');
  const daysRemainingEl = document.getElementById('days-remaining');

  function startOfToday() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function parseDateInput(value) {
    if (!value) return null;
    const parts = value.split('-').map(Number);
    if (parts.length !== 3) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function toInputDateString(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addDays(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  }

  function formatMalayDate(date) {
    return date.toLocaleDateString('ms-MY', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  function updateCalculator() {
    const depDate = parseDateInput(departureInput.value);
    if (!depDate) {
      statusBanner.textContent = 'Pilih tarikh perjalanan untuk melihat cadangan tarikh penghantaran.';
      statusBanner.className = 'calc-status-banner';
      targetSubmitEl.textContent = '-';
      minSubmitEl.textContent = '-';
      daysRemainingEl.textContent = '-';
      return;
    }

    const today = startOfToday();
    const ruleDays = Number(agencyRuleSelect.value) || 30;
    const targetSubmitDate = addDays(depDate, -ruleDays);
    const minSubmitDate = addDays(depDate, -14);
    const diffDays = Math.round((depDate - today) / MS_PER_DAY);

    targetSubmitEl.textContent = formatMalayDate(targetSubmitDate);
    minSubmitEl.textContent = formatMalayDate(minSubmitDate);

    if (diffDays < 0) {
      daysRemainingEl.textContent = 'Tarikh telah berlalu';
      statusBanner.textContent = 'Tarikh perjalanan yang dipilih sudah berlalu. Sila pilih tarikh akan datang.';
      statusBanner.className = 'calc-status-banner status-danger';
      return;
    }

    daysRemainingEl.textContent = `${diffDays} hari lagi`;

    if (diffDays >= ruleDays) {
      statusBanner.textContent = `Tempoh mencukupi. Mohon dalam HRMIS selewat-lewatnya pada ${formatMalayDate(targetSubmitDate)}.`;
      statusBanner.className = 'calc-status-banner status-ok';
    } else if (diffDays >= 14) {
      statusBanner.textContent = `Kurang daripada ${ruleDays} hari. Hantar segera hari ini (masih dalam had minimum 14 hari SPA Bil. 3/2012).`;
      statusBanner.className = 'calc-status-banner status-warn';
    } else {
      statusBanner.textContent = `Amaran: Kurang daripada 14 hari (${diffDays} hari lagi). Perlu sokongan/pertimbangan khas Ketua Jabatan atau sebab kecemasan.`;
      statusBanner.className = 'calc-status-banner status-danger';
    }
  }

  if (departureInput && agencyRuleSelect) {
    // Tetapkan tarikh lalai 35 hari dari hari ini sebagai contoh terus berfungsi
    const defaultDeparture = addDays(startOfToday(), 35);
    departureInput.value = toInputDateString(defaultDeparture);
    updateCalculator();

    departureInput.addEventListener('change', updateCalculator);
    agencyRuleSelect.addEventListener('change', updateCalculator);
  }

  /* ========================================================================
     2. Tab Pilihan Aliran Kerja HRMIS
     ======================================================================== */
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = `tab-${btn.dataset.tab}`;

      tabButtons.forEach((other) => {
        const isActive = other === btn;
        other.classList.toggle('active', isActive);
        other.setAttribute('aria-selected', String(isActive));
      });

      tabPanels.forEach((panel) => {
        const show = panel.id === targetId;
        panel.classList.toggle('active', show);
        panel.hidden = !show;
      });
    });
  });

  /* ========================================================================
     3. Senarai Semak Interaktif (Disimpan di localStorage)
     ======================================================================== */
  const checkboxes = document.querySelectorAll('#checklist-items input[type="checkbox"]');
  const progressBar = document.getElementById('checklist-progress');
  const checklistCount = document.getElementById('checklist-count');
  const resetBtn = document.getElementById('reset-checklist');

  function loadChecklistState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function saveChecklistState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Abaikan jika storan pelayar disekat
    }
  }

  function refreshChecklistUI() {
    const total = checkboxes.length;
    let done = 0;

    checkboxes.forEach((cb) => {
      const label = cb.closest('label');
      if (cb.checked) {
        done += 1;
      }
      if (label) {
        label.classList.toggle('is-checked', cb.checked);
      }
    });

    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    if (progressBar) progressBar.style.width = `${pct}%`;
    if (checklistCount) checklistCount.textContent = `${done} daripada ${total} item selesai (${pct}%)`;
  }

  if (checkboxes.length > 0) {
    const saved = loadChecklistState();
    checkboxes.forEach((cb) => {
      const key = cb.dataset.check;
      if (key && saved[key]) {
        cb.checked = true;
      }

      cb.addEventListener('change', () => {
        const current = loadChecklistState();
        if (key) {
          current[key] = cb.checked;
          saveChecklistState(current);
        }
        refreshChecklistUI();
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        checkboxes.forEach((cb) => {
          cb.checked = false;
        });
        saveChecklistState({});
        refreshChecklistUI();
      });
    }

    refreshChecklistUI();
  }
})();
