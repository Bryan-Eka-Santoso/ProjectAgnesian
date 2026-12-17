# Panduan & Alur Data Dummy (`prisma/seed.js`)

Dokumen ini menjelaskan alur kerja [seed.js](seed.js), struktur data dummy 1 semester penuh untuk **SIM Akademik SMAK Santa Agnes Surabaya**, daftar akun uji, serta skenario pengujian yang sudah disiapkan.

---

## 1. Cara Menjalankan

```bash
cd backend
npx prisma db seed
```

> **Penting:**
> - Setiap kali `npx prisma db seed` dijalankan, script akan **menghapus seluruh data lama** di database (38 tabel berurutan anak → induk) lalu mengisi ulang seluruh data dummy secara bersih.
> - Email (`@stag.id`) dan password (`Admin123` / `User1234`) **tidak diambil dari `.env`**, sehingga seluruh anggota tim selalu memakai akun dan password yang sama. File `backend/.env` cukup digunakan untuk mengatur `DATABASE_URL` (IP/host MySQL lokal), `PORT`, `JWT_ACCESS_SECRET`, dan integrasi layanan luar masing-masing.
> - Untuk menonaktifkan pengisian data dummy di lingkungan produksi, isi `SEED_DEMO_DATA=false` di `.env` (hanya akun admin dan periode akademik yang dibuat).

---

## 2. Alur Eksekusi Seeder

```text
1. Validasi Prisma Client (cek 38 model tersedia)
        │
        ▼
2. Reset Database (deleteMany 38 tabel: anak → induk, bebas error FK)
        │
        ▼
3. Seed Akun Admin (2 akun) & Periode Akademik (2025/2026 historis + 2026/2027 aktif)
   + Skala Predikat Nilai (A ≥ 90, B ≥ 80, C ≥ 70, D ≥ 0)
        │
        ▼
4. Seed Data Master & Pengguna
   ├── 12 Mata Pelajaran (6 Wajib, 6 Pilihan)
   ├── 24 Guru (2 guru/mapel: Tim A & Tim B)
   ├── 150 Siswa (6 kelas × 25 siswa)
   ├── 135 Wali Murid (120 wali 1 anak + 15 wali 2 anak kakak-adik)
   └── 16 Fasilitas (12 Ruangan + 4 Barang)
        │
        ▼
5. Seed Struktur Kelas & Kurikulum
   ├── 6 Kelas Reguler (X-1, X-2, XI-1, XI-2, XII-1, XII-2) + 6 Wali Kelas
   ├── 150 Keanggotaan Kelas + sinkronisasi Teacher.isHomeroomTeacher
   ├── 48 Penugasan Guru (8 mapel per kelas)
   └── Komponen Penilaian per penugasan (total bobot = 100%)
        │
        ▼
6. Susun Jadwal Mingguan Bebas Bentrok (120 ScheduleSlot)
   └── Algoritma pewarnaan sisi bipartit (Kempe chain) pada 5 hari × 4 jam
       → dijamin 0 bentrok guru, kelas, dan ruangan
        │
        ▼
7. Seed Aktivitas 1 Semester Penuh (Juli – Desember 2026)
   ├── 60 Pengajuan Izin (42 APPROVED, 9 REJECTED, 9 PENDING)
   ├── 24 Perubahan Jadwal (SUBSTITUTE, RESCHEDULE, CANCEL; historis & aktif Des)
   ├── 2.275 Sesi Jurnal Mengajar (95 hari KBM efektif: 14 Jul – 11 Des 2026)
   ├── 56.875 Baris Presensi (sinkron dengan izin APPROVED → EXCUSED & slot CANCEL dilewati)
   ├── 240 Penilaian Detail (Tugas 1–3, Ulangan 1–2) & 4.901 Nilai Komponen
   ├── 66 Tugas Guru (48 historis + 18 aktif/mendatang Desember 2026)
   ├── 120 Pelanggaran, 96 Buku Penghubung, 144 Catatan Perkembangan
   ├── 18 Agenda Kalender Akademik & 24 Pengumuman (12 Sekolah + 12 Kelas)
   ├── 28 Peminjaman Fasilitas (RETURNED, REJECTED, APPROVED, PENDING)
   ├── 1.350 Tagihan Pembayaran (150 siswa × 9 tagihan: SPP Jul–Des, Kegiatan, Lab, SPP Jan 2027)
   └── Mapel Pilihan: Paket & Survei 2025/2026 (CLOSED/historis tren) + 2026/2027 (PUBLISHED/DRAFT)
```

---

## 3. Daftar Akun & Password Seragam

Semua email memakai domain **`@stag.id`**.

