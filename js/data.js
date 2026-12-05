// Data awal sampel untuk simulasi langsung Aplikasi Absensi Wali Kelas SMA

const DEFAULT_SETTINGS = {
  schoolName: "SMA Negeri 1 Bandung",
  className: "XI-A (MIPA 1)",
  academicYear: "2026/2027",
  semester: "Ganjil",
  teacherName: "Drs. H. Ahmad Hidayat, M.Pd.",
  teacherNip: "19780514 200501 1 008",
  alpaWarningThreshold: 3
};

const DEFAULT_STUDENTS = [
  { id: "STD-01", nisn: "0091023401", name: "Aditya Nugraha Pratama", gender: "L", parentName: "Bapak Dedi Pratama", parentPhone: "081220110001" },
  { id: "STD-02", nisn: "0091023402", name: "Aisyah Zahra Ramadhani", gender: "P", parentName: "Ibu Rina Marlina", parentPhone: "081220110002" },
  { id: "STD-03", nisn: "0091023403", name: "Alif Fathurrahman", gender: "L", parentName: "Bapak Ridwan Kamil", parentPhone: "081220110003" },
  { id: "STD-04", nisn: "0091023404", name: "Alyssa Putri Salsabila", gender: "P", parentName: "Ibu Dewi Sartika", parentPhone: "081220110004" },
  { id: "STD-05", nisn: "0091023405", name: "Bagas Satria Wibowo", gender: "L", parentName: "Bapak Agus Wibowo", parentPhone: "081220110005" },
  { id: "STD-06", nisn: "0091023406", name: "Citra Lestari Kusuma", gender: "P", parentName: "Ibu Sri Wahyuni", parentPhone: "081220110006" },
  { id: "STD-07", nisn: "0091023407", name: "Dimas Arya Saputra", gender: "L", parentName: "Bapak Hendra Saputra", parentPhone: "081220110007" },
  { id: "STD-08", nisn: "0091023408", name: "Dinda Permata Sari", gender: "P", parentName: "Ibu Yuniarti", parentPhone: "081220110008" },
  { id: "STD-09", nisn: "0091023409", name: "Fajar Maulana Siddiq", gender: "L", parentName: "Bapak Usep Saepudin", parentPhone: "081220110009" },
  { id: "STD-10", nisn: "0091023410", name: "Gita Cahyani Putri", gender: "P", parentName: "Ibu Nani Suryani", parentPhone: "081220110010" },
  { id: "STD-11", nisn: "0091023411", name: "Hafiz Akbar Ramadhan", gender: "L", parentName: "Bapak Taufik Hidayat", parentPhone: "081220110011" },
  { id: "STD-12", nisn: "0091023412", name: "Intan Nuraini", gender: "P", parentName: "Ibu Endang Sulastri", parentPhone: "081220110012" },
  { id: "STD-13", nisn: "0091023413", name: "Kevin Sanjaya Putra", gender: "L", parentName: "Bapak Rudi Hartono", parentPhone: "081220110013" },
  { id: "STD-14", nisn: "0091023414", name: "Larasati Ayuningtyas", gender: "P", parentName: "Ibu Ratna Sari", parentPhone: "081220110014" },
  { id: "STD-15", nisn: "0091023415", name: "Muhammad Rizky Fauzi", gender: "L", parentName: "Bapak Cecep Supriatna", parentPhone: "081220110015" },
  { id: "STD-16", nisn: "0091023416", name: "Nabila Khairunnisa", gender: "P", parentName: "Ibu Lilis Suryani", parentPhone: "081220110016" },
  { id: "STD-17", nisn: "0091023417", name: "Rafi Ahmad Zulfikar", gender: "L", parentName: "Bapak Asep Sunandar", parentPhone: "081220110017" },
  { id: "STD-18", nisn: "0091023418", name: "Salma Nurul Azizah", gender: "P", parentName: "Ibu Nia Kurniasih", parentPhone: "081220110018" },
  { id: "STD-19", nisn: "0091023419", name: "Taufik Ismail", gender: "L", parentName: "Bapak Dadang Sudrajat", parentPhone: "081220110019" },
  { id: "STD-20", nisn: "0091023420", name: "Zahra Amalia Putri", gender: "P", parentName: "Ibu Wati Rahmawati", parentPhone: "081220110020" }
];

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getRelativeDateString(offsetDays) {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function buildInitialSampleData() {
  const today = getTodayDateString();
  const yesterday = getRelativeDateString(-1);
  const twoDaysAgo = getRelativeDateString(-2);

  // Sample attendance records
  const attendance = {};

  // Two days ago
  attendance[twoDaysAgo] = {};
  DEFAULT_STUDENTS.forEach(s => {
    attendance[twoDaysAgo][s.id] = { status: "H", note: "", leaveId: null };
  });
  attendance[twoDaysAgo]["STD-05"] = { status: "A", note: "Belum ada kabar", leaveId: null };
  attendance[twoDaysAgo]["STD-08"] = { status: "S", note: "Demam & flu", leaveId: "LV-001" };

  // Yesterday
  attendance[yesterday] = {};
  DEFAULT_STUDENTS.forEach(s => {
    attendance[yesterday][s.id] = { status: "H", note: "", leaveId: null };
  });
  attendance[yesterday]["STD-05"] = { status: "A", note: "Tanpa keterangan", leaveId: null };
  attendance[yesterday]["STD-08"] = { status: "S", note: "Demam & flu", leaveId: "LV-001" };
  attendance[yesterday]["STD-11"] = { status: "D", note: "Olimpiade Sains Kota", leaveId: null };

  // Today
  attendance[today] = {};
  DEFAULT_STUDENTS.forEach(s => {
    attendance[today][s.id] = { status: "H", note: "", leaveId: null };
  });
  attendance[today]["STD-05"] = { status: "A", note: "Alpa ke-3", leaveId: null };
  attendance[today]["STD-14"] = { status: "I", note: "Acara keluarga di luar kota", leaveId: "LV-002" };

  // Sample leave records (including 1 pending request from parent portal)
  const leaves = [
    {
      id: "LV-001",
      studentId: "STD-08",
      type: "S",
      startDate: twoDaysAgo,
      endDate: yesterday,
      reason: "Demam tinggi dan flu, surat keterangan dokter puskesmas terlampir.",
      proofImage: "",
      proofName: "surat-dokter-dinda.jpg",
      status: "approved",
      submittedBy: "Wali Kelas",
      createdAt: twoDaysAgo
    },
    {
      id: "LV-002",
      studentId: "STD-14",
      type: "I",
      startDate: today,
      endDate: today,
      reason: "Izin menghadiri pernikahan kakak kandung di Yogyakarta.",
      proofImage: "",
      proofName: "izin-orangtua-larasati.jpg",
      status: "approved",
      submittedBy: "Wali Kelas",
      createdAt: yesterday
    },
    {
      id: "LV-003",
      studentId: "STD-03",
      type: "S",
      startDate: today,
      endDate: today,
      reason: "Sakit perut sejak pagi hari, mohon izin istirahat di rumah.",
      proofImage: "",
      proofName: "",
      status: "pending",
      submittedBy: "Orang Tua (Bapak Ridwan)",
      createdAt: today
    }
  ];

  return {
    settings: { ...DEFAULT_SETTINGS },
    students: JSON.parse(JSON.stringify(DEFAULT_STUDENTS)),
    attendance,
    leaves
  };
}
