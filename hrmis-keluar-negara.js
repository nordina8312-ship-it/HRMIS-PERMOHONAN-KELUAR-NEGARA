document.addEventListener("DOMContentLoaded", () => {
  /* ---------------- Navigation & Print ---------------- */
  const navToggle = document.getElementById("navToggle");
  const mainNav = document.getElementById("mainNav");
  const printBtn = document.getElementById("printBtn");

  if (navToggle && mainNav) {
    navToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  if (printBtn) {
    printBtn.addEventListener("click", () => window.print());
  }

  /* ---------------- Top Category Tabs ---------------- */
  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  function activateTab(tabKey) {
    tabButtons.forEach((btn) => {
      const isActive = btn.dataset.tab === tabKey;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    tabPanels.forEach((panel) => {
      const isMatch = panel.id === `panel-${tabKey}`;
      panel.classList.toggle("active", isMatch);
      panel.hidden = !isMatch;
    });
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.tab));
  });

  /* ---------------- HRMIS Form Subtabs ---------------- */
  const subtabButtons = document.querySelectorAll(".subtab-btn");
  const subtabPanels = document.querySelectorAll(".subtab-panel");

  function activateSubtab(key) {
    subtabButtons.forEach((btn) => {
      const isActive = btn.dataset.subtab === key;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    subtabPanels.forEach((panel) => {
      const isMatch = panel.id === `subtab-${key}`;
      panel.classList.toggle("active", isMatch);
      panel.hidden = !isMatch;
    });
  }

  subtabButtons.forEach((btn) => {
    btn.addEventListener("click", () => activateSubtab(btn.dataset.subtab));
  });

  /* ---------------- Calculator / Wizard Mode Switch ---------------- */
  const modeButtons = document.querySelectorAll(".mode-btn");
  const modeDeadline = document.getElementById("modeDeadline");
  const modeWizard = document.getElementById("modeWizard");

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mode;
      modeButtons.forEach((b) => {
        const active = b.dataset.mode === mode;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      modeDeadline.hidden = mode !== "deadline";
      modeWizard.hidden = mode !== "wizard";
    });
  });

  /* ---------------- Date Helpers ---------------- */
  const DAY_NAMES_MS = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
  const MONTH_NAMES_MS = [
    "Januari", "Februari", "Mac", "April", "Mei", "Jun",
    "Julai", "Ogos", "September", "Oktober", "November", "Disember"
  ];

  function parseLocalDate(isoStr) {
    const parts = isoStr.split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function formatDateMs(dateObj) {
    return `${DAY_NAMES_MS[dateObj.getDay()]}, ${dateObj.getDate()} ${MONTH_NAMES_MS[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
  }

  function isWeekend(dateObj, pattern) {
    const day = dateObj.getDay();
    if (pattern === "fri_sat") {
      return day === 5 || day === 6;
    }
    return day === 0 || day === 6;
  }

  function subtractWorkingDays(startDate, workingDaysNeeded, weekendPattern) {
    const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    let remaining = workingDaysNeeded;
    while (remaining > 0) {
      cursor.setDate(cursor.getDate() - 1);
      if (!isWeekend(cursor, weekendPattern)) {
        remaining -= 1;
      }
    }
    return cursor;
  }

  function getTodayLocal() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  /* ---------------- Mode 1: Kalkulator Tarikh Akhir ---------------- */
  const deadlineCalcForm = document.getElementById("deadlineCalcForm");
  const deadlineResultPanel = document.getElementById("deadlineResultPanel");
  const resetDeadlineBtn = document.getElementById("resetDeadlineBtn");

  // Default travel date = 25 days from today so default calculation is always realistic
  const defaultTravelDate = getTodayLocal();
  defaultTravelDate.setDate(defaultTravelDate.getDate() + 28);
  const defaultIso = `${defaultTravelDate.getFullYear()}-${String(defaultTravelDate.getMonth() + 1).padStart(2, "0")}-${String(defaultTravelDate.getDate()).padStart(2, "0")}`;
  document.getElementById("travelStartDate").value = defaultIso;

  function runDeadlineCalculation() {
    const travelStr = document.getElementById("travelStartDate").value;
    const policyVal = document.getElementById("agencyPolicy").value;
    const weekendPattern = document.getElementById("weekendPattern").value;
    const publicHolidaysCount = Math.min(15, Math.max(0, Number(document.getElementById("publicHolidaysCount").value) || 0));
    const hasWorkingDays = document.getElementById("hasWorkingDays").value === "ya";

    const travelDate = parseLocalDate(travelStr);
    if (!travelDate) {
      deadlineResultPanel.innerHTML = `
        <div class="status-banner ineligible">
          <span class="status-kicker">Ralat Input</span>
          <span class="status-title">Sila pilih tarikh mula perjalanan yang sah.</span>
        </div>`;
      return;
    }

    const today = getTodayLocal();
    const diffToTravelDays = Math.round((travelDate - today) / (1000 * 60 * 60 * 24));

    let deadlineDate;
    let policyLabel;

    if (policyVal === "30_cal") {
      deadlineDate = new Date(travelDate.getFullYear(), travelDate.getMonth(), travelDate.getDate() - 30);
      policyLabel = "30 Hari Kalendar (1 Bulan Awal)";
    } else {
      const baseWorkingDays = Number(policyVal) || 14;
      const totalShiftWorkingDays = baseWorkingDays + publicHolidaysCount;
      deadlineDate = subtractWorkingDays(travelDate, totalShiftWorkingDays, weekendPattern);
      policyLabel = `${baseWorkingDays} Hari Bekerja${publicHolidaysCount > 0 ? ` (+ ${publicHolidaysCount} cuti umum)` : ""}`;
    }

    // Cadangan tarikh mohon Cuti Rehat (3 hari bekerja lebih awal supaya sempat lulus)
    const suggestedLeaveDate = hasWorkingDays
      ? subtractWorkingDays(deadlineDate, 3, weekendPattern)
      : null;

    const daysUntilDeadline = Math.round((deadlineDate - today) / (1000 * 60 * 60 * 24));

    let statusClass = "eligible";
    let statusTitle = `Masih Sempat — Hantar Sebelum ${formatDateMs(deadlineDate)}`;
    const notes = [];

    if (diffToTravelDays <= 0) {
      statusClass = "ineligible";
      statusTitle = "Tarikh Perjalanan Telah Berlalu atau Hari Ini";
      notes.push("Permohonan perjalanan ke luar negara tidak boleh dihantar selepas tarikh perjalanan bermula.");
    } else if (daysUntilDeadline < 0) {
      statusClass = "conditional";
      statusTitle = "Melepasi Tempoh Sasaran Agensi — Semak Segera Dengan Unit HR";
      notes.push(`Tarikh akhir mengikut polisi pilihan (${policyLabel}) ialah <strong>${formatDateMs(deadlineDate)}</strong>, iaitu <strong>${Math.abs(daysUntilDeadline)} hari telah berlalu</strong>.`);
      notes.push("Jika masih sekurang-kurangnya <strong>7 hari bekerja</strong> sebelum bertolak, anda masih memenuhi had asas <strong>Pekeliling Am Bil. 2/2026</strong>; jika kurang daripada 7 hari bekerja, mohon pertimbangan segera Ketua Jabatan berserta justifikasi.");
    } else if (daysUntilDeadline <= 3) {
      statusClass = "conditional";
      statusTitle = `Segera Hantar Dalam Masa ${daysUntilDeadline === 0 ? "Hari Ini" : `${daysUntilDeadline} Hari Lagi`}`;
      notes.push(`Anda hanya mempunyai <strong>${daysUntilDeadline} hari kalendar</strong> sebelum tarikh akhir <strong>${formatDateMs(deadlineDate)}</strong>.`);
    } else {
      notes.push(`Anda mempunyai <strong>${daysUntilDeadline} hari kalendar</strong> dari hari ini untuk melengkapkan dokumen sokongan dan menghantar di HRMIS.`);
    }

    if (hasWorkingDays && suggestedLeaveDate) {
      notes.push(`<strong>Tindakan Cuti Rehat:</strong> Kerana perjalanan melibatkan hari bekerja, mohon dan dapatkan kelulusan Cuti Rehat di HRMIS selewat-lewatnya sekitar <strong>${formatDateMs(suggestedLeaveDate)}</strong> sebelum mengisi modul keluar negara.`);
    } else {
      notes.push("<strong>Cuti Rehat:</strong> Tidak perlu mohon Cuti Rehat kerana perjalanan melibatkan hujung minggu / cuti umum sahaja, namun permohonan keluar negara di HRMIS tetap wajib.");
    }

    notes.push("Pastikan semua lampiran (salinan pasport, jadual penerbangan & polisi insurans) siap diimbas sebelum menghantar kepada Ketua Jabatan.");

    deadlineResultPanel.innerHTML = `
      <div class="status-banner ${statusClass}">
        <span class="status-kicker">Kiraan Garis Masa Permohonan (${policyLabel})</span>
        <span class="status-title">${statusTitle}</span>
      </div>

      <div class="metrics-grid">
        <div class="metric-tile">
          <span>Tarikh Akhir Hantar HRMIS</span>
          <strong style="font-size:1.02rem; color:var(--navy-900);">${formatDateMs(deadlineDate)}</strong>
          <small style="color:var(--slate-500)">Kepada Penyokong / Ketua Jabatan</small>
        </div>
        <div class="metric-tile">
          <span>Baki Masa Dari Hari Ini</span>
          <strong style="color:${daysUntilDeadline < 0 ? "var(--red-700)" : "var(--emerald-700)"};">${daysUntilDeadline >= 0 ? `${daysUntilDeadline} hari` : `Lewat ${Math.abs(daysUntilDeadline)} hari`}</strong>
          <small style="color:var(--slate-500)">Tarikh bertolak: ${diffToTravelDays} hari lagi</small>
        </div>
      </div>

      ${suggestedLeaveDate ? `
      <div class="metric-tile">
        <span>Cadangan Tarikh Mohon Cuti Rehat (3 Hari Bekerja Lebih Awal)</span>
        <strong style="font-size:1rem;">${formatDateMs(suggestedLeaveDate)}</strong>
      </div>` : ""}

      <div>
        <h4 style="font-size:0.92rem; margin-bottom:0.45rem;">Panduan Tindakan Pegawai:</h4>
        <ul class="result-notes">
          ${notes.map((n) => `<li>${n}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  deadlineCalcForm.addEventListener("submit", (e) => {
    e.preventDefault();
    runDeadlineCalculation();
  });

  deadlineCalcForm.querySelectorAll("input, select").forEach((el) => {
    el.addEventListener("input", runDeadlineCalculation);
    el.addEventListener("change", runDeadlineCalculation);
  });

  resetDeadlineBtn.addEventListener("click", () => {
    document.getElementById("travelStartDate").value = defaultIso;
    document.getElementById("agencyPolicy").value = "14";
    document.getElementById("weekendPattern").value = "sat_sun";
    document.getElementById("publicHolidaysCount").value = 0;
    document.getElementById("hasWorkingDays").value = "ya";
    runDeadlineCalculation();
  });

  /* ---------------- Mode 2: Wizard Semakan Laluan HRMIS ---------------- */
  const hrmisWizardForm = document.getElementById("hrmisWizardForm");
  const wizPurpose = document.getElementById("wizPurpose");
  const wizWorkdayGroup = document.getElementById("wizWorkdayGroup");
  const wizWorkdays = document.getElementById("wizWorkdays");
  const wizLeaveStatusGroup = document.getElementById("wizLeaveStatusGroup");
  const wizCountryGroup = document.getElementById("wizCountryGroup");
  const wizInsuranceDaysGroup = document.getElementById("wizInsuranceDaysGroup");
  const wizardResultPanel = document.getElementById("wizardResultPanel");

  function syncWizardFields() {
    const purpose = wizPurpose.value;
    const isRasmi = purpose === "rasmi";
    const isWorking = wizWorkdays.value === "ya";

    wizWorkdayGroup.hidden = isRasmi;
    wizLeaveStatusGroup.hidden = isRasmi || !isWorking;
    wizCountryGroup.hidden = isRasmi;
    wizInsuranceDaysGroup.hidden = isRasmi;
  }

  function runWizardCheck() {
    const purpose = wizPurpose.value;
    const isWorking = wizWorkdays.value === "ya";
    const leaveApproved = document.getElementById("wizLeaveApproved").value;
    const countryType = document.getElementById("wizCountryType").value;
    const tripDays = Math.max(1, Number(document.getElementById("wizTripDays").value) || 1);

    let statusClass = "eligible";
    let statusTitle = "Sedia Untuk Memohon Melalui HRMIS 2.0";
    let menuPath = "Pengurusan Saraan, Faedah dan Ganjaran > Kemudahan Lain > Permohonan Perjalanan ke Luar Negara Atas Urusan Persendirian";
    let categoryChoice = "Urusan Persendirian";
    let authority = "Ketua Jabatan / Pegawai Pelulus";
    const notes = [];

    if (purpose === "rasmi") {
      statusClass = "conditional";
      statusTitle = "Gunakan Saluran Urusan Rasmi Agensi (Bukan Submodul Persendirian)";
      menuPath = "Saluran Rasmi Bahagian Pentadbiran / Sumber Manusia / Kewangan Jabatan";
      categoryChoice = "Perjalanan Tugas Rasmi Kerajaan";
      authority = "Ketua Jabatan / KSU / KSN / PM (Mengikut Gred & Dasar)";
      notes.push("Perjalanan atas tugas rasmi (mesyuarat, kursus, persidangan) tidak dipohon melalui submodul Urusan Persendirian di HRMIS.");
      notes.push("Sediakan surat jemputan/arahan rasmi, kertas kerja kelulusan, pasport rasmi (jika berkaitan), dan rujuk Unit Pentadbiran/Kewangan agensi.");
    } else {
      if (purpose === "kerap_sempadan") {
        categoryChoice = "Urusan Persendirian (Blanket Approval)";
        notes.push("Kategori <strong>Blanket Approval</strong> hanya sah untuk kekerapan berulang-alik ke <strong>Singapura, Thailand, atau Brunei</strong> (tempoh sah sehingga 1 tahun / 31 Disember). Jika sekadar melancong biasa, tukar kepada Urusan Persendirian Biasa.");
      } else {
        categoryChoice = "Urusan Persendirian (Biasa)";
      }

      if (countryType === "sekatan") {
        statusClass = "ineligible";
        statusTitle = "Tidak Dibenarkan — Negara Sekatan / Larangan KDN";
        notes.push("Perjalanan ke negara sekatan/larangan (seperti Israel dan Korea Utara) adalah dilarang kecuali dengan kebenaran khas pihak berkuasa berkaitan.");
      }

      if (isWorking && leaveApproved === "belum") {
        if (statusClass !== "ineligible") {
          statusClass = "conditional";
          statusTitle = "Luluskan Cuti Rehat Terlebih Dahulu Di HRMIS";
        }
        notes.push("Anda wajib memohon dan mendapatkan kelulusan <strong>Cuti Rehat</strong> (Submodul Pengurusan Cuti > Pemohon Cuti) sebelum mengisi permohonan perjalanan ke luar negara.");
      } else if (!isWorking) {
        notes.push("Perjalanan pada hari rehat mingguan / cuti umum sahaja tidak memerlukan permohonan Cuti Rehat, tetapi permohonan keluar negara di HRMIS tetap wajib.");
      } else {
        notes.push("Cuti Rehat telah diluluskan. Pastikan tarikh perjalanan yang diisi pada Bahagian II selari dengan tarikh Cuti Rehat anda.");
      }

      if (tripDays <= 31) {
        notes.push(`Tempoh perjalanan (${tripDays} hari) layak dipertimbangkan untuk tuntutan bayaran balik perlindungan insurans perjalanan di bawah <strong>MyPPSM SR.2.4.1</strong> (maksimum 31 hari, 1 kali setahun kalendar).`);
      } else {
        notes.push(`Tempoh perjalanan (${tripDays} hari) melebihi had maksimum <strong>31 hari</strong> di bawah kemudahan insurans Kerajaan (SR.2.4.1). Anda masih wajib mempunyai insurans perjalanan yang sah atas tanggungan sendiri bagi baki tempoh berkenaan.`);
      }

      notes.push("Kemukakan permohonan sekurang-kurangnya <strong>7 hari bekerja</strong> (PA Bil. 2/2026) atau <strong>14–21 hari bekerja</strong> lebih awal mengikut SOP dalaman jabatan anda.");
    }

    wizardResultPanel.innerHTML = `
      <div class="status-banner ${statusClass}">
        <span class="status-kicker">Keputusan Semakan Laluan HRMIS</span>
        <span class="status-title">${statusTitle}</span>
      </div>

      <div class="metrics-grid">
        <div class="metric-tile">
          <span>Kategori / Pilihan</span>
          <strong style="font-size:0.98rem;">${categoryChoice}</strong>
        </div>
        <div class="metric-tile">
          <span>Kuasa Melulus</span>
          <strong style="font-size:0.98rem;">${authority}</strong>
        </div>
      </div>

      <div class="metric-tile">
        <span>Laluan Menu / Saluran</span>
        <strong style="font-size:0.88rem; font-family:var(--font-mono); line-height:1.45;">${menuPath}</strong>
      </div>

      <div>
        <h4 style="font-size:0.92rem; margin-bottom:0.45rem;">Butiran &amp; Tindakan Seterusnya:</h4>
        <ul class="result-notes">
          ${notes.map((n) => `<li>${n}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  wizPurpose.addEventListener("change", () => {
    syncWizardFields();
    runWizardCheck();
  });

  wizWorkdays.addEventListener("change", () => {
    syncWizardFields();
    runWizardCheck();
  });

  hrmisWizardForm.addEventListener("submit", (e) => {
    e.preventDefault();
    runWizardCheck();
  });

  hrmisWizardForm.querySelectorAll("input, select").forEach((el) => {
    el.addEventListener("change", runWizardCheck);
    el.addEventListener("input", runWizardCheck);
  });

  /* ---------------- Interactive Checklist Counter ---------------- */
  const checklistInputs = document.querySelectorAll(".hrmis-chk");
  const checklistProgress = document.getElementById("checklistProgress");

  function updateChecklistProgress() {
    if (!checklistProgress) return;
    const total = checklistInputs.length;
    const checked = Array.from(checklistInputs).filter((c) => c.checked).length;
    checklistProgress.textContent = `${checked} / ${total} selesai`;
    checklistProgress.classList.toggle("all-done", checked === total && total > 0);
  }

  checklistInputs.forEach((chk) => {
    chk.addEventListener("change", updateChecklistProgress);
  });

  /* ---------------- Global Search ---------------- */
  const globalSearch = document.getElementById("globalSearch");
  const clearSearch = document.getElementById("clearSearch");
  const searchMeta = document.getElementById("searchMeta");
  const searchableBlocks = document.querySelectorAll(".searchable-block");

  function handleSearch() {
    const query = globalSearch.value.trim().toLowerCase();
    clearSearch.hidden = query.length === 0;

    if (!query) {
      searchableBlocks.forEach((el) => {
        el.classList.remove("search-hidden", "search-match");
      });
      searchMeta.textContent = "Menunjukkan semua bahagian panduan HRMIS";
      return;
    }

    let matchCount = 0;
    let firstMatchingTab = null;

    searchableBlocks.forEach((el) => {
      const text = el.textContent.toLowerCase();
      const matched = text.includes(query);
      el.classList.toggle("search-match", matched);

      const parentPanel = el.closest(".tab-panel");
      if (parentPanel) {
        if (matched) {
          matchCount += 1;
          if (!firstMatchingTab) {
            firstMatchingTab = parentPanel.id.replace("panel-", "");
          }
        }
      } else {
        el.classList.toggle("search-hidden", !matched);
        if (matched) {
          matchCount += 1;
          if (el.tagName === "DETAILS") {
            el.open = true;
          }
        }
      }
    });

    if (firstMatchingTab) {
      activateTab(firstMatchingTab);
    }

    searchMeta.textContent =
      matchCount > 0
        ? `Ditemui ${matchCount} bahagian berkaitan "${globalSearch.value.trim()}"`
        : `Tiada padanan ditemui untuk "${globalSearch.value.trim()}"`;
  }

  globalSearch.addEventListener("input", handleSearch);
  clearSearch.addEventListener("click", () => {
    globalSearch.value = "";
    handleSearch();
    globalSearch.focus();
  });

  // Initial state render
  runDeadlineCalculation();
  syncWizardFields();
  runWizardCheck();
  updateChecklistProgress();
});