| Peran | Rentang Email | Jumlah | Password | Keterangan |
|---|---|---:|---|---|
| **ADMIN** | `admin@stag.id`, `admin2@stag.id` | 2 | `Admin123` | Admin utama & Staf Tata Usaha |
| **TEACHER (Wali Kelas)** | `guru1@stag.id` – `guru6@stag.id` | 6 | `User1234` | `isHomeroomTeacher = true` |
| **TEACHER (Guru Mapel)** | `guru7@stag.id` – `guru24@stag.id` | 18 | `User1234` | `isHomeroomTeacher = false` |
| **STUDENT** | `siswa1@stag.id` – `siswa150@stag.id` | 150 | `User1234` | 25 siswa per kelas (6 kelas) |
| **GUARDIAN** | `wali1@stag.id` – `wali135@stag.id` | 135 | `User1234` | Termasuk 15 wali dengan 2 anak |

### Pemetaan Wali Kelas & Tim Guru

Setiap mata pelajaran memiliki **2 guru**:
- **Tim A (`guru1`–`guru12`)** mengajar kelas **X-1, XI-1, XII-1**.
- **Tim B (`guru13`–`guru24`)** mengajar kelas **X-2, XI-2, XII-2**.

| Email | Nama Guru | Mapel | Tim | Wali Kelas |
|---|---|---|---|---|
| `guru1@stag.id` | Yohanes Prasetyo | Matematika (`MAT`) | A | **X-1** |
| `guru2@stag.id` | Maria Lestari | Bahasa Indonesia (`BIN`) | A | **X-2** |
| `guru3@stag.id` | Bernadetta Susilowati | Bahasa Inggris (`BIG`) | A | **XI-1** |
| `guru4@stag.id` | Stefanus Wibowo | Biologi (`BIO`) | A | **XI-2** |
| `guru5@stag.id` | Theresia Kurniawati | Fisika (`FIS`) | A | **XII-1** |
| `guru6@stag.id` | Agustinus Hartono | Kimia (`KIM`) | A | **XII-2** |
| `guru7`–`guru12@stag.id` | Ignatius s.d. Veronika | `EKO`, `SEJ`, `INF`, `SOS`, `SBD`, `PAK` | A | — |
| `guru13`–`guru24@stag.id` | Antonius s.d. Gregorius | `MAT` s.d. `PAK` (urutan sama) | B | — |

### Pemetaan Kelas & Rentang Siswa (25 Siswa / Kelas)

| Kelas | Tingkat | Wali Kelas | Ruangan | Rentang Email Siswa | Rentang NIS |
|---|---|---|---|---|---|
| **X-1** | `10` | `guru1@stag.id` | Ruang X-1 | `siswa1` – `siswa25@stag.id` | `2026001` – `2026025` |
| **X-2** | `10` | `guru2@stag.id` | Ruang X-2 | `siswa26` – `siswa50@stag.id` | `2026026` – `2026050` |
| **XI-1** | `11` | `guru3@stag.id` | Ruang XI-1 | `siswa51` – `siswa75@stag.id` | `2025001` – `2025025` |
| **XI-2** | `11` | `guru4@stag.id` | Ruang XI-2 | `siswa76` – `siswa100@stag.id` | `2025026` – `2025050` |
| **XII-1** | `12` | `guru5@stag.id` | Ruang XII-1 | `siswa101` – `siswa125@stag.id` | `2024001` – `2024025` |
| **XII-2** | `12` | `guru6@stag.id` | Ruang XII-2 | `siswa126` – `siswa150@stag.id` | `2024026` – `2024050` |

### Contoh Wali Murid untuk Uji Multi-Anak (M:N)

- **`wali1@stag.id`**: memiliki **1 anak** → `siswa1@stag.id` (`2026001`, kelas X-1).
- **`wali2@stag.id`**: memiliki **2 anak** → `siswa2@stag.id` (`2026002`, kelas X-1) & `siswa53@stag.id` (`2025003`, kelas XI-1).
- **`wali5@stag.id`**: memiliki **2 anak** → `siswa5@stag.id` (`2026005`, kelas X-1) & `siswa102@stag.id` (`2024002`, kelas XII-1).
- Total ada **15 wali murid** yang terhubung dengan 2 anak lintas angkatan.

---

## 4. Ringkasan Data 1 Semester & Skenario Pengujian

### Periode Akademik
- **`2026/2027` (Aktif)**:
  - Semester **Ganjil (`ODD`, aktif)**: `2026-07-13` s.d. `2026-12-31` (95 hari KBM efektif `2026-07-14` s.d. `2026-12-11`, melewati hari libur, PTS, PAS, dan Class Meeting).
  - Semester **Genap (`EVEN`, tidak aktif)**: `2027-01-04` s.d. `2027-06-30`.
