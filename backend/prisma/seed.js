// Seed data dummy 1 semester penuh SIM Akademik SMAK Santa Agnes Surabaya.
// Menghapus seluruh data lama lalu mengisi data baru yang konsisten dengan BUSINESS_RULES.md.
// Jalankan lewat `npx prisma db seed` (dikonfigurasi di prisma.config.ts).
const bcrypt = require('bcrypt');
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const EMAIL_DOMAIN = 'stag.id';
const ADMIN_EMAIL = `admin@${EMAIL_DOMAIN}`;
const ADMIN_EMAIL_2 = `admin2@${EMAIL_DOMAIN}`;
// Password diseragamkan untuk seluruh tim saat testing lokal agar tidak berbeda-beda per .env.
const ADMIN_PASSWORD = 'Admin123';
const USER_PASSWORD = 'User1234';
const SEED_DEMO_DATA = process.env.SEED_DEMO_DATA !== 'false';
const BCRYPT_ROUNDS = 10;

// Kolom @db.Date dan @db.Time disimpan sebagai DateTime UTC.
const date = (iso) => new Date(`${iso}T00:00:00.000Z`);
const time = (hhmm) => new Date(`1970-01-01T${hhmm}:00.000Z`);
const toIsoDate = (d) => d.toISOString().slice(0, 10);

const WEEKDAY_NAMES = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

const weekdayOf = (iso) => WEEKDAY_NAMES[new Date(`${iso}T00:00:00.000Z`).getUTCDay()];

