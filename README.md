# Sistem Absensi & Manajemen Izin Siswa SMA (Khusus Wali Kelas)

Aplikasi web ringan dan responsif yang dirancang khusus untuk membantu **Wali Kelas SMA** mencatat kehadiran harian siswa, mengelola pengajuan izin/sakit beserta bukti foto surat keterangan, menghubungi orang tua via WhatsApp dalam satu klik, serta mengekspor rekapitulasi semester siap input **e-Rapor**.

Aplikasi ini berjalan sepenuhnya di sisi klien (*client-side*) menggunakan penyimpanan lokal browser (`localStorage`) dengan fitur **Backup/Restore JSON** dan **Export Excel (.xlsx)**, sehingga dapat langsung dijalankan secara lokal maupun di-hosting secara gratis menggunakan **GitHub Pages** tanpa memerlukan server atau database berbayar.

---

## Fitur Utama

1. **Absensi Kehadiran Harian Cepat**
   - Default status **Hadir (H)** untuk seluruh siswa agar pengisian harian selesai dalam hitungan detik.
   - Mendukung status: **Hadir (H)**, **Sakit (S)**, **Izin (I)**, **Alpa (A)**, dan **Dispensasi (D)**.
   - Pemilih tanggal kalender untuk mengecek atau memperbarui riwayat absensi hari sebelumnya.
   - Indikator peringatan dini otomatis bagi siswa dengan akumulasi Alpa mencapai ambang batas.
   - Tombol **Kirim WA Ortu** (`wa.me`) otomatis dengan format pesan sopan untuk siswa yang Alpa.

2. **Manajemen Izin & Sakit (Multi-Hari + Bukti Foto)**
   - **Input Izin/Sakit Multi-Hari:** Cukup pilih rentang tanggal mulai dan selesai, sistem otomatis mengisi status absensi pada seluruh tanggal tersebut.
   - **Arsip Bukti Digital:** Unggah foto surat dokter atau tangkapan layar chat izin orang tua (otomatis dikompresi agar hemat ruang penyimpanan).
   - **Portal Form Izin Orang Tua (`#form-ortu`):** Tampilan khusus yang dapat dibagikan ke orang tua untuk mengirim pengajuan izin/sakit. Pengajuan akan masuk ke antrean **Perlu Konfirmasi** milik Wali Kelas.

3. **Rekapitulasi & Laporan Siap e-Rapor**
   - Filter rekap berdasarkan **Bulan tertentu** atau **Satu Semester Penuh**.
   - Kalkulasi otomatis total **H, S, I, A, D** dan **Persentase Kehadiran (%)** tiap siswa.
   - **Export Excel (.xlsx)** dan **Cetak / Simpan PDF** lengkap dengan format tanda tangan Wali Kelas.

4. **Manajemen Data Siswa & Backup**
   - Pengaturan identitas kelas (Nama Sekolah, Kelas, Tahun Ajaran, Semester, Nama & NIP Wali Kelas).
   - Tambah, ubah, hapus data siswa, serta **Import massal dari file CSV/Excel**.
   - Fitur **Backup & Restore JSON** untuk memindahkan data antar perangkat.

---

## Struktur Folder

```text
absensi-wali-kelas-sma/
├── index.html               # Halaman utama aplikasi & portal form izin orang tua
├── css/
│   └── style.css            # Styling kustom & tata letak cetak (Print/PDF)
├── js/
│   ├── data.js              # Data awal (contoh siswa SMA & riwayat sampel)
│   └── app.js               # Logika absensi, konfirmasi izin, ekspor Excel, & WA link
├── assets/
│   └── template-siswa.csv   # Template CSV untuk import daftar siswa
├── .gitignore
├── LICENSE
└── README.md
```

---

## Cara Menjalankan di Komputer Lokal

1. Unduh atau *clone* repositori ini:
   ```bash
   git clone https://github.com/username-anda/absensi-wali-kelas-sma.git
   ```
2. Buka folder proyek, lalu klik dua kali file `index.html` untuk membukanya langsung di browser (Chrome, Edge, Safari, atau Firefox).
3. Untuk menghapus data contoh dan mulai menggunakan data kelas Anda sendiri, buka menu **Data Siswa & Kelas** lalu gunakan fitur **Import CSV/Excel** atau tambahkan siswa secara manual.

---

## Cara Deploy Gratis ke GitHub Pages

1. Buat repositori baru di GitHub (misalnya: `absensi-wali-kelas`).
2. Unggah seluruh isi folder proyek ini ke repositori tersebut.
3. Buka tab **Settings** > **Pages** di repositori GitHub Anda.
4. Pada bagian **Build and deployment** > **Branch**, pilih `main` dan folder `/ (root)`, lalu klik **Save**.
5. Tunggu 1–2 menit hingga tautan aplikasi aktif (contoh: `https://username-anda.github.io/absensi-wali-kelas/`).
6. Untuk membagikan formulir izin ke orang tua, tambahkan `#form-ortu` di akhir tautan (contoh: `https://username-anda.github.io/absensi-wali-kelas/#form-ortu`).

---

## Lisensi

Proyek ini dirilis menggunakan lisensi [MIT](LICENSE). Bebas digunakan dan dimodifikasi untuk kebutuhan administrasi pendidikan dan sekolah.
