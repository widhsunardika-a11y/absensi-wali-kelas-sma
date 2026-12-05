// Logika Utama Aplikasi Absensi & Manajemen Izin Wali Kelas SMA

const STORAGE_KEY = "absensi_walikelas_sma_v1";

let appState = loadState();
let currentTab = "absensi";
let selectedDate = getTodayDateString();
let leaveFilterTab = "pending"; // 'pending' | 'approved' | 'all'
let pendingProofBase64 = "";
let pendingProofName = "";
let parentProofBase64 = "";
let parentProofName = "";

// --- STATE PERSISTENCE ---
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.students && parsed.attendance && parsed.settings) {
        return parsed;
      }
    }
  } catch (err) {
    console.error("Gagal membaca localStorage:", err);
  }
  const initial = buildInitialSampleData();
  saveState(initial);
  return initial;
}

function saveState(stateToSave = appState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
  } catch (err) {
    showToast("Penyimpanan penuh! Hapus beberapa lampiran foto lama.", "error");
  }
}

// --- DATE HELPERS (Timezone-Safe) ---
function parseDateLocal(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDateID(dateStr) {
  if (!dateStr) return "-";
  const date = parseDateLocal(dateStr);
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function formatShortDateID(dateStr) {
  if (!dateStr) return "-";
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

function enumerateDateRange(startStr, endStr) {
  const dates = [];
  let curr = parseDateLocal(startStr);
  const end = parseDateLocal(endStr);
  if (curr > end) return [startStr];
  while (curr <= end) {
    const y = curr.getFullYear();
    const m = String(curr.getMonth() + 1).padStart(2, "0");
    const d = String(curr.getDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${d}`);
    curr.setDate(curr.getDate() + 1);
  }
  return dates;
}

// --- INITIALIZATION ---
document.addEventListener("DOMContentLoaded", () => {
  const dateInput = document.getElementById("attendance-date");
  if (dateInput) dateInput.value = selectedDate;

  // Set default dates for leave modals
  const today = getTodayDateString();
  ["leave-start-date", "leave-end-date", "parent-start-date", "parent-end-date"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = today;
  });

  // Check URL hash for direct Parent Portal access (#form-ortu)
  if (window.location.hash === "#form-ortu") {
    switchTab("parent-portal");
  } else {
    switchTab("absensi");
  }

  window.addEventListener("hashchange", () => {
    if (window.location.hash === "#form-ortu") {
      switchTab("parent-portal");
    }
  });
});

// --- NAVIGATION ---
function switchTab(tabName) {
  currentTab = tabName;

  // Toggle views
  const views = ["absensi", "izin", "rekap", "siswa", "parent-portal"];
  views.forEach(v => {
    const el = document.getElementById(`view-${v}`);
    if (el) el.classList.toggle("hidden", v !== tabName);
  });

  // Toggle header nav buttons
  document.querySelectorAll(".nav-tab-btn").forEach(btn => {
    const isTarget = btn.dataset.tab === tabName;
    btn.classList.toggle("bg-indigo-600", isTarget);
    btn.classList.toggle("text-white", isTarget);
    btn.classList.toggle("shadow-sm", isTarget);
    btn.classList.toggle("text-slate-600", !isTarget);
    btn.classList.toggle("hover:bg-slate-100", !isTarget);
  });

  // Show/hide top navbar if in standalone Parent Portal mode
  const mainNav = document.getElementById("main-navbar");
  if (mainNav) {
    mainNav.classList.toggle("hidden", tabName === "parent-portal");
  }

  updateHeaderInfo();

  if (tabName === "absensi") renderAttendanceView();
  if (tabName === "izin") renderLeavesView();
  if (tabName === "rekap") renderRecapView();
  if (tabName === "siswa") renderStudentsView();
  if (tabName === "parent-portal") renderParentPortal();
}

function updateHeaderInfo() {
  const s = appState.settings;
  const badge = document.getElementById("header-class-badge");
  if (badge) {
    badge.textContent = `${s.className} • ${s.schoolName} (${s.academicYear})`;
  }

  const pendingCount = appState.leaves.filter(l => l.status === "pending").length;
  const navBadge = document.getElementById("pending-leave-badge");
  if (navBadge) {
    navBadge.textContent = pendingCount;
    navBadge.classList.toggle("hidden", pendingCount === 0);
  }
}

// --- ATTENDANCE VIEW LOGIC ---
function ensureDateInitialized(dateStr) {
  if (!appState.attendance[dateStr]) {
    appState.attendance[dateStr] = {};
  }
  appState.students.forEach(student => {
    if (!appState.attendance[dateStr][student.id]) {
      appState.attendance[dateStr][student.id] = {
        status: "H",
        note: "",
        leaveId: null
      };
    }
  });
}

function handleDateChange(newDate) {
  if (!newDate) return;
  selectedDate = newDate;
  renderAttendanceView();
}

function stepDate(days) {
  const d = parseDateLocal(selectedDate);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  selectedDate = `${y}-${m}-${day}`;
  const dateInput = document.getElementById("attendance-date");
  if (dateInput) dateInput.value = selectedDate;
  renderAttendanceView();
}

function setStudentStatus(studentId, status) {
  ensureDateInitialized(selectedDate);
  appState.attendance[selectedDate][studentId].status = status;
  saveState();
  renderAttendanceView();
}

function updateStudentNote(studentId, note) {
  ensureDateInitialized(selectedDate);
  appState.attendance[selectedDate][studentId].note = note;
  saveState();
}

function markAllPresent() {
  ensureDateInitialized(selectedDate);
  appState.students.forEach(s => {
    appState.attendance[selectedDate][s.id].status = "H";
    appState.attendance[selectedDate][s.id].note = "";
  });
  saveState();
  renderAttendanceView();
  showToast("Seluruh siswa ditandai Hadir (H) untuk tanggal ini.", "success");
}

function getStudentTotalAlpa(studentId) {
  let count = 0;
  Object.values(appState.attendance).forEach(dayRecord => {
    if (dayRecord[studentId] && dayRecord[studentId].status === "A") {
      count++;
    }
  });
  return count;
}

function renderAttendanceView() {
  ensureDateInitialized(selectedDate);
  const dayData = appState.attendance[selectedDate];
  const searchQuery = (document.getElementById("attendance-search")?.value || "").toLowerCase();
  const statusFilter = document.getElementById("attendance-filter-status")?.value || "ALL";

  document.getElementById("selected-date-label").textContent = formatDateID(selectedDate);

  // Calculate summary counts
  const counts = { H: 0, S: 0, I: 0, A: 0, D: 0 };
  appState.students.forEach(s => {
    const st = dayData[s.id]?.status || "H";
    if (counts[st] !== undefined) counts[st]++;
  });

  document.getElementById("count-H").textContent = counts.H;
  document.getElementById("count-S").textContent = counts.S;
  document.getElementById("count-I").textContent = counts.I;
  document.getElementById("count-A").textContent = counts.A;
  document.getElementById("count-D").textContent = counts.D;

  const tbody = document.getElementById("attendance-table-body");
  tbody.innerHTML = "";

  const filteredStudents = appState.students.filter(s => {
    const st = dayData[s.id]?.status || "H";
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery) ||
      s.nisn.toLowerCase().includes(searchQuery);
    const matchesStatus = statusFilter === "ALL" || st === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (filteredStudents.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="py-10 text-center text-slate-400">
          Tidak ada data siswa yang sesuai dengan filter.
        </td>
      </tr>`;
    return;
  }

  const statuses = [
    { code: "H", label: "Hadir", activeClass: "bg-emerald-600 text-white border-emerald-600 shadow-sm" },
    { code: "S", label: "Sakit", activeClass: "bg-amber-500 text-white border-amber-500 shadow-sm" },
    { code: "I", label: "Izin", activeClass: "bg-sky-600 text-white border-sky-600 shadow-sm" },
    { code: "A", label: "Alpa", activeClass: "bg-rose-600 text-white border-rose-600 shadow-sm" },
    { code: "D", label: "Dispen", activeClass: "bg-purple-600 text-white border-purple-600 shadow-sm" }
  ];

  filteredStudents.forEach((student, idx) => {
    const rec = dayData[student.id] || { status: "H", note: "" };
    const totalAlpa = getStudentTotalAlpa(student.id);
    const threshold = Number(appState.settings.alpaWarningThreshold) || 3;

    let alpaBadge = "";
    if (totalAlpa >= threshold) {
      alpaBadge = `<span class="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700" title="Total Alpa Semester Ini">⚠️ ${totalAlpa}x Alpa</span>`;
    } else if (totalAlpa === threshold - 1 && totalAlpa > 0) {
      alpaBadge = `<span class="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">${totalAlpa}x Alpa</span>`;
    }

    const buttonsHtml = statuses
      .map(st => {
        const isActive = rec.status === st.code;
        const baseClass = isActive
          ? st.activeClass
          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50";
        return `
          <button
            type="button"
            onclick="setStudentStatus('${student.id}', '${st.code}')"
            class="status-btn px-2.5 py-1.5 text-xs font-semibold rounded-lg border ${baseClass}"
            title="${st.label}">
            ${st.code}
          </button>`;
      })
      .join("");

    const waButtonHtml =
      rec.status === "A" || rec.status === "S" || rec.status === "I"
        ? `<button
            type="button"
            onclick="openWhatsAppParent('${student.id}', '${rec.status}')"
            class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition"
            title="Hubungi ${student.parentName} via WhatsApp">
            <i data-lucide="message-circle" class="w-3.5 h-3.5"></i>
            WA Ortu
          </button>`
        : `<span class="text-xs text-slate-300">-</span>`;

    const tr = document.createElement("tr");
    tr.className = "border-b border-slate-100 hover:bg-slate-50/70 transition";
    tr.innerHTML = `
      <td class="py-3 px-4 text-sm text-slate-500">${idx + 1}</td>
      <td class="py-3 px-4">
        <div class="font-semibold text-slate-800 text-sm flex items-center flex-wrap">
          ${escapeHtml(student.name)}
          ${alpaBadge}
        </div>
        <div class="text-xs text-slate-400">NISN: ${escapeHtml(student.nisn)} • ${student.gender === "L" ? "Laki-laki" : "Perempuan"}</div>
      </td>
      <td class="py-3 px-4">
        <div class="flex items-center gap-1.5 flex-wrap">
          ${buttonsHtml}
        </div>
      </td>
      <td class="py-3 px-4">
        <input
          type="text"
          value="${escapeHtml(rec.note || "")}"
          onchange="updateStudentNote('${student.id}', this.value)"
          placeholder="Catatan opsional..."
          class="w-full min-w-[160px] text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-500 bg-white"
        />
      </td>
      <td class="py-3 px-4 text-right whitespace-nowrap">
        ${waButtonHtml}
      </td>
    `;
    tbody.appendChild(tr);
  });

  lucide.createIcons();
}

// --- WHATSAPP GATEWAY-FREE LINK ---
function normalizePhoneID(phone) {
  let cleaned = (phone || "").replace(/[^0-9]/g, "");
  if (cleaned.startsWith("0")) {
    cleaned = "62" + cleaned.slice(1);
  } else if (cleaned.startsWith("8")) {
    cleaned = "62" + cleaned;
  }
  return cleaned;
}

function openWhatsAppParent(studentId, statusCode) {
  const student = appState.students.find(s => s.id === studentId);
  if (!student) return;

  const phone = normalizePhoneID(student.parentPhone);
  if (!phone) {
    showToast("Nomor WhatsApp orang tua belum diisi pada data siswa.", "error");
    return;
  }

  const tanggal = formatDateID(selectedDate);
  const wali = appState.settings.teacherName;
  const kelas = appState.settings.className;

  let text = "";
  if (statusCode === "A") {
    text = `Assalamualaikum Wr. Wb. ${student.parentName}, saya ${wali} (Wali Kelas ${kelas}). Menginformasikan bahwa pada hari ini (${tanggal}), ananda *${student.name}* tercatat *belum hadir di sekolah tanpa keterangan (Alpa)*. Mohon konfirmasinya Bapak/Ibu. Terima kasih.`;
  } else if (statusCode === "S") {
    text = `Assalamualaikum Wr. Wb. ${student.parentName}, saya ${wali} (Wali Kelas ${kelas}). Semoga ananda *${student.name}* lekas diberikan kesembuhan. Data izin sakit pada ${tanggal} sudah kami catat di absensi kelas.`;
  } else {
    text = `Assalamualaikum Wr. Wb. ${student.parentName}, saya ${wali} (Wali Kelas ${kelas}). Mengonfirmasi bahwa keterangan izin ananda *${student.name}* pada ${tanggal} telah kami terima dan catat. Terima kasih.`;
  }

  const url = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank");
}

// --- LEAVES & SICK MANAGEMENT ---
function setLeaveFilterTab(tab) {
  leaveFilterTab = tab;
  document.querySelectorAll(".leave-subtab").forEach(btn => {
    const active = btn.dataset.subtab === tab;
    btn.classList.toggle("border-indigo-600", active);
    btn.classList.toggle("text-indigo-600", active);
    btn.classList.toggle("border-transparent", !active);
    btn.classList.toggle("text-slate-500", !active);
  });
  renderLeavesView();
}

function applyLeaveToAttendance(leave) {
  const dates = enumerateDateRange(leave.startDate, leave.endDate);
  dates.forEach(dateStr => {
    ensureDateInitialized(dateStr);
    appState.attendance[dateStr][leave.studentId] = {
      status: leave.type,
      note: leave.reason,
      leaveId: leave.id
    };
  });
}

function approveLeave(leaveId) {
  const leave = appState.leaves.find(l => l.id === leaveId);
  if (!leave) return;
  leave.status = "approved";
  applyLeaveToAttendance(leave);
  saveState();
  updateHeaderInfo();
  renderLeavesView();
  showToast("Pengajuan disetujui & otomatis mengisi absensi harian!", "success");
}

function rejectLeave(leaveId) {
  const leave = appState.leaves.find(l => l.id === leaveId);
  if (!leave) return;
  leave.status = "rejected";
  saveState();
  updateHeaderInfo();
  renderLeavesView();
  showToast("Pengajuan ditolak.", "info");
}

function deleteLeave(leaveId) {
  if (!confirm("Hapus catatan izin/sakit ini?")) return;
  appState.leaves = appState.leaves.filter(l => l.id !== leaveId);
  saveState();
  updateHeaderInfo();
  renderLeavesView();
  showToast("Catatan izin dihapus.", "info");
}

function renderLeavesView() {
  const pendingCount = appState.leaves.filter(l => l.status === "pending").length;
  const subBadge = document.getElementById("subtab-pending-count");
  if (subBadge) {
    subBadge.textContent = pendingCount;
    subBadge.classList.toggle("hidden", pendingCount === 0);
  }

  const listEl = document.getElementById("leaves-list-container");
  listEl.innerHTML = "";

  const filtered = appState.leaves
    .filter(l => {
      if (leaveFilterTab === "pending") return l.status === "pending";
      if (leaveFilterTab === "approved") return l.status === "approved";
      return true;
    })
    .slice()
    .reverse();

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div class="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400">
        Belum ada data pengajuan izin/sakit pada kategori ini.
      </div>`;
    return;
  }

  filtered.forEach(leave => {
    const student = appState.students.find(s => s.id === leave.studentId);
    const studentName = student ? student.name : "Siswa Dihapus";
    const typeBadge =
      leave.type === "S"
        ? `<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">Sakit (S)</span>`
        : `<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800">Izin (I)</span>`;

    let statusBadge = "";
    if (leave.status === "pending") {
      statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">Menunggu Konfirmasi</span>`;
    } else if (leave.status === "approved") {
      statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">Disetujui & Tercatat</span>`;
    } else {
      statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-600">Ditolak</span>`;
    }

    const dateRangeText =
      leave.startDate === leave.endDate
        ? formatDateID(leave.startDate)
        : `${formatShortDateID(leave.startDate)} s.d. ${formatShortDateID(leave.endDate)}`;

    const proofBtn = leave.proofImage
      ? `<button onclick="previewProofImage('${leave.id}')" class="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-2.5 py-1.5 rounded-lg">
          <i data-lucide="image" class="w-3.5 h-3.5"></i> Lihat Bukti Surat
        </button>`
      : leave.proofName
      ? `<span class="inline-flex items-center gap-1 text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
          <i data-lucide="file-check" class="w-3.5 h-3.5"></i> ${escapeHtml(leave.proofName)}
        </span>`
      : `<span class="text-xs text-slate-400 italic">Tanpa lampiran foto</span>`;

    const actionsHtml =
      leave.status === "pending"
        ? `<div class="flex items-center gap-2">
            <button onclick="approveLeave('${leave.id}')" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition">
              <i data-lucide="check" class="w-3.5 h-3.5"></i> Setujui
            </button>
            <button onclick="rejectLeave('${leave.id}')" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition">
              Tolak
            </button>
          </div>`
        : `<button onclick="deleteLeave('${leave.id}')" class="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg" title="Hapus">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>`;

    const card = document.createElement("div");
    card.className = "bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4";
    card.innerHTML = `
      <div class="space-y-1.5">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="font-bold text-slate-800 text-base">${escapeHtml(studentName)}</span>
          ${typeBadge}
          ${statusBadge}
        </div>
        <div class="text-xs text-slate-500 flex items-center gap-3 flex-wrap">
          <span class="inline-flex items-center gap-1"><i data-lucide="calendar" class="w-3.5 h-3.5"></i> ${dateRangeText}</span>
          <span>•</span>
          <span>Sumber: <strong>${escapeHtml(leave.submittedBy)}</strong></span>
        </div>
        <p class="text-sm text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100">${escapeHtml(leave.reason)}</p>
        <div class="pt-1">${proofBtn}</div>
      </div>
      <div class="flex sm:flex-col items-end justify-between gap-2 shrink-0">
        ${actionsHtml}
      </div>
    `;
    listEl.appendChild(card);
  });

  lucide.createIcons();
}

// --- MODAL ADD LEAVE (WALI KELAS) ---
function openAddLeaveModal() {
  const select = document.getElementById("leave-student-select");
  select.innerHTML = appState.students
    .map(s => `<option value="${s.id}">${escapeHtml(s.name)} (${s.nisn})</option>`)
    .join("");

  const today = getTodayDateString();
  document.getElementById("leave-start-date").value = today;
  document.getElementById("leave-end-date").value = today;
  document.getElementById("leave-reason").value = "";
  document.getElementById("leave-proof-input").value = "";
  pendingProofBase64 = "";
  pendingProofName = "";
  document.getElementById("leave-proof-preview").classList.add("hidden");

  document.getElementById("modal-add-leave").classList.remove("hidden");
}

function closeAddLeaveModal() {
  document.getElementById("modal-add-leave").classList.add("hidden");
}

function compressImageFile(file, callback) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const img = new Image();
    img.onload = () => {
      const maxW = 800;
      let w = img.width;
      let h = img.height;
      if (w > maxW) {
        h = Math.round((h * maxW) / w);
        w = maxW;
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
      callback(dataUrl, file.name);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function handleLeaveProofUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  compressImageFile(file, (dataUrl, name) => {
    pendingProofBase64 = dataUrl;
    pendingProofName = name;
    const prev = document.getElementById("leave-proof-preview");
    prev.src = dataUrl;
    prev.classList.remove("hidden");
  });
}

function submitNewLeave(event) {
  event.preventDefault();
  const studentId = document.getElementById("leave-student-select").value;
  const type = document.querySelector('input[name="leave-type"]:checked').value;
  const startDate = document.getElementById("leave-start-date").value;
  const endDate = document.getElementById("leave-end-date").value || startDate;
  const reason = document.getElementById("leave-reason").value.trim();

  if (!studentId || !startDate || !reason) {
    showToast("Lengkapi nama siswa, tanggal, dan keterangan.", "error");
    return;
  }

  const newLeave = {
    id: "LV-" + Date.now(),
    studentId,
    type,
    startDate,
    endDate: endDate < startDate ? startDate : endDate,
    reason,
    proofImage: pendingProofBase64,
    proofName: pendingProofName,
    status: "approved",
    submittedBy: "Wali Kelas",
    createdAt: getTodayDateString()
  };

  appState.leaves.push(newLeave);
  applyLeaveToAttendance(newLeave);
  saveState();
  closeAddLeaveModal();
  renderLeavesView();
  showToast("Izin/Sakit berhasil disimpan & langsung terisi ke absensi!", "success");
}

function previewProofImage(leaveId) {
  const leave = appState.leaves.find(l => l.id === leaveId);
  if (!leave || !leave.proofImage) return;
  document.getElementById("modal-proof-img").src = leave.proofImage;
  document.getElementById("modal-proof-caption").textContent = `${leave.reason} (${formatShortDateID(leave.startDate)})`;
  document.getElementById("modal-view-proof").classList.remove("hidden");
}

function closeProofModal() {
  document.getElementById("modal-view-proof").classList.add("hidden");
}

// --- PARENT PUBLIC FORM PORTAL (#form-ortu) ---
function renderParentPortal() {
  const s = appState.settings;
  document.getElementById("parent-portal-subtitle").textContent = `${s.className} • ${s.schoolName}`;

  const select = document.getElementById("parent-student-select");
  select.innerHTML = `<option value="">-- Pilih Nama Putra/Putri Anda --</option>` +
    appState.students
      .map(st => `<option value="${st.id}">${escapeHtml(st.name)} (NISN: ${st.nisn})</option>`)
      .join("");
}

function handleParentProofUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  compressImageFile(file, (dataUrl, name) => {
    parentProofBase64 = dataUrl;
    parentProofName = name;
    const prev = document.getElementById("parent-proof-preview");
    prev.src = dataUrl;
    prev.classList.remove("hidden");
  });
}

function submitParentLeaveForm(event) {
  event.preventDefault();
  const studentId = document.getElementById("parent-student-select").value;
  const senderName = document.getElementById("parent-sender-name").value.trim();
  const type = document.querySelector('input[name="parent-leave-type"]:checked').value;
  const startDate = document.getElementById("parent-start-date").value;
  const endDate = document.getElementById("parent-end-date").value || startDate;
  const reason = document.getElementById("parent-reason").value.trim();

  if (!studentId || !senderName || !startDate || !reason) {
    showToast("Mohon lengkapi semua kolom yang wajib diisi.", "error");
    return;
  }

  const newLeave = {
    id: "LV-" + Date.now(),
    studentId,
    type,
    startDate,
    endDate: endDate < startDate ? startDate : endDate,
    reason,
    proofImage: parentProofBase64,
    proofName: parentProofName,
    status: "pending",
    submittedBy: `Orang Tua (${senderName})`,
    createdAt: getTodayDateString()
  };

  appState.leaves.push(newLeave);
  saveState();
  updateHeaderInfo();

  event.target.reset();
  parentProofBase64 = "";
  parentProofName = "";
  document.getElementById("parent-proof-preview").classList.add("hidden");
  document.getElementById("parent-success-banner").classList.remove("hidden");
  showToast("Pengajuan berhasil dikirim ke Wali Kelas!", "success");
}

function copyParentPortalLink() {
  const baseUrl = window.location.href.split("#")[0];
  const fullLink = `${baseUrl}#form-ortu`;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(fullLink);
    showToast("Tautan Form Izin Orang Tua berhasil disalin!", "success");
  } else {
    prompt("Salin tautan berikut untuk grup WhatsApp Orang Tua:", fullLink);
  }
}

// --- RECAP & E-RAPOR EXPORT ---
function populateMonthFilter() {
  const select = document.getElementById("recap-month-filter");
  const currentVal = select.value;
  const monthsSet = new Set();

  Object.keys(appState.attendance).forEach(dateStr => {
    monthsSet.add(dateStr.slice(0, 7)); // YYYY-MM
  });
  monthsSet.add(getTodayDateString().slice(0, 7));

  const sortedMonths = Array.from(monthsSet).sort().reverse();
  const monthNames = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  select.innerHTML = `<option value="ALL">Semua Bulan (Rekap Semester)</option>` +
    sortedMonths.map(ym => {
      const [y, m] = ym.split("-");
      return `<option value="${ym}">${monthNames[Number(m) - 1]} ${y}</option>`;
    }).join("");

  if (currentVal && Array.from(select.options).some(o => o.value === currentVal)) {
    select.value = currentVal;
  }
}

function computeRecapRows() {
  const monthFilter = document.getElementById("recap-month-filter")?.value || "ALL";
  const matchingDates = Object.keys(appState.attendance).filter(dateStr => {
    if (monthFilter === "ALL") return true;
    return dateStr.startsWith(monthFilter);
  });

  return appState.students.map((student, index) => {
    let H = 0, S = 0, I = 0, A = 0, D = 0;
    matchingDates.forEach(dateStr => {
      const rec = appState.attendance[dateStr]?.[student.id];
      if (!rec) return;
      if (rec.status === "H") H++;
      else if (rec.status === "S") S++;
      else if (rec.status === "I") I++;
      else if (rec.status === "A") A++;
      else if (rec.status === "D") D++;
    });

    const effectivePresent = H + D;
    const totalDays = H + S + I + A + D;
    const pct = totalDays > 0 ? Math.round((effectivePresent / totalDays) * 100) : 100;

    return {
      no: index + 1,
      nisn: student.nisn,
      name: student.name,
      gender: student.gender,
      H, S, I, A, D,
      totalDays,
      pct
    };
  });
}

function renderRecapView() {
  populateMonthFilter();
  const s = appState.settings;
  const rows = computeRecapRows();

  // Print Header Info
  document.getElementById("print-school-name").textContent = s.schoolName.toUpperCase();
  document.getElementById("print-meta-info").textContent = `Kelas: ${s.className} | Tahun Ajaran: ${s.academicYear} | Semester: ${s.semester}`;
  document.getElementById("print-teacher-name").textContent = s.teacherName;
  document.getElementById("print-teacher-nip").textContent = `NIP. ${s.teacherNip}`;
  document.getElementById("print-date-today").textContent = formatDateID(getTodayDateString());

  const tbody = document.getElementById("recap-table-body");
  tbody.innerHTML = "";

  rows.forEach(r => {
    const pctClass =
      r.pct < 85 ? "text-rose-600 font-bold" : r.pct < 95 ? "text-amber-600 font-semibold" : "text-emerald-600 font-semibold";

    const tr = document.createElement("tr");
    tr.className = "border-b border-slate-100 hover:bg-slate-50";
    tr.innerHTML = `
      <td class="py-2.5 px-3 text-center text-sm text-slate-600">${r.no}</td>
      <td class="py-2.5 px-3 text-sm text-slate-500 font-mono">${escapeHtml(r.nisn)}</td>
      <td class="py-2.5 px-3 text-sm font-semibold text-slate-800">${escapeHtml(r.name)}</td>
      <td class="py-2.5 px-3 text-center text-sm text-slate-600">${r.gender}</td>
      <td class="py-2.5 px-3 text-center text-sm font-medium text-emerald-700 bg-emerald-50/40">${r.H}</td>
      <td class="py-2.5 px-3 text-center text-sm font-medium text-amber-700 bg-amber-50/40">${r.S}</td>
      <td class="py-2.5 px-3 text-center text-sm font-medium text-sky-700 bg-sky-50/40">${r.I}</td>
      <td class="py-2.5 px-3 text-center text-sm font-bold text-rose-700 bg-rose-50/40">${r.A}</td>
      <td class="py-2.5 px-3 text-center text-sm font-medium text-purple-700 bg-purple-50/40">${r.D}</td>
      <td class="py-2.5 px-3 text-center text-sm ${pctClass}">${r.pct}%</td>
    `;
    tbody.appendChild(tr);
  });
}

function exportRecapExcel() {
  if (typeof XLSX === "undefined") {
    showToast("Library Excel belum termuat. Periksa koneksi internet.", "error");
    return;
  }
  const s = appState.settings;
  const rows = computeRecapRows();
  const sheetData = rows.map(r => ({
    "No": r.no,
    "NISN": r.nisn,
    "Nama Siswa": r.name,
    "L/P": r.gender,
    "Hadir (H)": r.H,
    "Sakit (S)": r.S,
    "Izin (I)": r.I,
    "Alpa (A)": r.A,
    "Dispensasi (D)": r.D,
    "Persentase Kehadiran (%)": r.pct
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sheetData);
  ws["!cols"] = [
    { wch: 5 }, { wch: 14 }, { wch: 30 }, { wch: 6 },
    { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 14 }, { wch: 22 }
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Rekap Absensi");
  const safeClass = s.className.replace(/[^a-zA-Z0-9]/g, "_");
  XLSX.writeFile(wb, `Rekap_Absensi_${safeClass}_${s.semester}.xlsx`);
  showToast("File Excel (.xlsx) siap e-Rapor berhasil diunduh!", "success");
}

// --- STUDENTS & CLASS SETTINGS MANAGEMENT ---
function renderStudentsView() {
  const s = appState.settings;
  document.getElementById("set-school-name").value = s.schoolName;
  document.getElementById("set-class-name").value = s.className;
  document.getElementById("set-academic-year").value = s.academicYear;
  document.getElementById("set-semester").value = s.semester;
  document.getElementById("set-teacher-name").value = s.teacherName;
  document.getElementById("set-teacher-nip").value = s.teacherNip;
  document.getElementById("set-alpa-threshold").value = s.alpaWarningThreshold;

  const tbody = document.getElementById("students-table-body");
  tbody.innerHTML = "";

  appState.students.forEach((st, idx) => {
    const tr = document.createElement("tr");
    tr.className = "border-b border-slate-100 hover:bg-slate-50";
    tr.innerHTML = `
      <td class="py-2.5 px-3 text-sm text-slate-500">${idx + 1}</td>
      <td class="py-2.5 px-3 text-sm font-mono text-slate-600">${escapeHtml(st.nisn)}</td>
      <td class="py-2.5 px-3 text-sm font-semibold text-slate-800">${escapeHtml(st.name)}</td>
      <td class="py-2.5 px-3 text-sm text-center text-slate-600">${st.gender}</td>
      <td class="py-2.5 px-3 text-sm text-slate-700">${escapeHtml(st.parentName)}</td>
      <td class="py-2.5 px-3 text-sm font-mono text-slate-600">${escapeHtml(st.parentPhone)}</td>
      <td class="py-2.5 px-3 text-right whitespace-nowrap">
        <button onclick="openEditStudentModal('${st.id}')" class="text-indigo-600 hover:text-indigo-800 p-1" title="Ubah">
          <i data-lucide="edit-3" class="w-4 h-4"></i>
        </button>
        <button onclick="deleteStudent('${st.id}')" class="text-rose-600 hover:text-rose-800 p-1 ml-1" title="Hapus">
          <i data-lucide="trash-2" class="w-4 h-4"></i>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  lucide.createIcons();
}

function saveClassSettings(event) {
  event.preventDefault();
  appState.settings = {
    schoolName: document.getElementById("set-school-name").value.trim(),
    className: document.getElementById("set-class-name").value.trim(),
    academicYear: document.getElementById("set-academic-year").value.trim(),
    semester: document.getElementById("set-semester").value,
    teacherName: document.getElementById("set-teacher-name").value.trim(),
    teacherNip: document.getElementById("set-teacher-nip").value.trim(),
    alpaWarningThreshold: Number(document.getElementById("set-alpa-threshold").value) || 3
  };
  saveState();
  updateHeaderInfo();
  showToast("Pengaturan kelas & wali kelas disimpan!", "success");
}

function openAddStudentModal() {
  document.getElementById("student-modal-title").textContent = "Tambah Siswa Baru";
  document.getElementById("edit-student-id").value = "";
  document.getElementById("stu-nisn").value = "";
  document.getElementById("stu-name").value = "";
  document.getElementById("stu-gender").value = "L";
  document.getElementById("stu-parent-name").value = "";
  document.getElementById("stu-parent-phone").value = "";
  document.getElementById("modal-student").classList.remove("hidden");
}

function openEditStudentModal(studentId) {
  const st = appState.students.find(s => s.id === studentId);
  if (!st) return;
  document.getElementById("student-modal-title").textContent = "Ubah Data Siswa";
  document.getElementById("edit-student-id").value = st.id;
  document.getElementById("stu-nisn").value = st.nisn;
  document.getElementById("stu-name").value = st.name;
  document.getElementById("stu-gender").value = st.gender;
  document.getElementById("stu-parent-name").value = st.parentName;
  document.getElementById("stu-parent-phone").value = st.parentPhone;
  document.getElementById("modal-student").classList.remove("hidden");
}

function closeStudentModal() {
  document.getElementById("modal-student").classList.add("hidden");
}

function saveStudentForm(event) {
  event.preventDefault();
  const id = document.getElementById("edit-student-id").value;
  const nisn = document.getElementById("stu-nisn").value.trim();
  const name = document.getElementById("stu-name").value.trim();
  const gender = document.getElementById("stu-gender").value;
  const parentName = document.getElementById("stu-parent-name").value.trim();
  const parentPhone = document.getElementById("stu-parent-phone").value.trim();

  if (!name) return;

  if (id) {
    const idx = appState.students.findIndex(s => s.id === id);
    if (idx !== -1) {
      appState.students[idx] = { id, nisn, name, gender, parentName, parentPhone };
    }
    showToast("Data siswa diperbarui.", "success");
  } else {
    const newId = "STD-" + Date.now();
    appState.students.push({ id: newId, nisn, name, gender, parentName, parentPhone });
    showToast("Siswa baru berhasil ditambahkan.", "success");
  }

  saveState();
  closeStudentModal();
  renderStudentsView();
}

function deleteStudent(studentId) {
  if (!confirm("Yakin ingin menghapus siswa ini dari daftar kelas?")) return;
  appState.students = appState.students.filter(s => s.id !== studentId);
  saveState();
  renderStudentsView();
  showToast("Siswa dihapus dari daftar.", "info");
}

// Import CSV / Excel Students
function handleImportStudentsFile(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (typeof XLSX === "undefined") {
    showToast("Library pembaca file belum siap.", "error");
    return;
  }

  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

      let added = 0;
      rows.forEach((row, i) => {
        const name = String(row["Nama Lengkap"] || row["Nama"] || row["nama"] || "").trim();
        if (!name) return;
        const nisn = String(row["NISN"] || row["nisn"] || "").trim();
        const rawGender = String(row["Jenis Kelamin (L/P)"] || row["Jenis Kelamin"] || row["L/P"] || "L").trim().toUpperCase();
        const gender = rawGender.startsWith("P") ? "P" : "L";
        const parentName = String(row["Nama Orang Tua"] || row["Orang Tua"] || "").trim();
        const parentPhone = String(row["No WhatsApp Orang Tua"] || row["No WA"] || row["WhatsApp"] || "").trim();

        appState.students.push({
          id: `STD-${Date.now()}-${i}`,
          nisn,
          name,
          gender,
          parentName,
          parentPhone
        });
        added++;
      });

      saveState();
      renderStudentsView();
      showToast(`Berhasil mengimpor ${added} data siswa!`, "success");
    } catch (err) {
      showToast("Format file tidak valid. Gunakan template CSV/Excel yang tersedia.", "error");
    }
    event.target.value = "";
  };
  reader.readAsArrayBuffer(file);
}

// Backup & Restore JSON
function downloadBackupJSON() {
  const blob = new Blob([JSON.stringify(appState, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Backup_Absensi_${appState.settings.className.replace(/[^a-zA-Z0-9]/g, "_")}_${getTodayDateString()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("File backup JSON berhasil diunduh.", "success");
}

function restoreBackupJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (parsed && parsed.students && parsed.attendance && parsed.settings) {
        appState = parsed;
        saveState();
        switchTab("absensi");
        showToast("Data backup berhasil dipulihkan!", "success");
      } else {
        showToast("Struktur file backup tidak sesuai.", "error");
      }
    } catch (err) {
      showToast("Gagal membaca file backup JSON.", "error");
    }
    event.target.value = "";
  };
  reader.readAsText(file);
}

function resetDemoData() {
  if (!confirm("Kembalikan data ke contoh awal? Semua perubahan saat ini akan ditimpa.")) return;
  appState = buildInitialSampleData();
  saveState();
  switchTab("absensi");
  showToast("Data contoh berhasil dimuat ulang.", "info");
}

// --- UTILITIES ---
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");

  const colors = {
    success: "bg-emerald-600 text-white",
    error: "bg-rose-600 text-white",
    info: "bg-slate-800 text-white"
  };

  toast.className = `${colors[type] || colors.info} px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 transition-all duration-300 transform translate-y-2 opacity-0`;
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove("translate-y-2", "opacity-0");
  });

  setTimeout(() => {
    toast.classList.add("opacity-0", "translate-y-2");
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}