function requirePassword(name, value) {
  if (!value || value.length < 8) {
    throw new Error(`${name} wajib minimal 8 karakter.`);
  }
  return value;
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// Daftar seluruh model Prisma dalam urutan anak -> induk untuk reset bersih tanpa error FK.
const DELETE_ORDER = [
  'gradeAssessmentScore',
  'gradeAssessment',
  'score',
  'gradeComponent',
  'gradePredicate',
  'attendance',
  'lessonSession',
  'scheduleChange',
  'scheduleSlot',
  'task',
  'progressNote',
  'teachingAssignment',
  'leaveRequest',
  'violation',
  'violationType',
  'liaisonNote',
  'announcement',
  'academicEvent',
  'facilityBooking',
  'bill',
  'electiveSurveyResponse',
  'electiveSurvey',
  'packageSelection',
  'subjectPackageItem',
  'subjectPackage',
  'classMember',
  'classGroup',
  'semester',
  'academicYear',
  'subject',
  'facility',
  'studentGuardian',
  'student',
  'guardian',
  'teacher',
  'deviceToken',
  'refreshToken',
  'user',
];

function validatePrismaClient() {
  const missing = DELETE_ORDER.filter((modelName) => {
    const delegate = prisma[modelName];
    return !delegate || typeof delegate.deleteMany !== 'function';
  });
  if (missing.length > 0) {
    throw new Error(
      `Model tidak tersedia di Prisma Client: ${missing.join(', ')}.\n` +
        'Jalankan `npx prisma validate` dan `npx prisma generate` terlebih dahulu.',
    );
  }
}

async function clearDatabase() {
  for (const modelName of DELETE_ORDER) {
    await prisma[modelName].deleteMany();
  }
}

async function createManyChunked(model, rows, chunkSize = 2500) {
  for (let i = 0; i < rows.length; i += chunkSize) {
    await model.createMany({ data: rows.slice(i, i + chunkSize) });
  }
}

// ---------------------------------------------------------------------
// Master Data Statis
// ---------------------------------------------------------------------

const SUBJECTS = [
  { code: 'MAT', name: 'Matematika', type: 'Wajib' },
  { code: 'BIN', name: 'Bahasa Indonesia', type: 'Wajib' },
  { code: 'BIG', name: 'Bahasa Inggris', type: 'Wajib' },
  { code: 'BIO', name: 'Biologi', type: 'Pilihan' },
  { code: 'FIS', name: 'Fisika', type: 'Pilihan' },
  { code: 'KIM', name: 'Kimia', type: 'Pilihan' },
  { code: 'EKO', name: 'Ekonomi', type: 'Pilihan' },
  { code: 'SEJ', name: 'Sejarah', type: 'Wajib' },
  { code: 'INF', name: 'Informatika', type: 'Pilihan' },
  { code: 'SOS', name: 'Sosiologi', type: 'Pilihan' },
  { code: 'SBD', name: 'Seni Budaya', type: 'Wajib' },
  { code: 'PAK', name: 'Pendidikan Agama Katolik', type: 'Wajib' },
];

// 24 guru (2 guru per mata pelajaran: tim A mengajar X-1/XI-1/XII-1, tim B mengajar X-2/XI-2/XII-2).
// guru1..guru6 ditugaskan sebagai wali kelas X-1, X-2, XI-1, XI-2, XII-1, XII-2.
const TEACHERS = [
  // Tim A (guru1..guru12)
  { employeeNumber: '197804122005011001', name: 'Yohanes Prasetyo', subjectCode: 'MAT', team: 'A' },
  { employeeNumber: '198006152006042002', name: 'Maria Lestari', subjectCode: 'BIN', team: 'A' },
  { employeeNumber: '198209202008012003', name: 'Bernadetta Susilowati', subjectCode: 'BIG', team: 'A' },
  { employeeNumber: '198507202009031004', name: 'Stefanus Wibowo', subjectCode: 'BIO', team: 'A' },
  { employeeNumber: '198711112010012005', name: 'Theresia Kurniawati', subjectCode: 'FIS', team: 'A' },
  { employeeNumber: '198902252012021006', name: 'Agustinus Hartono', subjectCode: 'KIM', team: 'A' },
  { employeeNumber: '198603182011011007', name: 'Ignatius Hendrawan', subjectCode: 'EKO', team: 'A' },
  { employeeNumber: '198808042013042008', name: 'Clara Widyaningsih', subjectCode: 'SEJ', team: 'A' },
  { employeeNumber: '199105142015021009', name: 'Fransiskus Nugroho', subjectCode: 'INF', team: 'A' },
  { employeeNumber: '199010222016032010', name: 'Monika Puspitasari', subjectCode: 'SOS', team: 'A' },
  { employeeNumber: '199201302017011011', name: 'Paulus Setiawan', subjectCode: 'SBD', team: 'A' },
  { employeeNumber: '199308192019032012', name: 'Veronika Damayanti', subjectCode: 'PAK', team: 'A' },
  // Tim B (guru13..guru24)
  { employeeNumber: '197911032005021013', name: 'Antonius Suryanto', subjectCode: 'MAT', team: 'B' },
  { employeeNumber: '198102282007012014', name: 'Agnes Tri Wahyuni', subjectCode: 'BIN', team: 'B' },
  { employeeNumber: '198312102008042015', name: 'Christina Dewi Anggraeni', subjectCode: 'BIG', team: 'B' },
  { employeeNumber: '198405192009021016', name: 'Lukas Budisantoso', subjectCode: 'BIO', team: 'B' },
  { employeeNumber: '198609072010031017', name: 'Benediktus Gunawan', subjectCode: 'FIS', team: 'B' },
  { employeeNumber: '198804162012012018', name: 'Elisabeth Ratnasari', subjectCode: 'KIM', team: 'B' },
  { employeeNumber: '198707292011042019', name: 'Margaretha Sulistyo', subjectCode: 'EKO', team: 'B' },
  { employeeNumber: '198910082014011020', name: 'Andreas Pramudya', subjectCode: 'SEJ', team: 'B' },
  { employeeNumber: '199206122016021021', name: 'Daniel Kristiono', subjectCode: 'INF', team: 'B' },
  { employeeNumber: '199103242016042022', name: 'Yuliana Handayani', subjectCode: 'SOS', team: 'B' },
  { employeeNumber: '199309152018012023', name: 'Cecilia Kartika Sari', subjectCode: 'SBD', team: 'B' },
  { employeeNumber: '199401272020021024', name: 'Gregorius Adi Putra', subjectCode: 'PAK', team: 'B' },
];

const DEFAULT_COMPONENTS = [
  { name: 'Tugas', weight: 20 },
  { name: 'Ulangan', weight: 25 },
  { name: 'UTS', weight: 25 },
  { name: 'UAS', weight: 30 },
];

// Komponen khusus mapel berbasis praktik (maksimal 5 komponen: 4 dasar + 1 Lainnya).
const PRACTICE_COMPONENTS = [
  { name: 'Tugas', weight: 20 },
  { name: 'Ulangan', weight: 15 },
  { name: 'UTS', weight: 20 },
  { name: 'UAS', weight: 20 },
  { name: 'Praktik', weight: 25 },
];

const PRACTICE_SUBJECTS = new Set(['SBD', 'INF']);

const SUBJECT_TOPICS = {
  MAT: [
    'Persamaan dan Pertidaksamaan Nilai Mutlak',
    'Sistem Persamaan Linear Tiga Variabel',
    'Fungsi Komposisi dan Fungsi Invers',
    'Trigonometri dan Perbandingan Sudut',
    'Barisan dan Deret Aritmetika',
    'Barisan dan Deret Geometri',
    'Matriks dan Operasi Determinan',
    'Limit Fungsi Aljabar',
    'Turunan Fungsi dan Aplikasinya',
    'Integral Tak Tentu dan Luas Daerah',
    'Latihan Soal Persiapan Evaluasi',
    'Pembahasan Ulangan dan Pengayaan',
  ],
  BIN: [
    'Teks Laporan Hasil Observasi',
    'Struktur dan Kaidah Teks Eksposisi',
    'Analisis Teks Anekdot dan Kritik Sosial',
    'Menyusun Teks Prosedur Kompleks',
    'Teks Eksplanasi Fenomena Alam dan Sosial',
    'Menulis Teks Ceramah yang Persuasif',
    'Apresiasi Cerpen dan Unsur Intrinsik',
    'Menyusun Proposal Kegiatan Sekolah',
    'Karya Ilmiah Remaja dan Daftar Pustaka',
    'Resensi Buku Fiksi dan Nonfiksi',
    'Editorial dan Opini Media Massa',
    'Latihan Menyunting Kalimat Efektif',
  ],
  BIG: [
    'Self Introduction and Personal Recount',
    'Expressing Congratulation and Compliment',
    'Descriptive Text: Historical Places',
    'Announcement and Formal Invitation',
    'Narrative Text and Moral Values',
    'Analytical Exposition Text',
    'Passive Voice in Academic Context',
    'Conditional Sentences Type 1, 2, and 3',
    'Cause and Effect Connectors',
    'Discussion Text: Pros and Cons',
    'Reading Comprehension Strategies',
    'Speaking Presentation and Peer Feedback',
  ],
  BIO: [
    'Keanekaragaman Hayati Indonesia',
    'Klasifikasi Makhluk Hidup dan Virus',
    'Struktur dan Fungsi Organel Sel',
    'Transpor Membran: Difusi dan Osmosis',
    'Jaringan Tumbuhan dan Fotosintesis',
    'Sistem Gerak pada Manusia',
    'Sistem Peredaran Darah dan Jantung',
    'Sistem Pencernaan dan Uji Makanan',
    'Sistem Pernapasan dan Pertukaran Gas',
    'Enzim dan Metabolisme Seluler',
    'Substansi Genetika: DNA dan RNA',
    'Pembelahan Sel: Mitosis dan Meiosis',
  ],
  FIS: [
    'Besaran, Satuan, dan Pengukuran Mikrometer',
    'Vektor dan Penjumlahan Gaya',
    'Gerak Lurus Beraturan dan Berubah Beraturan',
    'Gerak Parabola dan Gerak Melingkar',
    'Hukum Newton tentang Gerak',
    'Usaha, Energi Kinetik, dan Energi Potensial',
    'Momentum, Impuls, dan Tumbukan',
    'Fluida Statis dan Hukum Archimedes',
    'Suhu, Kalor, dan Perpindahan Panas',
    'Gelombang Mekanik dan Bunyi',
    'Listrik Dinamis dan Hukum Kirchhoff',
    'Induksi Elektromagnetik dan Praktikum',
  ],
  KIM: [
    'Hakikat Ilmu Kimia dan Keselamatan Lab',
    'Struktur Atom dan Konfigurasi Elektron',
    'Sistem Periodik Unsur dan Sifat Keperiodikan',
    'Ikatan Ion, Kovalen, dan Gaya Antarmolekul',
    'Tata Nama Senyawa dan Persamaan Reaksi',
    'Hukum Dasar Kimia dan Stoikiometri',
    'Larutan Elektrolit dan Reaksi Redoks',
    'Senyawa Hidrokarbon dan Minyak Bumi',
    'Termokimia dan Perubahan Entalpi',
    'Laju Reaksi dan Faktor Katalis',
    'Kesetimbangan Kimia dan Asas Le Chatelier',
    'Larutan Asam Basa dan Titrasi',
  ],
  EKO: [
    'Konsep Dasar Ilmu Ekonomi dan Kelangkaan',
    'Masalah Ekonomi dalam Sistem Ekonomi',
    'Peran Pelaku Kegiatan Ekonomi',
    'Permintaan, Penawaran, dan Harga Pasar',
    'Elastisitas Permintaan dan Penawaran',
    'Lembaga Jasa Keuangan dan OJK',
    'Pendapatan Nasional dan Pertumbuhan Ekonomi',
    'Ketenagakerjaan dan Pengangguran',
    'Inflasi dan Kebijakan Moneter',
    'APBN, APBD, dan Kebijakan Fiskal',
    'Perdagangan Internasional dan Kurs',
    'Persamaan Dasar Akuntansi Perusahaan Jasa',
  ],
  SEJ: [
    'Konsep Ruang, Waktu, dan Sumber Sejarah',
    'Kehidupan Manusia Praaksara di Nusantara',
    'Kerajaan Hindu-Buddha di Indonesia',
    'Kesultanan Islam dan Jalur Rempah',
    'Kedatangan Bangsa Eropa dan VOC',
    'Perlawanan Daerah terhadap Kolonialisme',
    'Politik Etis dan Kebangkitan Nasional',
    'Sumpah Pemuda 1928 dan Persatuan Bangsa',
    'Pendudukan Jepang di Indonesia',
    'Proklamasi Kemerdekaan 17 Agustus 1945',
    'Perjuangan Mempertahankan Kemerdekaan',
    'Dinamika Demokrasi dan Pembangunan Nasional',
  ],
  INF: [
    'Berpikir Komputasional dan Dekomposisi',
    'Struktur Data: Daftar, Tumpukan, dan Antrean',
    'Algoritma Pencarian dan Pengurutan',
    'Sistem Komputer dan Arsitektur CPU',
    'Jaringan Komputer, IP, dan Keamanan Data',
    'Analisis Data dengan Lembar Kerja',
    'Pemrograman Dasar: Variabel dan Percabangan',
    'Perulangan dan Fungsi Modular',
    'Basis Data Relasional dan Kueri Dasar',
    'Desain Antarmuka Pengguna Berbasis Kebutuhan',
    'Etika Digital dan Hak Kekayaan Intelektual',
    'Proyek Mini Aplikasi Informasi Sekolah',
  ],
  SOS: [
    'Hakikat Sosiologi sebagai Ilmu Sosial',
    'Interaksi Sosial dan Lembaga Sosial',
    'Nilai, Norma, dan Proses Sosialisasi',
    'Perilaku Menyimpang dan Pengendalian Sosial',
    'Kelompok Sosial di Masyarakat Modern',
    'Permasalahan Sosial dan Kemiskinan',
    'Stratifikasi dan Diferensiasi Sosial',
    'Konflik Sosial dan Resolusi Damai',
    'Integrasi dan Reintegrasi Sosial',
    'Perubahan Sosial di Era Globalisasi',
    'Ketimpangan Sosial dan Pemberdayaan Komunitas',
    'Rancangan Penelitian Sosial Sederhana',
  ],
  SBD: [
    'Unsur dan Prinsip Seni Rupa Dua Dimensi',
    'Teknik Gambar Perspektif dan Arsir',
    'Apresiasi Seni Rupa Tradisional Jawa Timur',
    'Dasar Teori Musik dan Tangga Nada',
    'Ansambel Musik dan Aransemen Sederhana',
    'Eksplorasi Gerak Tari Kreasi Nusantara',
    'Tata Panggung dan Artistik Teater',
    'Pameran Karya Seni di Lingkungan Sekolah',
    'Kritik Karya Seni Rupa dan Pertunjukan',
    'Praktik Studio Berkarya Kelompok',
  ],
  PAK: [
    'Pribadi Manusia sebagai Citra Allah',
    'Mengembangkan Talenta dan Panggilan Hidup',
    'Kesetaraan Laki-laki dan Perempuan',
    'Suara Hati dan Kebebasan Bertanggung Jawab',
    'Kitab Suci dan Tradisi dalam Gereja Katolik',
    'Yesus Mewartakan Kerajaan Allah',
    'Sengsara, Wafat, dan Kebangkitan Kristus',
    'Gereja sebagai Umat Allah dan Persekutuan',
    'Pelayanan Sosial dan Ajaran Sosial Gereja',
    'Dialog Antarumat Beragama dan Toleransi',
  ],
};

// Generator 25 siswa unik per kelas (total 6 kelas x 25 = 150 siswa) dengan nama realistis.
const STUDENT_FIRST_NAMES = [
  'Angela', 'Benediktus', 'Clara', 'Daniel', 'Evelyn',
  'Felix', 'Gabriela', 'Hendra', 'Irene', 'Jonathan',
  'Katarina', 'Lukas', 'Margaretha', 'Nicholas', 'Olivia',
  'Petrus', 'Regina', 'Samuel', 'Teresia', 'Vincentius',
  'Dominikus', 'Elisabeth', 'Fransiskus', 'Gracia', 'Ignatius',
  'Jessica', 'Kevin', 'Laura', 'Matius', 'Natalia',
  'Oscar', 'Patricia', 'Rafael', 'Rosalia', 'Sebastianus',
  'Tabitha', 'Timotius', 'Ursula', 'Valentinus', 'Yosefine',
  'Albertus', 'Beatrix', 'Christian', 'Devina', 'Emanuel',
  'Felicia', 'Gregorius', 'Helena', 'Ivan', 'Jovita',
  'Kenneth', 'Lidya', 'Michael', 'Nadine', 'Oktavianus',
  'Priscilla', 'Raymond', 'Stefani', 'Thomas', 'Vanessa',
  'Adrian', 'Bianca', 'Caleb', 'Dian', 'Edwin',
  'Fiona', 'Gideon', 'Hanna', 'Immanuel', 'Jocelyn',
  'Kristofer', 'Livia', 'Marcel', 'Nadia', 'Owen',
];

const STUDENT_LAST_NAMES = [
  'Wibowo', 'Santoso', 'Wijaya', 'Kristanto', 'Gunawan',
  'Pratama', 'Tania', 'Saputra', 'Kusuma', 'Salim',
  'Halim', 'Setiawan', 'Susanto', 'Budiman', 'Hartono',
  'Aditya', 'Permata', 'Winata', 'Darmawan', 'Mulyadi',
  'Tanoto', 'Nathania', 'Surya', 'Chandra', 'Handoko',
  'Anggraini', 'Prawira', 'Mulyono', 'Gozali', 'Ongko',
  'Widjaja', 'Soetanto', 'Kartika', 'Kurniawan', 'Aurelia',
  'Tjokro', 'Oktaviani', 'Baskoro', 'Rahardjo', 'Utomo',
  'Sutedja', 'Budihardjo', 'Liem', 'Santosa', 'Tanuwijaya',
  'Pramesti', 'Hadi', 'Sutanto', 'Susilo', 'Nugroho',
];

const STUDENTS_PER_CLASS = 25;

function buildStudentsForClass(nisPrefix, nisStart, birthYear, classIndex) {
  const list = [];
  for (let i = 0; i < STUDENTS_PER_CLASS; i += 1) {
    const globalIdx = classIndex * STUDENTS_PER_CLASS + i;
    const first = STUDENT_FIRST_NAMES[globalIdx % STUDENT_FIRST_NAMES.length];
    const last =
      STUDENT_LAST_NAMES[(globalIdx * 7 + classIndex * 11 + Math.floor(globalIdx / 75) * 19) % STUDENT_LAST_NAMES.length];
    const nis = `${nisPrefix}${String(nisStart + i).padStart(3, '0')}`;
    const month = String(((globalIdx * 5 + 2) % 12) + 1).padStart(2, '0');
    const day = String(((globalIdx * 7 + 3) % 28) + 1).padStart(2, '0');
    const phone =
      i % 6 === 2 ? null : `08571234${String(globalIdx + 1).padStart(4, '0')}`;
    list.push({
      nis,
      name: `${first} ${last}`,
      birthDate: `${birthYear}-${month}-${day}`,
      phone,
    });
  }
  return list;
}

// 6 Kelas Reguler (X-1, X-2, XI-1, XI-2, XII-1, XII-2) x 25 siswa = 150 siswa.
const CLASSES = [
  {
    name: 'X-1',
    gradeLevel: '10',
    room: 'Ruang X-1',
    teacherTeam: 'A',
    homeroomIndex: 0,
    subjectCodes: ['MAT', 'BIN', 'BIG', 'BIO', 'FIS', 'KIM', 'SEJ', 'PAK'],
    students: buildStudentsForClass('2026', 1, 2010, 0),
  },
  {
    name: 'X-2',
    gradeLevel: '10',
    room: 'Ruang X-2',
    teacherTeam: 'B',
    homeroomIndex: 1,
    subjectCodes: ['MAT', 'BIN', 'BIG', 'BIO', 'FIS', 'EKO', 'SOS', 'PAK'],
    students: buildStudentsForClass('2026', 26, 2010, 1),
  },
  {
    name: 'XI-1',
    gradeLevel: '11',
    room: 'Ruang XI-1',
    teacherTeam: 'A',
    labKomKey: 'labKom1',
    homeroomIndex: 2,
    subjectCodes: ['MAT', 'BIN', 'BIG', 'BIO', 'FIS', 'KIM', 'INF', 'PAK'],
    students: buildStudentsForClass('2025', 1, 2009, 2),
  },
  {
    name: 'XI-2',
    gradeLevel: '11',
    room: 'Ruang XI-2',
    teacherTeam: 'B',
    homeroomIndex: 3,
    subjectCodes: ['MAT', 'BIN', 'BIG', 'EKO', 'SOS', 'SEJ', 'SBD', 'PAK'],
    students: buildStudentsForClass('2025', 26, 2009, 3),
  },
  {
    name: 'XII-1',
    gradeLevel: '12',
    room: 'Ruang XII-1',
    teacherTeam: 'A',
    labKomKey: 'labKom2',
    homeroomIndex: 4,
    subjectCodes: ['MAT', 'BIN', 'BIG', 'BIO', 'FIS', 'KIM', 'INF', 'SBD'],
    students: buildStudentsForClass('2024', 1, 2008, 4),
  },
  {
    name: 'XII-2',
    gradeLevel: '12',
    room: 'Ruang XII-2',
    teacherTeam: 'B',
    homeroomIndex: 5,
    subjectCodes: ['MAT', 'BIN', 'BIG', 'EKO', 'SOS', 'SEJ', 'SBD', 'PAK'],
    students: buildStudentsForClass('2024', 26, 2008, 5),
  },
];

// 15 pasang kakak-adik lintas angkatan (berbagi 1 wali murid untuk menguji relasi M:N GUARDIAN).
const SIBLING_PAIRS = [
  ['2026002', '2025003'],
  ['2026005', '2024002'],
  ['2026009', '2025008'],
  ['2026014', '2024011'],
  ['2026019', '2025015'],
  ['2026026', '2025027'],
  ['2026030', '2024028'],
  ['2026035', '2025033'],
  ['2026040', '2024036'],
  ['2026045', '2025042'],
  ['2025006', '2024006'],
  ['2025012', '2024014'],
  ['2025020', '2024020'],
  ['2025030', '2024032'],
  ['2025040', '2024044'],
];

const GUARDIAN_FIRST_NAMES = [
  'Robertus', 'Lucia', 'Hendra', 'Veronika', 'Paulus', 'Agnes', 'Bambang', 'Christina',
  'Darmawan', 'Elisabeth', 'Ferdinand', 'Gisela', 'Harianto', 'Imelda', 'Joko', 'Katarina',
  'Leonardus', 'Martha', 'Nugroho', 'Oktavia', 'Pramono', 'Ratna', 'Suryadi', 'Teresia',
  'Untung', 'Vivian', 'Wahyudi', 'Yuliana', 'Antonius', 'Beatrix', 'Cahyono', 'Dewi',
  'Eko', 'Florentina', 'Gunadi', 'Hartini', 'Iwan', 'Juliana', 'Kurniawan', 'Linda',
  'Markus', 'Nadia', 'Oskar', 'Priska', 'Rudy', 'Silvia', 'Taufik', 'Umi',
  'Victor', 'Wulan', 'Yosef', 'Zita',
];

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'];
const PERIODS = [
  ['07:00', '08:30'],
  ['08:45', '10:15'],
  ['10:30', '12:00'],
  ['12:45', '14:15'],
];

const VIOLATION_TYPES = [
  { name: 'Terlambat masuk sekolah', points: 5 },
  { name: 'Atribut seragam tidak lengkap', points: 10 },
  { name: 'Tidak membawa perlengkapan belajar', points: 5 },
  { name: 'Menggunakan ponsel saat pelajaran', points: 15 },
  { name: 'Rambut tidak sesuai tata tertib', points: 10 },
  { name: 'Meninggalkan kelas tanpa izin', points: 15 },
  { name: 'Membolos pelajaran', points: 20 },
  { name: 'Merusak fasilitas sekolah', points: 30 },
];

// Tanggal tidak ada KBM reguler (MPLS pembukaan, libur nasional, PTS, HUT Sekolah, PAS, Class Meeting).
const NON_REGULAR_SCHOOL_DATES = new Set([
  '2026-07-13',
  '2026-08-17',
  '2026-08-25',
  '2026-09-21',
  '2026-09-22',
  '2026-09-23',
  '2026-09-24',
  '2026-09-25',
  '2026-11-27',
  '2026-12-01',
  '2026-12-02',
  '2026-12-03',
  '2026-12-04',
  '2026-12-07',
  '2026-12-08',
  '2026-12-14',
  '2026-12-15',
  '2026-12-16',
]);

function getSchoolDays(startIso, endIso) {
  const days = [];
  const cursor = date(startIso);
  const limit = date(endIso);
  while (cursor <= limit) {
    const iso = toIsoDate(cursor);
    const wd = cursor.getUTCDay();
    if (wd >= 1 && wd <= 5 && !NON_REGULAR_SCHOOL_DATES.has(iso)) {
      days.push(iso);
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

// ---------------------------------------------------------------------
// Generator Jadwal Bebas Bentrok (BUSINESS_RULES 2.2)
// Menggunakan pewarnaan sisi bipartit (Kempe chain) antara kelas dan guru
// pada 20 slot waktu (5 hari x 4 jam), dijamin 0 bentrok guru, kelas, dan ruang.
// ---------------------------------------------------------------------

function buildConflictFreeSchedule(classDataMap) {
  const timeSlots = [];
  for (const dayOfWeek of DAYS) {
    for (const [start, end] of PERIODS) {
      timeSlots.push({ dayOfWeek, start, end });
    }
  }
  const colorCount = timeSlots.length; // 20 slot mingguan
  const classNames = Object.keys(classDataMap);

  const edges = [];
  for (const clsName of classNames) {
    const assignments = classDataMap[clsName].assignments;
    for (const [idx, assignment] of assignments.entries()) {
      const freq = idx < 4 ? 3 : 2;
      for (let k = 0; k < freq; k += 1) {
        edges.push({ clsName, assignment, teacherId: assignment.teacherId, color: -1 });
      }
    }
  }

  const classColor = {};
  const teacherColor = {};
  for (const clsName of classNames) {
    classColor[clsName] = Array(colorCount).fill(-1);
  }
  for (const e of edges) {
    if (!teacherColor[e.teacherId]) {
      teacherColor[e.teacherId] = Array(colorCount).fill(-1);
    }
  }

  const assignColor = (edgeIdx, c) => {
    const e = edges[edgeIdx];
    e.color = c;
    classColor[e.clsName][c] = edgeIdx;
    teacherColor[e.teacherId][c] = edgeIdx;
  };

  for (let ei = 0; ei < edges.length; ei += 1) {
    const e = edges[ei];
    const cArr = classColor[e.clsName];
    const tArr = teacherColor[e.teacherId];

    let sharedFree = -1;
    for (let step = 0; step < colorCount; step += 1) {
      const c = (ei + step) % colorCount;
      if (cArr[c] === -1 && tArr[c] === -1) {
        sharedFree = c;
        break;
      }
    }
    if (sharedFree !== -1) {
      assignColor(ei, sharedFree);
      continue;
    }

    const c1 = cArr.findIndex((x) => x === -1);
    const c2 = tArr.findIndex((x) => x === -1);
    if (c1 === -1 || c2 === -1) {
      throw new Error(`Kelebihan beban jam mingguan pada ${e.clsName} atau guru ${e.teacherId}.`);
    }

    const chain = [];
    let curColor = c1;
    let curEdge = tArr[curColor];
    while (curEdge !== -1) {
      chain.push({ edgeIdx: curEdge, oldColor: curColor, newColor: curColor === c1 ? c2 : c1 });
      const node = edges[curEdge];
      const nextColor = curColor === c1 ? c2 : c1;
      curEdge =
        curColor === c1
          ? classColor[node.clsName][nextColor]
          : teacherColor[node.teacherId][nextColor];
      curColor = nextColor;
    }

    for (const item of chain) {
      const node = edges[item.edgeIdx];
      classColor[node.clsName][item.oldColor] = -1;
      teacherColor[node.teacherId][item.oldColor] = -1;
    }
    for (const item of chain) {
      assignColor(item.edgeIdx, item.newColor);
    }
    assignColor(ei, c1);
  }

  // Verifikasi 0 bentrok guru, kelas, dan ruangan sebelum mengembalikan daftar slot.
  const seenTeacher = new Set();
  const seenClass = new Set();
  const seenRoom = new Set();

  return edges.map((e) => {
    const slot = timeSlots[e.color];
    const ctx = classDataMap[e.clsName];
    const room =
      e.assignment.subjectCode === 'INF' && ctx.labKomputer ? ctx.labKomputer : ctx.defaultRoom;

    const tk = `${slot.dayOfWeek}|${slot.start}|${e.teacherId}`;
    const ck = `${slot.dayOfWeek}|${slot.start}|${e.clsName}`;
    const rk = `${slot.dayOfWeek}|${slot.start}|${room.id}`;
    if (seenTeacher.has(tk) || seenClass.has(ck) || seenRoom.has(rk)) {
      throw new Error(`Terdeteksi bentrok jadwal pada ${e.clsName} ${slot.dayOfWeek} ${slot.start}.`);
    }
    seenTeacher.add(tk);
    seenClass.add(ck);
    seenRoom.add(rk);

    return {
      className: e.clsName,
      assignment: e.assignment,
      roomId: room.id,
      dayOfWeek: slot.dayOfWeek,
      start: slot.start,
      end: slot.end,
    };
  });
}

// ---------------------------------------------------------------------
// Pembuat Data Utama
// ---------------------------------------------------------------------

async function seedAll() {
  const adminHash = await bcrypt.hash(
    requirePassword('ADMIN_PASSWORD', ADMIN_PASSWORD),
    BCRYPT_ROUNDS,
  );
  const userHash = await bcrypt.hash(
    requirePassword('USER_PASSWORD', USER_PASSWORD),
    BCRYPT_ROUNDS,
  );

  // 1. Akun Admin
  const admin = await prisma.user.create({
    data: {
      email: ADMIN_EMAIL,
      role: 'ADMIN',
      name: 'Administrator SMAK Santa Agnes',
      passwordHash: adminHash,
    },
  });
  const admin2 = await prisma.user.create({
    data: {
      email: ADMIN_EMAIL_2,
      role: 'ADMIN',
      name: 'Staf Tata Usaha',
      passwordHash: adminHash,
    },
  });

  // 2. Periode Akademik (2025/2026 historis + 2026/2027 aktif) & Predikat Nilai
  const prevYear = await prisma.academicYear.create({
    data: {
      name: '2025/2026',
      startDate: date('2025-07-14'),
      endDate: date('2026-06-30'),
      isActive: false,
    },
  });
  await prisma.semester.createMany({
    data: [
      {
        academicYearId: prevYear.id,
        type: 'ODD',
        startDate: date('2025-07-14'),
        endDate: date('2025-12-20'),
        isActive: false,
      },
      {
        academicYearId: prevYear.id,
        type: 'EVEN',
        startDate: date('2026-01-05'),
        endDate: date('2026-06-30'),
        isActive: false,
      },
    ],
  });

  const academicYear = await prisma.academicYear.create({
    data: {
      name: '2026/2027',
      startDate: date('2026-07-13'),
      endDate: date('2027-06-30'),
      isActive: true,
    },
  });
  const activeSemester = await prisma.semester.create({
    data: {
      academicYearId: academicYear.id,
      type: 'ODD',
      startDate: date('2026-07-13'),
      endDate: date('2026-12-31'),
      isActive: true,
    },
  });
  await prisma.semester.create({
    data: {
      academicYearId: academicYear.id,
      type: 'EVEN',
      startDate: date('2027-01-04'),
      endDate: date('2027-06-30'),
      isActive: false,
    },
  });

  const basePredicates = [
    { label: 'A', minScore: '90', description: 'Sangat Baik' },
    { label: 'B', minScore: '80', description: 'Baik' },
    { label: 'C', minScore: '70', description: 'Cukup' },
    { label: 'D', minScore: '0', description: 'Perlu Bimbingan' },
  ];
  await prisma.gradePredicate.createMany({
    data: [
      ...basePredicates.map((p) => ({ ...p, academicYearId: prevYear.id })),
      ...basePredicates.map((p) => ({ ...p, academicYearId: academicYear.id })),
    ],
  });

  if (!SEED_DEMO_DATA) {
    return { admin, academicYear, activeSemester, skippedDemo: true };
  }

  // 3. Mata Pelajaran (12 mapel)
  const subjectsByCode = {};
  for (const s of SUBJECTS) {
    subjectsByCode[s.code] = await prisma.subject.create({ data: s });
  }

  // 4. Guru (24 guru: guru1..guru24@stag.id) dibuat batch agar cepat
  const teacherUserPayloads = TEACHERS.map((t, i) => ({
    email: `guru${i + 1}@${EMAIL_DOMAIN}`,
    role: 'TEACHER',
    name: t.name,
    passwordHash: userHash,
  }));
  await prisma.user.createMany({ data: teacherUserPayloads });
  const teacherUsers = await prisma.user.findMany({
    where: { role: 'TEACHER' },
    select: { id: true, email: true, name: true },
  });
  const teacherUserByEmail = new Map(teacherUsers.map((u) => [u.email, u]));

  await prisma.teacher.createMany({
    data: TEACHERS.map((t, i) => ({
      userId: teacherUserByEmail.get(`guru${i + 1}@${EMAIL_DOMAIN}`).id,
      employeeNumber: t.employeeNumber,
      isHomeroomTeacher: false,
    })),
  });
  const dbTeachers = await prisma.teacher.findMany({
    select: { id: true, userId: true, employeeNumber: true },
  });
  const teacherByNip = new Map(dbTeachers.map((t) => [t.employeeNumber, t]));

  const teachers = TEACHERS.map((t, i) => {
    const email = `guru${i + 1}@${EMAIL_DOMAIN}`;
    const saved = teacherByNip.get(t.employeeNumber);
    return {
      ...saved,
      name: t.name,
      email,
      subjectCode: t.subjectCode,
      team: t.team,
    };
  });
  const teacherByTeamSubject = {};
  for (const t of teachers) {
    teacherByTeamSubject[`${t.team}|${t.subjectCode}`] = t;
  }

  // 5. Siswa (150 siswa: 6 kelas x 25 siswa, email siswa1..siswa150@stag.id) dibuat batch
  const rawStudents = [];
  let studentCounter = 0;
  for (const cls of CLASSES) {
    for (const s of cls.students) {
      studentCounter += 1;
      rawStudents.push({
        ...s,
        email: `siswa${studentCounter}@${EMAIL_DOMAIN}`,
        className: cls.name,
        gradeLevel: cls.gradeLevel,
      });
    }
  }

  await createManyChunked(
    prisma.user,
    rawStudents.map((s) => ({
      email: s.email,
      role: 'STUDENT',
      name: s.name,
      passwordHash: userHash,
    })),
  );
  const studentUsers = await prisma.user.findMany({
    where: { role: 'STUDENT' },
    select: { id: true, email: true },
  });
  const studentUserByEmail = new Map(studentUsers.map((u) => [u.email, u]));

  await createManyChunked(
    prisma.student,
    rawStudents.map((s) => ({
      userId: studentUserByEmail.get(s.email).id,
      nis: s.nis,
      birthDate: date(s.birthDate),
      phone: s.phone,
    })),
  );
  const dbStudents = await prisma.student.findMany({
    select: { id: true, userId: true, nis: true },
  });
  const studentRowByNis = new Map(dbStudents.map((s) => [s.nis, s]));

  const studentsByNis = {};
  const allStudents = [];
  for (const s of rawStudents) {
    const saved = studentRowByNis.get(s.nis);
    const enriched = {
      ...saved,
      name: s.name,
      email: s.email,
      className: s.className,
      gradeLevel: s.gradeLevel,
    };
    studentsByNis[s.nis] = enriched;
    allStudents.push(enriched);
  }

  // 6. Wali Murid (135 wali murid, 15 pasang kakak-adik, email wali1..wali135@stag.id) dibuat batch
  const secondSiblingMap = new Map(SIBLING_PAIRS.map(([first, second]) => [second, first]));
  const siblingToSecondChild = new Map(SIBLING_PAIRS);

  const guardianSpecs = [];
  let guardianCounter = 0;
  for (const student of allStudents) {
    if (secondSiblingMap.has(student.nis)) continue;
    guardianCounter += 1;
    const lastName = student.name.split(' ').slice(-1)[0];
    const firstName = GUARDIAN_FIRST_NAMES[(guardianCounter - 1) % GUARDIAN_FIRST_NAMES.length];
    const relationship =
      guardianCounter % 7 === 0 ? 'Wali' : guardianCounter % 2 === 0 ? 'Ibu' : 'Ayah';
    const childrenNis = [student.nis];
    if (siblingToSecondChild.has(student.nis)) {
      childrenNis.push(siblingToSecondChild.get(student.nis));
    }
    guardianSpecs.push({
      email: `wali${guardianCounter}@${EMAIL_DOMAIN}`,
      name: `${firstName} ${lastName}`,
      phone: `08123456${String(7800 + guardianCounter).padStart(4, '0')}`,
      relationship,
      childrenNis,
    });
  }

  await createManyChunked(
    prisma.user,
    guardianSpecs.map((g) => ({
      email: g.email,
      role: 'GUARDIAN',
      name: g.name,
      passwordHash: userHash,
    })),
  );
  const guardianUsers = await prisma.user.findMany({
    where: { role: 'GUARDIAN' },
    select: { id: true, email: true },
  });
  const guardianUserByEmail = new Map(guardianUsers.map((u) => [u.email, u]));

  await createManyChunked(
    prisma.guardian,
    guardianSpecs.map((g) => ({
      userId: guardianUserByEmail.get(g.email).id,
      phone: g.phone,
    })),
  );
  const dbGuardians = await prisma.guardian.findMany({
    select: { id: true, userId: true },
  });
  const guardianRowByUserId = new Map(dbGuardians.map((g) => [g.userId, g]));

  const studentGuardianRows = [];
  const guardianByStudentNis = {};
  for (const g of guardianSpecs) {
    const userId = guardianUserByEmail.get(g.email).id;
    const saved = guardianRowByUserId.get(userId);
    for (const nis of g.childrenNis) {
      studentGuardianRows.push({
        studentId: studentsByNis[nis].id,
        guardianId: saved.id,
        relationship: g.relationship,
      });
      guardianByStudentNis[nis] = saved;
    }
  }
  await createManyChunked(prisma.studentGuardian, studentGuardianRows);

  // 7. Fasilitas (12 Ruangan + 4 Barang)
  const roomsByClassName = {};
  for (const cls of CLASSES) {
    roomsByClassName[cls.name] = await prisma.facility.create({
      data: { name: cls.room, type: 'ROOM', quantity: 1 },
    });
  }
  const facilities = {
    labBio: await prisma.facility.create({
      data: { name: 'Laboratorium Biologi', type: 'ROOM', quantity: 1 },
    }),
    labFis: await prisma.facility.create({
      data: { name: 'Laboratorium Fisika', type: 'ROOM', quantity: 1 },
    }),
    labKim: await prisma.facility.create({
      data: { name: 'Laboratorium Kimia', type: 'ROOM', quantity: 1 },
    }),
    labKom1: await prisma.facility.create({
      data: { name: 'Laboratorium Komputer 1', type: 'ROOM', quantity: 1 },
    }),
    labKom2: await prisma.facility.create({
      data: { name: 'Laboratorium Komputer 2', type: 'ROOM', quantity: 1 },
    }),
    hall: await prisma.facility.create({
      data: { name: 'Aula Santa Agnes', type: 'ROOM', quantity: 1 },
    }),
    projector: await prisma.facility.create({
      data: { name: 'Proyektor Epson', type: 'ITEM', quantity: 6 },
    }),
    soundSystem: await prisma.facility.create({
      data: { name: 'Sound System Portable', type: 'ITEM', quantity: 3 },
    }),
    camera: await prisma.facility.create({
      data: { name: 'Kamera DSLR Sekolah', type: 'ITEM', quantity: 3 },
    }),
    microscope: await prisma.facility.create({
      data: { name: 'Set Mikroskop Praktikum', type: 'ITEM', quantity: 5 },
    }),
  };

  // 8. Kelas, Anggota Kelas, Penugasan Guru (48 penugasan dengan 24 guru), dan Komponen Nilai
  const classData = {};
  const allAssignments = [];

  for (const cls of CLASSES) {
    const homeroomTeacher = teachers[cls.homeroomIndex];
    const classGroup = await prisma.classGroup.create({
      data: {
        academicYearId: academicYear.id,
        name: cls.name,
        gradeLevel: cls.gradeLevel,
        capacity: 36,
        homeroomTeacherId: homeroomTeacher.id,
      },
    });

    await prisma.classMember.createMany({
      data: cls.students.map((s) => ({
        studentId: studentsByNis[s.nis].id,
        classGroupId: classGroup.id,
      })),
    });

    const assignments = [];
    for (const code of cls.subjectCodes) {
      const subject = subjectsByCode[code];
      const teacher = teacherByTeamSubject[`${cls.teacherTeam}|${code}`];
      const assignment = await prisma.teachingAssignment.create({
        data: {
          teacherId: teacher.id,
          subjectId: subject.id,
          classGroupId: classGroup.id,
          semesterId: activeSemester.id,
        },
      });
      const compDefs = PRACTICE_SUBJECTS.has(code) ? PRACTICE_COMPONENTS : DEFAULT_COMPONENTS;
      const components = [];
      for (const comp of compDefs) {
        components.push(
          await prisma.gradeComponent.create({
            data: {
              teachingAssignmentId: assignment.id,
              name: comp.name,
              weight: comp.weight,
            },
          }),
        );
      }
      const enrichedAssignment = {
        ...assignment,
        subjectCode: code,
        subjectName: subject.name,
        className: cls.name,
        components,
      };
      assignments.push(enrichedAssignment);
      allAssignments.push(enrichedAssignment);
    }

    classData[cls.name] = {
      config: cls,
      classGroup,
      homeroomTeacher,
      defaultRoom: roomsByClassName[cls.name],
      labKomputer: cls.labKomKey ? facilities[cls.labKomKey] : null,
      assignments,
      slots: [],
      slotByDayStart: {},
    };
  }

  // Sinkronkan Teacher.isHomeroomTeacher berdasarkan tahun ajaran aktif (BUSINESS_RULES 1).
  await prisma.$transaction([
    prisma.teacher.updateMany({ data: { isHomeroomTeacher: false } }),
    prisma.teacher.updateMany({
      where: { homeroomClasses: { some: { academicYear: { isActive: true } } } },
      data: { isHomeroomTeacher: true },
    }),
  ]);

  // 9. Jadwal Mingguan Bebas Bentrok (6 kelas x 20 slot = 120 ScheduleSlot)
  const slotPlans = buildConflictFreeSchedule(classData);
  for (const plan of slotPlans) {
    const slot = await prisma.scheduleSlot.create({
      data: {
        teachingAssignmentId: plan.assignment.id,
        roomId: plan.roomId,
        dayOfWeek: plan.dayOfWeek,
        startTime: time(plan.start),
        endTime: time(plan.end),
      },
    });
    const enrichedSlot = {
      ...slot,
      className: plan.className,
      subjectCode: plan.assignment.subjectCode,
      teacherId: plan.assignment.teacherId,
      start: plan.start,
      end: plan.end,
    };
    classData[plan.className].slots.push(enrichedSlot);
    classData[plan.className].slotByDayStart[`${plan.dayOfWeek}-${plan.start}`] = enrichedSlot;
  }

  // 10. Pengajuan Izin (60 pengajuan sepanjang Juli - Desember 2026: 42 APPROVED, 9 REJECTED, 9 PENDING)
  const approvedLeaveDates = new Set();
  const approvedLeaveSchedule = [
    ['2026-07-22', '2026-07-22', 'Demam tinggi, istirahat sesuai anjuran dokter.'],
    ['2026-07-29', '2026-07-30', 'Mengikuti lomba olimpiade sains tingkat provinsi.'],
    ['2026-08-05', '2026-08-05', 'Kontrol kesehatan rutin di rumah sakit.'],
    ['2026-08-11', '2026-08-12', 'Sakit flu dan radang tenggorokan.'],
    ['2026-08-20', '2026-08-20', 'Menghadiri upacara duka keluarga.'],
    ['2026-08-27', '2026-08-28', 'Mewakili sekolah dalam lomba debat bahasa Inggris.'],
    ['2026-09-02', '2026-09-02', 'Sakit perut akut, surat dokter terlampir.'],
    ['2026-09-08', '2026-09-08', 'Lomba paduan suara tingkat kota Surabaya.'],
    ['2026-09-14', '2026-09-15', 'Sakit demam berdarah ringan, rawat jalan.'],
    ['2026-09-30', '2026-09-30', 'Keperluan administrasi kependudukan keluarga.'],
    ['2026-10-06', '2026-10-07', 'Mengikuti kejuaraan bulu tangkis antar-SMA.'],
    ['2026-10-12', '2026-10-12', 'Pemulihan pasca pencabutan gigi bungsu.'],
    ['2026-10-16', '2026-10-16', 'Sakit migrain berat sejak pagi.'],
    ['2026-10-21', '2026-10-22', 'Mengikuti kompetisi karya tulis ilmiah.'],
    ['2026-10-28', '2026-10-28', 'Acara pernikahan kakak kandung.'],
    ['2026-11-03', '2026-11-03', 'Sakit batuk dan demam ringan.'],
    ['2026-11-09', '2026-11-10', 'Lomba basket DBL mewakili sekolah.'],
    ['2026-11-12', '2026-11-12', 'Tes wawancara beasiswa perguruan tinggi.'],
    ['2026-11-17', '2026-11-17', 'Kontrol ortodonti dan kesehatan mata.'],
    ['2026-11-19', '2026-11-20', 'Sakit tipes ringan, rekomendasi istirahat 2 hari.'],
    ['2026-11-24', '2026-11-24', 'Mengikuti kegiatan pelayanan paroki.'],
  ];

  const leaveRows = [];
  // 42 APPROVED (7 siswa per kelas)
  for (const [ci, cls] of CLASSES.entries()) {
    const homeroom = classData[cls.name].homeroomTeacher;
    for (let k = 0; k < 7; k += 1) {
      const student = studentsByNis[cls.students[k * 3].nis];
      const guardian = guardianByStudentNis[student.nis];
      const [from, to, reason] = approvedLeaveSchedule[(ci * 7 + k) % approvedLeaveSchedule.length];
      leaveRows.push({
        studentId: student.id,
        guardianId: guardian.id,
        verifierId: homeroom.id,
        startDate: date(from),
        endDate: date(to),
        reason,
        status: 'APPROVED',
        rejectionReason: null,
      });
      const cur = date(from);
      const end = date(to);
      while (cur <= end) {
        approvedLeaveDates.add(`${student.id}|${toIsoDate(cur)}`);
        cur.setUTCDate(cur.getUTCDate() + 1);
      }
    }
  }

  // 9 REJECTED historis
  const rejectedReasons = [
    ['2026-08-14', 'Berlibur ke luar kota bersama keluarga.', 'Izin wisata di hari efektif belajar tidak dapat disetujui.'],
    ['2026-09-17', 'Menemani saudara berbelanja.', 'Alasan tidak mendesak menjelang Penilaian Tengah Semester.'],
    ['2026-10-15', 'Acara keluarga di luar jadwal libur.', 'Pada tanggal tersebut terdapat ulangan harian dan praktikum wajib.'],
    ['2026-11-06', 'Kelelahan setelah kegiatan pribadi.', 'Mohon melampirkan keterangan dokter apabila siswa sedang sakit.'],
    ['2026-11-23', 'Keperluan pribadi di pagi hari.', 'Alasan kurang jelas dan belum disertai keterangan pendukung.'],
    ['2026-12-09', 'Istirahat di rumah.', 'Siswa terjadwal mengikuti kegiatan remidi di sekolah.'],
    ['2026-10-29', 'Mengantar kerabat ke bandara.', 'Tidak termasuk kategori izin mendesak pada jam KBM.'],
    ['2026-11-16', 'Keperluan acara komunitas di luar sekolah.', 'Belum melampirkan surat undangan resmi kegiatan.'],
    ['2026-09-04', 'Bangun kesiangan.', 'Keterlambatan bukan alasan pengajuan izin satu hari penuh.'],
  ];
  for (let i = 0; i < 9; i += 1) {
    const cls = CLASSES[i % CLASSES.length];
    const student = studentsByNis[cls.students[10 + i].nis];
    const guardian = guardianByStudentNis[student.nis];
    const homeroom = classData[cls.name].homeroomTeacher;
    const [on, reason, rejectionReason] = rejectedReasons[i];
    leaveRows.push({
      studentId: student.id,
      guardianId: guardian.id,
      verifierId: homeroom.id,
      startDate: date(on),
      endDate: date(on),
      reason,
      status: 'REJECTED',
      rejectionReason,
    });
  }

  // 9 PENDING (mendatang Desember 2026 agar tiap wali kelas punya antrean verifikasi)
  const pendingSpecs = [
    ['2026-12-18', '2026-12-18', 'Mengikuti lomba paduan suara Natal tingkat kota.'],
    ['2026-12-18', '2026-12-19', 'Menghadiri perayaan keluarga di Malang.'],
    ['2026-12-18', '2026-12-18', 'Kontrol kesehatan di dokter spesialis.'],
    ['2026-12-21', '2026-12-21', 'Keperluan pengurusan paspor keluarga.'],
    ['2026-12-18', '2026-12-18', 'Kunjungan kampus dan konsultasi jurusan.'],
    ['2026-12-18', '2026-12-19', 'Sakit demam, surat dokter menyusul.'],
    ['2026-12-22', '2026-12-22', 'Pelayanan misa Natal paroki setempat.'],
    ['2026-12-21', '2026-12-22', 'Kontrol perawatan gigi rutin.'],
    ['2026-12-23', '2026-12-23', 'Pendampingan lomba karya ilmiah remaja.'],
  ];
  for (let i = 0; i < 9; i += 1) {
    const cls = CLASSES[i % CLASSES.length];
    const student = studentsByNis[cls.students[2 + i].nis];
    const guardian = guardianByStudentNis[student.nis];
    const [from, to, reason] = pendingSpecs[i];
    leaveRows.push({
      studentId: student.id,
      guardianId: guardian.id,
      verifierId: null,
      startDate: date(from),
      endDate: date(to),
      reason,
      status: 'PENDING',
      rejectionReason: null,
    });
  }
  await prisma.leaveRequest.createMany({ data: leaveRows });

  // 11. Perubahan Jadwal Sepanjang 1 Semester + Minggu Ini/Depan (24 ScheduleChange)
  const findFreeSubstituteTeacher = (dayOfWeek, start, excludeTeacherId, preferredSubjectCode) => {
    const busyIds = new Set();
    for (const cls of Object.values(classData)) {
      const s = cls.slotByDayStart[`${dayOfWeek}-${start}`];
      if (s) busyIds.add(s.teacherId);
    }
    // Prioritaskan guru mapel sejenis yang sedang kosong; jika tidak ada, ambil guru lain yang kosong.
    const sameSubject = teachers.find(
      (t) =>
        t.id !== excludeTeacherId &&
        t.subjectCode === preferredSubjectCode &&
        !busyIds.has(t.id),
    );
    if (sameSubject) return sameSubject;
    return (
      teachers.find((t) => t.id !== excludeTeacherId && !busyIds.has(t.id)) ??
      teachers.find((t) => t.id !== excludeTeacherId)
    );
  };

  const scheduleChangeSpecs = [
    { cls: 'X-1', day: 'MONDAY', start: '07:00', on: '2026-07-27', type: 'SUBSTITUTE', note: 'Guru mengikuti MGMP tingkat kota, digantikan guru sejawat.' },
    { cls: 'X-2', day: 'TUESDAY', start: '08:45', on: '2026-08-04', type: 'CANCEL', note: 'Guru dinas luar mendampingi lomba siswa.' },
    { cls: 'XI-1', day: 'WEDNESDAY', start: '10:30', on: '2026-08-12', type: 'RESCHEDULE', note: 'Dipindah ke Laboratorium Biologi untuk pengamatan mikroskop.', room: facilities.labBio, newStart: '14:30', newEnd: '16:00' },
    { cls: 'XI-2', day: 'THURSDAY', start: '07:00', on: '2026-08-27', type: 'SUBSTITUTE', note: 'Guru izin sakit, pembelajaran tetap berjalan dengan guru pengganti.' },
    { cls: 'XII-1', day: 'FRIDAY', start: '10:30', on: '2026-09-04', type: 'RESCHEDULE', note: 'Praktikum dipindah ke Laboratorium Fisika sesi siang.', room: facilities.labFis, newStart: '14:30', newEnd: '16:00' },
    { cls: 'XII-2', day: 'MONDAY', start: '08:45', on: '2026-09-14', type: 'CANCEL', note: 'Persiapan ruangan PTS Ganjil.' },
    { cls: 'X-1', day: 'TUESDAY', start: '10:30', on: '2026-09-29', type: 'RESCHEDULE', note: 'Praktikum titrasi dipindah ke Laboratorium Kimia.', room: facilities.labKim, newStart: '14:30', newEnd: '16:00' },
    { cls: 'X-1', day: 'WEDNESDAY', start: '07:00', on: '2026-10-07', type: 'SUBSTITUTE', note: 'Guru menghadiri seminar kurikulum merdeka.' },
    { cls: 'X-2', day: 'THURSDAY', start: '10:30', on: '2026-10-15', type: 'RESCHEDULE', note: 'Pindah ke Aula untuk pemutaran video pembelajaran.', room: facilities.hall, newStart: '14:30', newEnd: '16:00' },
    { cls: 'XI-1', day: 'FRIDAY', start: '07:00', on: '2026-10-23', type: 'CANCEL', note: 'Guru mengikuti rapat koordinasi panitia retret.' },
    { cls: 'XI-2', day: 'MONDAY', start: '12:45', on: '2026-10-26', type: 'SUBSTITUTE', note: 'Guru menghadiri pembekalan lomba Bulan Bahasa.' },
    { cls: 'XI-2', day: 'TUESDAY', start: '12:45', on: '2026-11-03', type: 'SUBSTITUTE', note: 'Guru mendampingi kegiatan studi banding.' },
    { cls: 'XII-1', day: 'THURSDAY', start: '08:45', on: '2026-11-12', type: 'RESCHEDULE', note: 'Pindah lintas hari ke Sabtu pagi untuk simulasi ujian.', newDate: '2026-11-14', room: facilities.labKom2, newStart: '08:00', newEnd: '09:30' },
    { cls: 'XII-2', day: 'WEDNESDAY', start: '12:45', on: '2026-11-18', type: 'CANCEL', note: 'Guru menghadiri pelatihan penilaian rapor digital.' },
    { cls: 'X-1', day: 'MONDAY', start: '08:45', on: '2026-11-23', type: 'SUBSTITUTE', note: 'Guru berhalangan hadir, digantikan rekan sejawat.' },
    { cls: 'X-2', day: 'WEDNESDAY', start: '07:00', on: '2026-11-25', type: 'SUBSTITUTE', note: 'Guru menjadi panitia upacara Hari Guru Nasional.' },
    { cls: 'XI-1', day: 'TUESDAY', start: '07:00', on: '2026-11-24', type: 'CANCEL', note: 'Persiapan kegiatan Hari Guru Nasional.' },
    { cls: 'XII-1', day: 'MONDAY', start: '10:30', on: '2026-11-30', type: 'RESCHEDULE', note: 'Bedah kisi-kisi PAS dipindah ke Aula Santa Agnes.', room: facilities.hall, newStart: '14:30', newEnd: '16:00' },
    // Aktif minggu ini & minggu depan (Desember 2026) agar langsung terlihat di layar jadwal
    { cls: 'X-1', day: 'THURSDAY', start: '07:00', on: '2026-12-17', type: 'SUBSTITUTE', note: 'Guru menjadi juri Class Meeting, digantikan guru lain.' },
    { cls: 'XI-2', day: 'THURSDAY', start: '08:45', on: '2026-12-17', type: 'SUBSTITUTE', note: 'Guru mendampingi lomba futsal antar kelas.' },
    { cls: 'X-2', day: 'FRIDAY', start: '08:45', on: '2026-12-18', type: 'RESCHEDULE', note: 'Dipindah ke Aula untuk refleksi akhir semester.', room: facilities.hall, newStart: '14:30', newEnd: '16:00' },
    { cls: 'XII-2', day: 'FRIDAY', start: '10:30', on: '2026-12-18', type: 'SUBSTITUTE', note: 'Guru mengikuti rapat verifikasi nilai rapor.' },
    { cls: 'XI-1', day: 'MONDAY', start: '07:00', on: '2026-12-21', type: 'CANCEL', note: 'Libur semester ganjil dimulai, kelas ditiadakan.' },
    { cls: 'XII-1', day: 'TUESDAY', start: '10:30', on: '2026-12-22', type: 'RESCHEDULE', note: 'Pengayaan UTBK dipindah ke Lab Komputer 2.', room: facilities.labKom2, newStart: '14:30', newEnd: '16:00' },
  ];

  const cancelledSlotDates = new Set();
  for (const c of scheduleChangeSpecs) {
    const slot = classData[c.cls].slotByDayStart[`${c.day}-${c.start}`];
    if (!slot) continue;
    if (weekdayOf(c.on) !== slot.dayOfWeek) {
      throw new Error(`Tanggal ${c.on} tidak cocok dengan hari slot ${slot.dayOfWeek}.`);
    }
    const extra = {};
    if (c.type === 'SUBSTITUTE') {
      const sub = findFreeSubstituteTeacher(c.day, c.start, slot.teacherId, slot.subjectCode);
      extra.substituteTeacherId = sub.id;
    } else if (c.type === 'RESCHEDULE') {
      if (c.room) extra.newRoomId = c.room.id;
      if (c.newStart && c.newEnd) {
        extra.newStartTime = time(c.newStart);
        extra.newEndTime = time(c.newEnd);
      }
      if (c.newDate) extra.newDate = date(c.newDate);
    } else if (c.type === 'CANCEL') {
      cancelledSlotDates.add(`${slot.id}|${c.on}`);
    }
    await prisma.scheduleChange.create({
      data: {
        scheduleSlotId: slot.id,
        type: c.type,
        date: date(c.on),
        description: c.note,
        ...extra,
      },
    });
  }

  // 12. Sesi Mengajar (Jurnal) & Presensi 1 Semester Penuh (14 Jul - 11 Des 2026)
  // 95 hari efektif x 6 kelas x 4 jam = ~2.275 sesi x 25 siswa = ~56.875 baris presensi!
  const schoolDays = getSchoolDays('2026-07-14', '2026-12-11');
  const sessionRows = [];
  const sessionMeta = [];

  for (const cls of CLASSES) {
    const meetingCounterBySubject = {};
    for (const iso of schoolDays) {
      const dayOfWeek = weekdayOf(iso);
      for (const [start] of PERIODS) {
        const slot = classData[cls.name].slotByDayStart[`${dayOfWeek}-${start}`];
        if (!slot) continue;
        if (cancelledSlotDates.has(`${slot.id}|${iso}`)) continue;

        const code = slot.subjectCode;
        meetingCounterBySubject[code] = (meetingCounterBySubject[code] || 0) + 1;
        const meetingNo = meetingCounterBySubject[code];
        const topics = SUBJECT_TOPICS[code] || ['Pembahasan materi pembelajaran'];
        const topic = topics[(meetingNo - 1) % topics.length];

        sessionRows.push({
          scheduleSlotId: slot.id,
          date: date(iso),
          journal: `Pertemuan ${meetingNo}: ${topic}`,
        });
        sessionMeta.push({
          scheduleSlotId: slot.id,
          iso,
          className: cls.name,
        });
      }
    }
  }

  await createManyChunked(prisma.lessonSession, sessionRows, 1000);

  const createdSessions = await prisma.lessonSession.findMany({
    select: { id: true, scheduleSlotId: true, date: true },
  });
  const sessionIdMap = new Map(
    createdSessions.map((s) => [`${s.scheduleSlotId}|${toIsoDate(s.date)}`, s.id]),
  );

  const attendanceRows = [];
  for (const [idx, meta] of sessionMeta.entries()) {
    const sessionId = sessionIdMap.get(`${meta.scheduleSlotId}|${meta.iso}`);
    if (!sessionId) continue;
    const students = classData[meta.className].config.students.map((s) => studentsByNis[s.nis]);
    for (const [si, student] of students.entries()) {
      let status = 'PRESENT';
      if (approvedLeaveDates.has(`${student.id}|${meta.iso}`)) {
        status = 'EXCUSED';
      } else {
        // Pola deterministik realistis: ~93% hadir, ~3% sakit, ~2% izin, ~2% alpa.
        const hash = (idx * 31 + si * 17 + student.id * 13) % 100;
        if (hash < 2) status = 'ABSENT';
        else if (hash < 5) status = 'SICK';
        else if (hash < 7) status = 'EXCUSED';
      }
      attendanceRows.push({
        sessionId,
        studentId: student.id,
        status,
      });
    }
  }
  await createManyChunked(prisma.attendance, attendanceRows, 5000);

  // 13. Nilai Per Komponen & Penilaian Detail (Tugas 1-3, Ulangan 1-2, UTS, UAS, Praktik)
  const scoreRows = [];
  const assessmentScoreRows = [];
  let totalAssessments = 0;

  for (const [classIdx, cls] of CLASSES.entries()) {
    const students = cls.students.map((s) => studentsByNis[s.nis]);
    for (const [ai, assignment] of classData[cls.name].assignments.entries()) {
      for (const [ci, component] of assignment.components.entries()) {
        const compLower = component.name.toLowerCase();
        const hasDetail = compLower === 'tugas' || compLower === 'ulangan';
        const detailCount = compLower === 'tugas' ? 3 : compLower === 'ulangan' ? 2 : 0;

        const createdAssessments = [];
        if (hasDetail) {
          for (let seq = 1; seq <= detailCount; seq += 1) {
            const assessment = await prisma.gradeAssessment.create({
              data: {
                teachingAssignmentId: assignment.id,
                gradeComponentId: component.id,
                sequence: seq,
                title: `${component.name} ${seq}`,
              },
            });
            createdAssessments.push(assessment);
            totalAssessments += 1;
          }
        }

        for (const [si, student] of students.entries()) {
          // 2 siswa terakhir di 2 mapel pertama belum punya nilai UAS (contoh "nilai belum lengkap").
          if (component.name === 'UAS' && si >= STUDENTS_PER_CLASS - 2 && ai < 2) {
            continue;
          }

          const studentBase = 72 + ((si * 5 + classIdx * 3) % 23);
          const subjectOffset = ((ai * 7 + ci * 4) % 9) - 4;
          const base = Math.max(62, Math.min(98, studentBase + subjectOffset));

          let componentValue = base;
          if (hasDetail) {
            const parts = createdAssessments.map((_, idx) => {
              const delta = idx === 0 ? -3 : idx === 1 ? 2 : 1;
              return Math.max(60, Math.min(100, base + delta));
            });
            for (const [idx, assessment] of createdAssessments.entries()) {
              assessmentScoreRows.push({
                assessmentId: assessment.id,
                studentId: student.id,
                value: parts[idx],
              });
            }
            componentValue = round2(parts.reduce((a, b) => a + b, 0) / parts.length);
          }

          const inputDateIso =
            component.name === 'UTS'
              ? '2026-10-02'
              : component.name === 'UAS'
                ? '2026-12-11'
                : component.name === 'Praktik'
                  ? '2026-11-20'
                  : '2026-11-26';

          scoreRows.push({
            studentId: student.id,
            teachingAssignmentId: assignment.id,
            gradeComponentId: component.id,
            value: componentValue,
            inputDate: date(inputDateIso),
          });
        }
      }
    }
  }
  await createManyChunked(prisma.gradeAssessmentScore, assessmentScoreRows, 3000);
  await createManyChunked(prisma.score, scoreRows, 3000);

  // 14. Tugas dari Guru (F-JDW-08): 66 tugas (48 historis + 18 tenggat dekat & mendatang)
  const taskRows = [];
  const historicalTaskDueDates = [
    '2026-08-07',
    '2026-08-28',
    '2026-09-16',
    '2026-10-09',
    '2026-10-30',
    '2026-11-13',
    '2026-11-27',
  ];
  for (const [ai, assignment] of allAssignments.entries()) {
    const dueIso = historicalTaskDueDates[ai % historicalTaskDueDates.length];
    const topics = SUBJECT_TOPICS[assignment.subjectCode] || ['Materi Pokok'];
    const topic = topics[ai % topics.length];
    taskRows.push({
      teachingAssignmentId: assignment.id,
      title: `Latihan ${assignment.subjectName}: ${topic}`,
      description: 'Kerjakan secara mandiri di buku tugas dan kumpulkan saat jam pelajaran.',
      dueDate: date(dueIso),
      dueTime: time('15:00'),
    });
  }

  const upcomingTaskTemplates = [
    {
      offsetIdx: 0,
      title: 'Refleksi dan Portofolio Akhir Semester',
      description: 'Kumpulkan rangkuman materi dan refleksi belajar semester ganjil.',
      dueDate: '2026-12-18',
      dueTime: '12:00',
    },
    {
      offsetIdx: 1,
      title: 'Perbaikan dan Pengayaan Nilai PAS',
      description: 'Kerjakan paket soal pengayaan untuk melengkapi portofolio akhir semester.',
      dueDate: '2026-12-21',
      dueTime: '15:00',
    },
    {
      offsetIdx: 2,
      title: 'Persiapan Materi Awal Semester Genap',
      description: 'Baca bab pertama semester genap dan catat pertanyaan diskusi.',
      dueDate: '2026-12-29',
      dueTime: '17:00',
    },
  ];
  for (const cls of CLASSES) {
    const assignments = classData[cls.name].assignments;
    for (const tpl of upcomingTaskTemplates) {
      const assignment = assignments[tpl.offsetIdx % assignments.length];
      taskRows.push({
        teachingAssignmentId: assignment.id,
        title: `${tpl.title} (${assignment.subjectName})`,
        description: tpl.description,
        dueDate: date(tpl.dueDate),
        dueTime: time(tpl.dueTime),
      });
    }
  }
  await prisma.task.createMany({ data: taskRows });

  // 15. Jenis Pelanggaran & Catatan Pelanggaran (120 kasus sepanjang 1 semester)
  const savedViolationTypes = [];
  for (const vt of VIOLATION_TYPES) {
    savedViolationTypes.push(await prisma.violationType.create({ data: vt }));
  }

  const violationDates = [
    '2026-07-21', '2026-07-28', '2026-08-03', '2026-08-10', '2026-08-19', '2026-08-26',
    '2026-09-01', '2026-09-07', '2026-09-15', '2026-09-29', '2026-10-05', '2026-10-13',
    '2026-10-20', '2026-10-27', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-24',
    '2026-11-30', '2026-12-10',
  ];
  const violationNotes = [
    'Terlambat 15 menit saat bel masuk berbunyi.',
    'Tidak memakai dasi dan ikat pinggang sesuai ketentuan.',
    'Tidak membawa buku paket saat jam pelajaran berlangsung.',
    'Mengoperasikan ponsel tanpa izin di tengah penjelasan materi.',
    'Potongan rambut melebihi batas kerapian sekolah.',
    'Keluar kelas melewati jam istirahat tanpa surat izin piket.',
    'Tidak mengikuti dua jam pelajaran terakhir tanpa keterangan.',
    'Mencoret meja belajar di ruang kelas.',
  ];
  const violationRows = [];
  for (let i = 0; i < 120; i += 1) {
    const student = allStudents[(i * 11) % allStudents.length];
    const vtIdx = i % savedViolationTypes.length;
    const vt = savedViolationTypes[vtIdx];
    const reporter = teachers[i % teachers.length];
    violationRows.push({
      studentId: student.id,
      violationTypeId: vt.id,
      reporterId: reporter.id,
      date: date(violationDates[i % violationDates.length]),
      points: vt.points,
      description: violationNotes[vtIdx],
    });
  }
  await prisma.violation.createMany({ data: violationRows });

  // 16. Buku Penghubung (96 catatan: 16 per kelas dari wali kelas sepanjang 1 semester)
  const liaisonTemplates = [
    'Menunjukkan kemajuan belajar yang baik dan aktif dalam diskusi kelas.',
    'Mohon dukungan orang tua untuk mendampingi jadwal belajar rutin di rumah.',
    'Kehadiran sangat baik bulan ini, terus pertahankan kedisiplinan waktu.',
    'Perlu pendampingan tambahan dalam menyelesaikan tugas tepat waktu.',
    'Berperan aktif dalam kerja kelompok dan membantu teman di kelas.',
    'Mohon konfirmasi kebiasaan istirahat karena terlihat kurang fokus di jam pagi.',
    'Hasil PTS cukup memuaskan, siap ditingkatkan menjelang PAS.',
    'Sangat kooperatif dan bertanggung jawab dalam kegiatan kelas.',
  ];
  const liaisonDates = [
    '2026-07-31', '2026-08-14', '2026-08-28', '2026-09-11',
    '2026-10-02', '2026-10-16', '2026-11-06', '2026-11-20',
  ];
  const liaisonRows = [];
  for (const cls of CLASSES) {
    const homeroom = classData[cls.name].homeroomTeacher;
    for (let i = 0; i < 16; i += 1) {
      const student = studentsByNis[cls.students[i].nis];
      liaisonRows.push({
        studentId: student.id,
        homeroomTeacherId: homeroom.id,
        date: date(liaisonDates[i % liaisonDates.length]),
        content: `${student.name.split(' ')[0]}: ${liaisonTemplates[i % liaisonTemplates.length]}`,
      });
    }
  }
  await prisma.liaisonNote.createMany({ data: liaisonRows });

  // 17. Catatan Perkembangan Siswa (144 catatan: 24 per kelas sepanjang 1 semester)
  const progressTemplates = [
    'Cepat memahami konsep dasar dan mampu mengerjakan soal latihan secara mandiri.',
    'Aktif bertanya dan antusias saat diskusi kelompok maupun praktikum.',
    'Perlu latihan rutin pada soal penerapan agar lebih teliti menghitung.',
    'Kemampuan presentasi meningkat pesat dibandingkan awal semester.',
    'Catatan rapi dan konsisten mengumpulkan tugas sebelum tenggat.',
    'Perlu menambah kepercayaan diri saat menyampaikan pendapat di depan kelas.',
  ];
  const progressDates = [
    '2026-08-06', '2026-08-21', '2026-09-10', '2026-10-08', '2026-11-05', '2026-11-26',
  ];
  const progressRows = [];
  for (const [ci, cls] of CLASSES.entries()) {
    const assignments = classData[cls.name].assignments;
    for (let i = 0; i < 24; i += 1) {
      const student = studentsByNis[cls.students[i % cls.students.length].nis];
      const assignment = assignments[i % assignments.length];
      progressRows.push({
        studentId: student.id,
        teachingAssignmentId: assignment.id,
        date: date(progressDates[(i + ci) % progressDates.length]),
        content: progressTemplates[(i + ci) % progressTemplates.length],
      });
    }
  }
  await prisma.progressNote.createMany({ data: progressRows });

  // 18. Kalender Akademik (18 agenda mencakup 1 semester penuh + awal semester genap)
  await prisma.academicEvent.createMany({
    data: [
      { title: 'Masa Pengenalan Lingkungan Sekolah (MPLS)', type: 'ACTIVITY', startDate: date('2026-07-13'), endDate: date('2026-07-15'), description: 'Pengenalan sekolah bagi peserta didik baru kelas X.' },
      { title: 'Misa Pembukaan Tahun Ajaran 2026/2027', type: 'ACTIVITY', startDate: date('2026-07-17'), endDate: date('2026-07-17'), description: 'Misa syukur bersama seluruh warga SMAK Santa Agnes.' },
      { title: 'Upacara dan Lomba HUT RI ke-81', type: 'HOLIDAY', startDate: date('2026-08-17'), endDate: date('2026-08-17'), description: 'Peringatan Hari Kemerdekaan Republik Indonesia.' },
      { title: 'Libur Maulid Nabi Muhammad SAW', type: 'HOLIDAY', startDate: date('2026-08-25'), endDate: date('2026-08-25'), description: 'Hari libur nasional.' },
      { title: 'Pertemuan Orang Tua dan Wali Murid', type: 'ACTIVITY', startDate: date('2026-09-05'), endDate: date('2026-09-05'), description: 'Sosialisasi program akademik dan tata tertib semester ganjil.' },
      { title: 'Penilaian Tengah Semester (PTS) Ganjil', type: 'EXAM', startDate: date('2026-09-21'), endDate: date('2026-09-25'), description: 'Ujian tengah semester seluruh kelas X, XI, dan XII.' },
      { title: 'Pembagian Hasil PTS Ganjil', type: 'ACTIVITY', startDate: date('2026-10-09'), endDate: date('2026-10-09'), description: 'Evaluasi hasil belajar tengah semester bersama wali kelas.' },
      { title: 'Pekan Bulan Bahasa dan Sumpah Pemuda', type: 'ACTIVITY', startDate: date('2026-10-28'), endDate: date('2026-10-29'), description: 'Lomba literasi, pidato, dan drama antar kelas.' },
      { title: 'Retret Pembinaan Karakter Kelas X', type: 'ACTIVITY', startDate: date('2026-11-12'), endDate: date('2026-11-13'), description: 'Kegiatan retret dan penguatan karakter siswa kelas X.' },
      { title: 'Sosialisasi Peminatan Mapel Pilihan', type: 'ACTIVITY', startDate: date('2026-11-16'), endDate: date('2026-11-16'), description: 'Penjelasan survei dan paket mata pelajaran pilihan kelas XI.' },
      { title: 'Peringatan Hari Guru Nasional', type: 'ACTIVITY', startDate: date('2026-11-25'), endDate: date('2026-11-25'), description: 'Upacara dan apresiasi kepada seluruh pendidik.' },
      { title: 'Ulang Tahun SMAK Santa Agnes', type: 'ACTIVITY', startDate: date('2026-11-27'), endDate: date('2026-11-27'), description: 'Perayaan syukur, bazar siswa, dan pentas seni sekolah.' },
      { title: 'Penilaian Akhir Semester (PAS) Ganjil', type: 'EXAM', startDate: date('2026-12-01'), endDate: date('2026-12-08'), description: 'Ujian akhir semester ganjil seluruh tingkat.' },
      { title: 'Remidi dan Pengolahan Nilai Rapor', type: 'EXAM', startDate: date('2026-12-09'), endDate: date('2026-12-11'), description: 'Kesempatan perbaikan nilai bagi siswa yang belum tuntas.' },
      { title: 'Class Meeting Semester Ganjil', type: 'ACTIVITY', startDate: date('2026-12-14'), endDate: date('2026-12-17'), description: 'Pertandingan olahraga dan lomba kreativitas antar kelas.' },
      { title: 'Pembagian Rapor Semester Ganjil', type: 'ACTIVITY', startDate: date('2026-12-19'), endDate: date('2026-12-19'), description: 'Pengambilan rapor oleh wali murid pukul 08.00 - 11.30 WIB.' },
      { title: 'Libur Natal dan Tahun Baru', type: 'HOLIDAY', startDate: date('2026-12-21'), endDate: date('2027-01-02'), description: 'Libur akhir semester ganjil.' },
      { title: 'Hari Pertama Semester Genap 2026/2027', type: 'ACTIVITY', startDate: date('2027-01-04'), endDate: date('2027-01-04'), description: 'Awal kegiatan belajar mengajar semester genap.' },
    ],
  });

  // 19. Pengumuman (12 SCHOOL + 12 CLASS = 24 pengumuman sepanjang 1 semester)
  const schoolAnnouncements = [
    {
      authorId: admin.id,
      title: 'Selamat Datang di Tahun Ajaran 2026/2027',
      content: 'Selamat memulai semester ganjil. Seluruh siswa, guru, dan wali murid dapat memantau jadwal, presensi, nilai, serta tagihan melalui SIM Akademik.',
      date: '2026-07-13',
    },
    {
      authorId: admin2.id,
      title: 'Informasi Pembayaran SPP Semester Ganjil',
      content: 'Pembayaran SPP bulanan jatuh tempo setiap tanggal 10. Status pelunasan diperbarui berkala sesuai rekap yayasan.',
      date: '2026-07-20',
    },
    {
      authorId: admin.id,
      title: 'Tata Tertib Seragam dan Kehadiran Siswa',
      content: 'Gerbang sekolah ditutup pukul 07.00 WIB. Mohon memastikan seragam dan atribut lengkap setiap hari sekolah.',
      date: '2026-08-03',
    },
    {
      authorId: admin.id,
      title: 'Pendaftaran Ekstrakurikuler Semester Ganjil',
      content: 'Siswa kelas X dan XI wajib memilih minimal satu ekstrakurikuler (Paskibra, Paduan Suara, Basket, Robotika, Jurnalistik, atau PMR).',
      date: '2026-08-18',
    },
    {
      authorId: admin.id,
      title: 'Jadwal dan Ketentuan PTS Ganjil 2026',
      content: 'PTS Ganjil berlangsung 21-25 September 2026. Siswa wajib membawa kartu ujian dan hadir 15 menit sebelum bel.',
      date: '2026-09-10',
    },
    {
      authorId: admin2.id,
      title: 'Pembukaan Peminjaman Fasilitas Sekolah via Aplikasi',
      content: 'Pengajuan peminjaman Aula, Laboratorium, dan perangkat multimedia kini dapat diajukan langsung melalui menu Peminjaman Fasilitas.',
      date: '2026-10-05',
    },
    {
      authorId: admin.id,
      title: 'Rangkaian Kegiatan Bulan Bahasa 2026',
      content: 'Setiap kelas wajib mengirimkan perwakilan untuk lomba cipta puisi, debat, dan majalah dinding pada 28-29 Oktober 2026.',
      date: '2026-10-19',
    },
    {
      authorId: admin.id,
      title: 'Pembukaan Survei Peminatan Mapel Pilihan Kelas X',
      content: 'Siswa kelas X diminta mengisi survei peminatan dan memilih paket mata pelajaran pilihan paling lambat 31 Desember 2026.',
      date: '2026-11-15',
    },
    {
      authorId: admin.id,
      title: 'Jadwal Penilaian Akhir Semester (PAS) Ganjil',
      content: 'PAS Ganjil dilaksanakan 1-8 Desember 2026. Jadwal ruangan dan nomor peserta dapat dilihat pada papan informasi dan wali kelas.',
      date: '2026-11-23',
    },
    {
      authorId: admin.id,
      title: 'Pelaksanaan Class Meeting Semester Ganjil',
      content: 'Class Meeting digelar 14-17 Desember 2026 meliputi basket, futsal, e-sport, dan paduan suara. Wajib mengenakan pakaian olahraga sekolah.',
      date: '2026-12-10',
    },
    {
      authorId: admin2.id,
      title: 'Undangan Pengambilan Rapor Semester Ganjil',
      content: 'Pembagian rapor dilaksanakan Sabtu, 19 Desember 2026 pukul 08.00-11.30 WIB di ruang kelas masing-masing oleh wali kelas.',
      date: '2026-12-16',
    },
    {
      authorId: admin.id,
      title: 'Informasi Libur Natal dan Awal Semester Genap',
      content: 'Libur semester ganjil berlangsung 21 Desember 2026 - 2 Januari 2027. Kegiatan belajar semester genap dimulai Senin, 4 Januari 2027.',
      date: '2026-12-17',
    },
  ];
  await prisma.announcement.createMany({
    data: schoolAnnouncements.map((a) => ({
      authorId: a.authorId,
      scope: 'SCHOOL',
      title: a.title,
      content: a.content,
      date: date(a.date),
    })),
  });

  const classAnnouncements = [];
  for (const cls of CLASSES) {
    const ctx = classData[cls.name];
    classAnnouncements.push(
      {
        authorId: ctx.homeroomTeacher.userId,
        scope: 'CLASS',
        classGroupId: ctx.classGroup.id,
        title: `Pembentukan Pengurus Kelas ${cls.name}`,
        content: `Seluruh siswa ${cls.name} harap mengikuti musyawarah pemilihan pengurus kelas dan jadwal piket pada jam wali kelas.`,
        date: date('2026-07-24'),
      },
      {
        authorId: ctx.homeroomTeacher.userId,
        scope: 'CLASS',
        classGroupId: ctx.classGroup.id,
        title: `Persiapan Pembagian Rapor ${cls.name}`,
        content: `Mohon siswa ${cls.name} melengkapi tugas remidi dan merapikan loker kelas sebelum Jumat, 18 Desember 2026.`,
        date: date('2026-12-15'),
      },
    );
  }
  await prisma.announcement.createMany({ data: classAnnouncements });

  // 20. Peminjaman Fasilitas (28 peminjaman dalam semua status, bebas bentrok)
  const bookingRows = [
    // RETURNED (historis sepanjang semester)
    { by: teachers[0].userId, facility: facilities.projector, on: '2026-07-23', from: '07:00', to: '09:00', purpose: 'Presentasi materi awal Matematika', status: 'RETURNED', returned: '2026-07-23' },
    { by: teachers[3].userId, facility: facilities.microscope, on: '2026-08-06', from: '08:45', to: '10:15', purpose: 'Praktikum jaringan tumbuhan kelas XI-1', status: 'RETURNED', returned: '2026-08-06' },
    { by: teachers[10].userId, facility: facilities.hall, on: '2026-08-14', from: '14:30', to: '16:30', purpose: 'Gladi bersih paduan suara HUT RI', status: 'RETURNED', returned: '2026-08-14' },
    { by: studentsByNis['2026001'].userId, facility: facilities.soundSystem, on: '2026-08-21', from: '14:30', to: '16:00', purpose: 'Latihan ekstrakurikuler band sekolah', status: 'RETURNED', returned: '2026-08-21' },
    { by: teachers[4].userId, facility: facilities.labFis, on: '2026-09-03', from: '14:30', to: '16:00', purpose: 'Bimbingan olimpiade Fisika', status: 'RETURNED', returned: '2026-09-03' },
    { by: studentsByNis['2025001'].userId, facility: facilities.camera, on: '2026-09-11', from: '13:00', to: '15:30', purpose: 'Dokumentasi kegiatan OSIS', status: 'RETURNED', returned: '2026-09-11' },
    { by: teachers[13].userId, facility: facilities.hall, on: '2026-10-08', from: '14:30', to: '16:30', purpose: 'Seleksi lomba debat Bulan Bahasa', status: 'RETURNED', returned: '2026-10-08' },
    { by: teachers[8].userId, facility: facilities.labKom1, on: '2026-10-16', from: '14:30', to: '16:30', purpose: 'Klub pemrograman dan persiapan lomba', status: 'RETURNED', returned: '2026-10-16' },
    { by: studentsByNis['2024001'].userId, facility: facilities.projector, on: '2026-10-29', from: '09:00', to: '11:30', purpose: 'Pemutaran film pendek Bulan Bahasa', status: 'RETURNED', returned: '2026-10-29' },
    { by: teachers[11].userId, facility: facilities.soundSystem, on: '2026-11-12', from: '07:00', to: '12:00', purpose: 'Ibadat pembukaan retret kelas X', status: 'RETURNED', returned: '2026-11-12' },
    { by: teachers[17].userId, facility: facilities.labKim, on: '2026-11-17', from: '14:30', to: '16:00', purpose: 'Praktikum titrasi asam basa kelas XII', status: 'RETURNED', returned: '2026-11-17' },
    { by: studentsByNis['2025006'].userId, facility: facilities.camera, on: '2026-11-27', from: '08:00', to: '15:00', purpose: 'Dokumentasi HUT SMAK Santa Agnes', status: 'RETURNED', returned: '2026-11-27' },
    { by: teachers[5].userId, facility: facilities.microscope, on: '2026-11-19', from: '10:30', to: '12:00', purpose: 'Praktikum identifikasi sel kelas XII-1', status: 'RETURNED', returned: '2026-11-19' },
    { by: teachers[20].userId, facility: facilities.labKom2, on: '2026-11-26', from: '14:30', to: '16:30', purpose: 'Pelatihan desain UI/UX ekstrakurikuler IT', status: 'RETURNED', returned: '2026-11-26' },
    // REJECTED (dengan alasan penolakan)
    { by: studentsByNis['2026004'].userId, facility: facilities.hall, on: '2026-09-22', from: '10:00', to: '12:00', purpose: 'Latihan futsal indoor', status: 'REJECTED', rejectionReason: 'Aula digunakan untuk ruang ujian PTS Ganjil.' },
    { by: teachers[18].userId, facility: facilities.labKom1, on: '2026-10-16', from: '15:00', to: '16:30', purpose: 'Pelatihan akuntansi digital', status: 'REJECTED', rejectionReason: 'Bentrok dengan jadwal klub pemrograman yang sudah disetujui.' },
    { by: studentsByNis['2025026'].userId, facility: facilities.camera, on: '2026-12-03', from: '08:00', to: '12:00', purpose: 'Pembuatan vlog kelas', status: 'REJECTED', rejectionReason: 'Tidak diperkenankan meminjam kamera saat pekan PAS.' },
    { by: studentsByNis['2024026'].userId, facility: facilities.soundSystem, on: '2026-12-15', from: '08:00', to: '14:00', purpose: 'Acara musik internal kelas', status: 'REJECTED', rejectionReason: 'Perangkat sedang dipakai panitia utama Class Meeting.' },
    // APPROVED (aktif / mendatang Desember 2026, bebas bentrok jadwal kelas)
    { by: teachers[0].userId, facility: facilities.hall, on: '2026-12-18', from: '09:00', to: '11:30', purpose: 'Rapat pleno dewan guru akhir semester', status: 'APPROVED' },
    { by: studentsByNis['2026001'].userId, facility: facilities.labBio, on: '2026-12-18', from: '14:30', to: '16:00', purpose: 'Pemberesan alat praktikum kelompok Biologi', status: 'APPROVED' },
    { by: teachers[12].userId, facility: facilities.projector, on: '2026-12-19', from: '08:00', to: '11:30', purpose: 'Presentasi evaluasi orang tua saat bagi rapor', status: 'APPROVED' },
    { by: teachers[8].userId, facility: facilities.labKom1, on: '2026-12-21', from: '09:00', to: '12:00', purpose: 'Pemeliharaan komputer dan instalasi semester genap', status: 'APPROVED' },
    { by: teachers[23].userId, facility: facilities.hall, on: '2026-12-21', from: '13:00', to: '15:30', purpose: 'Gladi bersih ibadat syukur Natal guru dan karyawan', status: 'APPROVED' },
    // PENDING (menunggu verifikasi admin)
    { by: studentsByNis['2026002'].userId, facility: facilities.projector, on: '2026-12-18', from: '13:00', to: '15:00', purpose: 'Rapat evaluasi panitia OSIS semester ganjil', status: 'PENDING' },
    { by: studentsByNis['2025002'].userId, facility: facilities.camera, on: '2026-12-19', from: '08:00', to: '12:00', purpose: 'Dokumentasi pembagian rapor semester ganjil', status: 'PENDING' },
    { by: teachers[19].userId, facility: facilities.hall, on: '2026-12-22', from: '09:00', to: '11:30', purpose: 'Latihan paduan suara misa Natal sekolah', status: 'PENDING' },
    { by: studentsByNis['2024002'].userId, facility: facilities.soundSystem, on: '2026-12-23', from: '10:00', to: '13:00', purpose: 'Persiapan bakti sosial Natal OSIS', status: 'PENDING' },
    { by: teachers[15].userId, facility: facilities.labBio, on: '2026-12-22', from: '13:00', to: '15:00', purpose: 'Inventarisasi preparat dan mikroskop akhir semester', status: 'PENDING' },
  ];
  await prisma.facilityBooking.createMany({
    data: bookingRows.map((b) => ({
      facilityId: b.facility.id,
      requesterId: b.by,
      verifierId: b.status === 'PENDING' ? null : admin.id,
      bookingDate: date(b.on),
      startTime: time(b.from),
      endTime: time(b.to),
      purpose: b.purpose,
      status: b.status,
      rejectionReason: b.rejectionReason ?? null,
      returnDate: b.returned ? date(b.returned) : null,
    })),
  });

  // 21. Tagihan Pembayaran 1 Semester Penuh (150 siswa x 9 tagihan = 1.350 tagihan)
  const billTemplates = [
    { billCode: 'SPP-2026-07', paymentType: 'SPP Juli 2026', amount: '850000', dueDate: '2026-07-10', paidDate: '2026-07-07' },
    { billCode: 'SPP-2026-08', paymentType: 'SPP Agustus 2026', amount: '850000', dueDate: '2026-08-10', paidDate: '2026-08-08' },
    { billCode: 'KEG-2026-G1', paymentType: 'Uang Kegiatan Semester Ganjil', amount: '450000', dueDate: '2026-08-20', paidDate: '2026-08-18' },
    { billCode: 'SPP-2026-09', paymentType: 'SPP September 2026', amount: '850000', dueDate: '2026-09-10', paidDate: '2026-09-09' },
    { billCode: 'SPP-2026-10', paymentType: 'SPP Oktober 2026', amount: '850000', dueDate: '2026-10-10', paidDate: '2026-10-08' },
    { billCode: 'LAB-2026-G1', paymentType: 'Uang Praktikum & Laboratorium', amount: '300000', dueDate: '2026-10-20', paidDate: '2026-10-18' },
    { billCode: 'SPP-2026-11', paymentType: 'SPP November 2026', amount: '850000', dueDate: '2026-11-10', paidDate: '2026-11-09' },
    { billCode: 'SPP-2026-12', paymentType: 'SPP Desember 2026', amount: '850000', dueDate: '2026-12-10', paidDate: '2026-12-08' },
    { billCode: 'SPP-2027-01', paymentType: 'SPP Januari 2027', amount: '850000', dueDate: '2027-01-10', paidDate: null },
  ];

  const billRows = [];
  for (const [si, student] of allStudents.entries()) {
    for (const tpl of billTemplates) {
      let status = 'PAID';
      let paidDate = tpl.paidDate ? date(tpl.paidDate) : null;

      if (tpl.billCode === 'SPP-2027-01') {
        status = 'UNPAID';
        paidDate = null;
      } else if (tpl.billCode === 'SPP-2026-12' && si % 3 === 0) {
        status = 'UNPAID';
        paidDate = null;
      } else if (tpl.billCode === 'SPP-2026-11' && si % 5 === 0) {
        status = 'UNPAID';
        paidDate = null;
      } else if (tpl.billCode === 'LAB-2026-G1' && si % 6 === 1) {
        status = 'UNPAID';
        paidDate = null;
      }

      billRows.push({
        studentId: student.id,
        billCode: tpl.billCode,
        paymentType: tpl.paymentType,
        amount: tpl.amount,
        dueDate: date(tpl.dueDate),
        status,
        paidDate,
      });
    }
  }
  await createManyChunked(prisma.bill, billRows, 2000);

  // 22. Mata Pelajaran Pilihan (Paket + Survei Tahun Lalu 2025/2026 & Tahun Aktif 2026/2027)
  const packageSpecs = [
    { name: 'Paket Saintek (Biologi, Fisika, Kimia)', capacity: 12, codes: ['BIO', 'FIS', 'KIM'] },
    { name: 'Paket Teknologi (Matematika, Fisika, Informatika)', capacity: 10, codes: ['MAT', 'FIS', 'INF'] },
    { name: 'Paket Soshum (Ekonomi, Sosiologi, Sejarah)', capacity: 10, codes: ['EKO', 'SOS', 'SEJ'] },
  ];

  // Paket historis 2025/2026 untuk laporan tren antar tahun (F-MPP-06)
  const prevPackages = [];
  for (const spec of packageSpecs) {
    const pkg = await prisma.subjectPackage.create({
      data: { academicYearId: prevYear.id, name: spec.name, capacity: 36 },
    });
    await prisma.subjectPackageItem.createMany({
      data: spec.codes.map((code) => ({
        packageId: pkg.id,
        subjectId: subjectsByCode[code].id,
      })),
    });
    prevPackages.push(pkg);
  }

  // 100 siswa kelas XI & XII memiliki histori pilihan paket tahun lalu (45 Saintek, 25 Teknologi, 30 Soshum)
  const xiAndXiiStudents = allStudents.filter((s) => s.gradeLevel !== '10');
  await prisma.packageSelection.createMany({
    data: xiAndXiiStudents.map((student, i) => ({
      studentId: student.id,
      packageId: prevPackages[i < 45 ? 0 : i < 70 ? 1 : 2].id,
      selectedDate: date('2025-11-20'),
    })),
  });

  // Survei historis CLOSED (2025/2026)
  const prevSurvey = await prisma.electiveSurvey.create({
    data: {
      academicYearId: prevYear.id,
      gradeLevel: '10',
      title: 'Survei Peminatan Kelas XI 2025/2026',
      openDate: date('2025-11-03'),
      closeDate: date('2025-11-28'),
      status: 'CLOSED',
    },
  });
  const prevSurveyResponses = [];
  const xiStudents = allStudents.filter((s) => s.gradeLevel === '11');
  for (const [i, student] of xiStudents.entries()) {
    const pickedCodes = i < 25 ? ['BIO', 'FIS', 'KIM'] : ['EKO', 'SOS'];
    for (const code of pickedCodes) {
      prevSurveyResponses.push({
        surveyId: prevSurvey.id,
        studentId: student.id,
        subjectId: subjectsByCode[code].id,
        filledDate: date('2025-11-12'),
      });
    }
  }
  await prisma.electiveSurveyResponse.createMany({ data: prevSurveyResponses });

  // Paket aktif 2026/2027 (50 siswa kelas X: 22 Saintek -> 11,11; 15 Teknologi -> 8,7; 13 Soshum -> 7,6)
  const activePackages = [];
  for (const spec of packageSpecs) {
    const pkg = await prisma.subjectPackage.create({
      data: { academicYearId: academicYear.id, name: spec.name, capacity: spec.capacity },
    });
    await prisma.subjectPackageItem.createMany({
      data: spec.codes.map((code) => ({
        packageId: pkg.id,
        subjectId: subjectsByCode[code].id,
      })),
    });
    activePackages.push(pkg);
  }

  const xStudents = allStudents.filter((s) => s.gradeLevel === '10');
  await prisma.packageSelection.createMany({
    data: xStudents.map((student, i) => ({
      studentId: student.id,
      packageId: activePackages[i < 22 ? 0 : i < 37 ? 1 : 2].id,
      selectedDate: date(`2026-11-${String(16 + (i % 12)).padStart(2, '0')}`),
    })),
  });

  // Survei aktif PUBLISHED untuk kelas X (42 dari 50 siswa sudah mengisi, 8 sisanya siap dites mengisi)
  const activeSurvey = await prisma.electiveSurvey.create({
    data: {
      academicYearId: academicYear.id,
      gradeLevel: '10',
      title: 'Survei Peminatan Kelas XI 2026/2027',
      openDate: date('2026-11-15'),
      closeDate: date('2026-12-31'),
      status: 'PUBLISHED',
    },
  });
  const activeSurveyResponses = [];
  for (let i = 0; i < 42; i += 1) {
    const student = xStudents[i];
    const codes = i < 18 ? ['BIO', 'FIS', 'KIM'] : i < 31 ? ['INF', 'FIS'] : ['EKO', 'SOS'];
    for (const code of codes) {
      activeSurveyResponses.push({
        surveyId: activeSurvey.id,
        studentId: student.id,
        subjectId: subjectsByCode[code].id,
        filledDate: date(`2026-11-${String(16 + (i % 12)).padStart(2, '0')}`),
      });
    }
  }
  await prisma.electiveSurveyResponse.createMany({ data: activeSurveyResponses });

  // Satu survei DRAFT untuk kelas XI
  await prisma.electiveSurvey.create({
    data: {
      academicYearId: academicYear.id,
      gradeLevel: '11',
      title: 'Survei Evaluasi Minat Semester Genap 2026/2027',
      openDate: date('2027-01-11'),
      closeDate: date('2027-01-25'),
      status: 'DRAFT',
    },
  });

  return {
    admin,
    academicYear,
    activeSemester,
    counts: {
      admins: 2,
      teachers: teachers.length,
      students: allStudents.length,
      studentsPerClass: STUDENTS_PER_CLASS,
      guardians: guardianSpecs.length,
      classes: CLASSES.length,
      subjects: SUBJECTS.length,
      assignments: allAssignments.length,
      scheduleSlots: slotPlans.length,
      schoolDays: schoolDays.length,
      lessonSessions: sessionRows.length,
      attendances: attendanceRows.length,
      assessments: totalAssessments,
      scores: scoreRows.length,
      tasks: taskRows.length,
      violations: violationRows.length,
      liaisonNotes: liaisonRows.length,
      progressNotes: progressRows.length,
      leaveRequests: leaveRows.length,
      scheduleChanges: scheduleChangeSpecs.length,
      bookings: bookingRows.length,
      announcements: schoolAnnouncements.length + classAnnouncements.length,
      bills: billRows.length,
    },
  };
}

async function main() {
  validatePrismaClient();
  console.log('Menghapus seluruh data lama di database...');
  await clearDatabase();
  console.log('Data lama berhasil dihapus. Mulai mengisi data dummy 1 semester...');

  const result = await seedAll();
  console.log(
    `Admin: ${ADMIN_EMAIL} & ${ADMIN_EMAIL_2} (password: ${ADMIN_PASSWORD}); ` +
      `periode aktif: ${result.academicYear.name} Ganjil (2026-07-13 s.d. 2026-12-31).`,
  );

  if (result.skippedDemo) {
    console.log('Data demo dilewati (SEED_DEMO_DATA=false).');
    return;
  }

  const c = result.counts;
  console.log(
    `Akun user biasa (password: ${USER_PASSWORD}): ` +
      `${c.teachers} guru (guru1..guru${c.teachers}@${EMAIL_DOMAIN}), ` +
      `${c.students} siswa (${c.studentsPerClass}/kelas, siswa1..siswa${c.students}@${EMAIL_DOMAIN}), ` +
      `${c.guardians} wali murid (wali1..wali${c.guardians}@${EMAIL_DOMAIN}).`,
  );
  console.log(
    `Ringkasan data 1 semester (${c.schoolDays} hari KBM efektif): ` +
      `${c.classes} kelas, ${c.subjects} mapel, ${c.assignments} penugasan, ` +
      `${c.scheduleSlots} slot jadwal, ${c.lessonSessions} sesi jurnal, ` +
      `${c.attendances} presensi, ${c.assessments} detail penilaian, ${c.scores} nilai komponen, ` +
      `${c.tasks} tugas, ${c.violations} pelanggaran, ${c.liaisonNotes} buku penghubung, ` +
      `${c.progressNotes} catatan perkembangan, ${c.leaveRequests} izin, ` +
      `${c.scheduleChanges} perubahan jadwal, ${c.bookings} peminjaman fasilitas, ` +
      `${c.announcements} pengumuman, ${c.bills} tagihan.`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