- **`2025/2026` (Tidak Aktif / Historis)**: memuat paket & pilihan mapel tahun lalu agar fitur **Tren Mapel Pilihan antar tahun (F-MPP-06)** langsung terisi.

### Skenario Fitur yang Siap Diuji

| Modul | Data yang Disiapkan | Tips Uji Cepat |
|---|---|---|
| **Jadwal & Perubahan** | 120 slot mingguan (Senin–Jumat, 4 jam: `07:00`, `08:45`, `10:30`, `12:45`), 0 bentrok. 24 perubahan jadwal (`SUBSTITUTE`, `RESCHEDULE` termasuk lintas hari `newDate`, `CANCEL`). | Login `siswa1` / `guru1` untuk melihat perubahan jadwal aktif tanggal 17–22 Des 2026. |
| **Presensi & Jurnal** | 2.275 sesi jurnal bertopik nyata per mapel & 56.875 baris presensi (~93% hadir, ~3% sakit, ~2% izin, ~2% alpa). Slot yang `CANCEL` tidak punya sesi. | Cek rekap kehadiran siswa, kelas, dan laporan `attendance` / `student-stats`. |
| **Pengajuan Izin** | 60 izin: 42 `APPROVED` (presensi di hari tsb otomatis `EXCUSED`), 9 `REJECTED` (dengan alasan penolakan), 9 `PENDING` (tanggal 18–23 Des 2026). | Login wali kelas (`guru1`–`guru6`) untuk memverifikasi antrean izin `PENDING`. |
| **Nilai & Predikat** | Mapel reguler: `Tugas` 20%, `Ulangan` 25%, `UTS` 25%, `UAS` 30%. Mapel praktik (`SBD`, `INF`): tambah `Praktik` 25% (total 100%). `Tugas` punya 3 penilaian detail & `Ulangan` punya 2 penilaian detail yang rata-ratanya sinkron ke `Score`. | `siswa1`–`siswa23` di tiap kelas punya **nilai lengkap + predikat**; `siswa24` & `siswa25` di tiap kelas belum punya nilai `UAS` pada 2 mapel pertama untuk menguji status **"Nilai belum lengkap"**. |
| **Tugas Guru** | 66 tugas: 48 historis (lewat tenggat) + 18 aktif/mendatang (18 Des mepet/merah, 21 & 29 Des mendatang/biru) lengkap dengan `dueTime`. | Cek dashboard siswa/wali murid (3 tugas terdekat) dan tanda tenggat merah/biru. |
| **Pelanggaran, BP, Perkembangan** | 8 jenis pelanggaran, 120 catatan pelanggaran, 96 buku penghubung wali kelas, 144 catatan perkembangan guru mapel. | Cek riwayat poin siswa di akun `siswa1`, `wali1`, atau `guru1`. |
| **Pengumuman & Kalender** | 12 pengumuman sekolah (`SCHOOL`), 12 pengumuman kelas (`CLASS`, 2 per kelas), 18 agenda kalender (`EXAM`, `HOLIDAY`, `ACTIVITY`). | Bandingkan daftar pengumuman kelas antar siswa dari kelas berbeda (`siswa1` vs `siswa26`). |
| **Peminjaman Fasilitas** | 12 ruangan + 4 barang; 28 peminjaman (14 `RETURNED`, 4 `REJECTED`, 5 `APPROVED`, 5 `PENDING` untuk 18–23 Des 2026). | Login `admin@stag.id` untuk menyetujui/menolak 5 peminjaman `PENDING`. |
| **Pembayaran (Tagihan)** | 150 siswa × 9 tagihan = 1.350 tagihan (SPP Jul–Des 2026, Uang Kegiatan, Uang Praktikum, SPP Jan 2027). | Memuat ketiga status tampil: **Lunas** (`PAID`), **Menunggak** (`UNPAID` lewat jatuh tempo, mis. `siswa1`), dan **Belum dibayar** (`SPP-2027-01`). |
| **Mapel Pilihan (MPP)** | 3 paket aktif `2026/2027` dipilih 50 siswa kelas X (Saintek 22/kap.12 → 11 & 11; Teknologi 15/kap.10 → 8 & 7; Soshum 13/kap.10 → 7 & 6). Survei `PUBLISHED` kelas X (42 sudah isi, 8 belum isi: `siswa43`–`siswa50`), 1 survei `CLOSED` (`2025/2026`), 1 survei `DRAFT` (kelas XI). | Login `siswa43@stag.id` untuk menguji isi survei, dan `admin@stag.id` untuk pratinjau/simpan alokasi kelas F-MPP-05 serta tren F-MPP-06. |
