# Examify

Aplikasi ujian online berbasis **Next.js 16 (App Router)** dengan tiga peran: **Admin**, **Guru**, dan **Siswa**. Data tersimpan di MariaDB/MySQL melalui Prisma 7 + `@prisma/adapter-mariadb`.

Ringkasan progres terkini ada di [`progres.md`](./progres.md). Proyek dinyatakan **100% selesai** — seluruh fitur dan alur sudah diuji manual oleh user dan berjalan baik.

## Status fitur

| Area | Kondisi |
| --- | --- |
| Autentikasi, otorisasi, mode maintenance | Selesai |
| Admin: akun, master data, tahun ajaran, sekolah, laporan, sistem | Selesai |
| Guru: bank soal (bobot + rubrik), soal, upload gambar, jadwal/token ujian | Selesai |
| Guru: monitoring live + pengumuman, riwayat & detail jawaban peserta | Selesai |
| Guru: koreksi esai AI (Groq) + override skor manual | Selesai |
| Siswa: daftar ujian, join token, pengerjaan (soal/timer/navigasi/progres dari DB) | Selesai |
| Siswa: jawaban tersimpan & submit | Selesai |
| Siswa: riwayat real-data (tanpa halaman hasil, sesuai desain) | Selesai |
| Siswa: laporan & aktivitas 5 terakhir di dashboard | Selesai |
| Guru: laporan & admin: kelola laporan | Selesai |
| Verifikasi lint/typecheck/build + uji manual seluruh alur oleh user | Selesai (100%) |
| Dokumentasi/README & sinkronisasi laporan | Selesai (100%) |

## Teknologi

- Next.js `16.3.3`, React `19.2.8`, TypeScript `^5`
- Tailwind CSS `^4`
- Prisma `^7.10.0` + `@prisma/adapter-mariadb`
- JWT (`jsonwebtoken`) + `bcryptjs`, `exceljs`, `systeminformation`, `lucide-react`
- `openai` sebagai client Groq untuk penilaian esai (`baseURL: https://api.groq.com/openai/v1`)
- ESLint `^9` + `eslint-config-next`; 59 route handler (56 `.ts`, 3 `.js` lama)

## Fitur utama

### Admin
- Dashboard statistik, kelola akun (CRUD, pencarian, filter, paginasi, import Excel).
- Master data kelas & mata pelajaran, sekolah, pengaturan sistem, log aktivitas.
- Tahun ajaran: CRUD, preview, promosi kelas (X → XI → XII → LULUS).
- Kelola laporan dan monitoring kondisi server/DB.

### Guru
- Bank soal: CRUD, soft delete, upload gambar, tipe soal pilihan ganda, pilihan ganda kompleks, benar/salah, dan esai.
- **Bobot per soal** (`0,01` - `9999,99`, default `1`) dan, khusus esai, editor **rubrik** berisi kriteria + `skor_maks` bersama `kunciEsai`.
- Multi-kelas pada bank soal, validasi kelengkapan soal (termasuk bobot dan rubrik) sebelum `SIAP`.
- Kelola ujian: atur jadwal, mulai manual/otomatis, token 6 karakter, hentikan ujian.
- Transisi otomatis `SIAP → BERLANGSUNG → SELESAI` berdasarkan jadwal (lazy saat halaman/API diakses).
- Monitoring ujian live dari database: statistik, progres peserta, heartbeat, pelanggaran, hentikan ujian, dan kirim pengumuman; polling tiap 5 detik.
- Riwayat ujian real-data: filter, statistik, distribusi nilai, tabel peserta, dan export PDF/Excel.
- Detail hasil: tab peserta dengan ikon eye menuju **halaman penuh** detail jawaban peserta (sidebar tetap tampil, bukan modal), lengkap dengan pencarian, jawaban siswa, kunci, skor AI, dan input skor per soal.
- Koreksi esai: tab **Esai** untuk penilaian batch via Groq (maksimal 30 jawaban per request, progres otomatis, retry 429) plus override skor manual; jawaban non-esai tetap memakai penilaian otomatis bawaan.
- `/guru/laporan`: kirim laporan sendiri, lihat riwayat own-scoped, dan pantau statusnya; admin mengelola semua laporan di `/admin/kelolalaporan`.

### Siswa
- Header profil mengikuti akun yang login (nama, kelas, tahun ajaran).
- Dashboard menampilkan **2 ujian berlangsung** dengan jam mulai paling dekat dengan waktu sekarang, plus tautan "Lihat Semua".
- `/siswa/ujian`: daftar ujian sesuai kelas, badge `BERLANGSUNG`/`SELESAI`, jumlah soal.
- Portal join: validasi token 6 kotak, cek status/waktu/kelas, dan info ujian dari database.
- Pengerjaan: soal berurut dari DB, 4 tipe soal, navigasi nomor (answered/review/unanswered), timer, dan progres.
- Kunci jawaban, rubrik, dan pembahasan **tidak dikirim** ke browser saat pengerjaan.
- Heartbeat 15 detik dan pencatatan pelanggaran (pindah tab / keluar fullscreen) mengisi monitoring guru secara live.
- Pengumuman guru muncul sebagai popup ringan di halaman pengerjaan (polling 5 detik, bisa ditutup, tidak menghentikan pengerjaan).
- Riwayat `/siswa/history` memakai data DB (statistik, filter mapel, nilai berbobot), dengan halaman `/siswa/history/notdone` untuk ujian belum diselesaikan. Siswa sengaja tidak diberi halaman hasil/koreksi terpisah; riwayat adalah tampilan final.
- `/siswa/laporan` dan tombol **Laporan** saat pengerjaan mengirim laporan ke admin; riwayatnya own-scoped dengan status `PENDING`/`PROSES`/`SELESAI`.
- Kartu **Aktivitas Terbaru** menampilkan 5 kegiatan terakhir langsung dari tabel `AktivitasSiswa`: login, logout, mengerjakan ujian, selesai ujian, pelanggaran, kirim laporan, dan ujian ditutup sistem.

## Prasyarat

- Node.js 20.9 atau lebih baru
- npm
- MariaDB atau MySQL dengan database `examify`

## Instalasi

```bash
npm install
```

Buat database `examify`, lalu sesuaikan koneksi runtime di `src/lib/prisma.ts`:

```ts
const adapter = new PrismaMariaDb({
  host: "localhost",
  port: 3306,
  user: "root",
  password: "",
  database: "examify",
});
```

Buat file `.env` di root repo (dipakai Prisma CLI dan JWT):

```env
DATABASE_URL="mysql://root@localhost:3306/examify"
JWT_SECRET="ganti-dengan-rahasia-yang-kuat"

# Opsional, diperlukan untuk tombol penilaian esai AI
GROQ_API_KEY="ganti-dengan-api-key-groq"
GROQ_MODEL="openai/gpt-oss-120b"
```

> `DATABASE_URL` dipakai oleh `prisma7.config.ts` untuk migrasi/generate. Koneksi aplikasi saat runtime memakai adapter yang dikonfigurasi di `src/lib/prisma.ts`. `JWT_SECRET` memiliki fallback bawaan, tetapi wajib diganti di lingkungan produksi. `GROQ_MODEL` opsional; tanpa `GROQ_API_KEY`, endpoint penilaian AI mengembalikan error yang jelas.

Generate client, jalankan migrasi, lalu nyalakan server:

```bash
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npm run dev
```

Buka `http://localhost:3000`. Tidak ada registrasi publik; akun dibuat oleh admin melalui menu kelola akun/import Excel.

## Script

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan |
| `npm run build` | Build produksi |
| `npm run start` | Menjalankan hasil build |
| `npm run lint` | Menjalankan ESLint |

## Struktur singkat

```text
src/app/                       halaman & route handler (App Router)
  api/admin/                   API modul admin (termasuk kelola laporan)
  api/auth/                    login, logout (catat aktivitas siswa), me
  api/guru/banksoal/           CRUD bank soal & upload gambar
  api/guru/history/            riwayat, export, koreksi AI, override & detail jawaban
  api/guru/laporan/            laporan own-scoped guru
  api/guru/monitoring/         monitoring live + detail peserta
  api/guru/ujian/              jadwal, start/stop, pengumuman, pelanggaran
  api/siswa/laporan/           laporan own-scoped siswa
  api/siswa/ujian/[id]/        join, autosave, submit, heartbeat, pengumuman, pelanggaran
  siswa/                       dashboard, daftar ujian, portal, pengerjaan, history, laporan
  guru/                        bank soal, ujian, monitoring, history + detail jawaban, laporan
  admin/                       seluruh modul admin
src/components/laporan/        form, riwayat, dan layout laporan bersama
src/components/guru/riwayatujian/ detail hasil, koreksi esai, jawaban peserta
src/lib/grading/               rubrik, penilaian esai Groq, umpan balik, nilai berbobot
src/lib/                       session, auth, prisma, status ujian, laporan, aktivitas siswa
prisma/schema.prisma           model database
prisma/migrations/             riwayat migrasi
prisma/resetujian.sql          skrip reset data ujian untuk uji coba
src/generated/prisma/          generated Prisma Client
script/tes-groq.mjs            referensi pemanggilan Groq API
```

Helper penting:
- `src/lib/siswa-ujian.ts` → `getUjianBerlangsungSiswa()`, dipakai bersama dashboard dan daftar ujian siswa.
- `src/lib/riwayat-ujian-server.ts` → rekap nilai, detail esai, dan detail jawaban peserta.
- `src/lib/grading/nilai-ujian.ts` → `nilaiBerbobot()`, satu-satunya sumber formula nilai akhir.
- `src/lib/laporan-server.ts` → handler laporan own-scoped untuk siswa/guru.
- `src/lib/aktivitas-siswa.ts` → `catatAktivitasSiswa()`, penulis ke tabel `AktivitasSiswa`.

## Rute utama

| Rute | Keterangan |
| --- | --- |
| `/` | Login siswa/guru |
| `/login/admin` | Login admin |
| `/admin` | Dashboard admin |
| `/admin/kelolalaporan` | Kelola semua laporan siswa/guru |
| `/admin/tahunajaran` | Kelola tahun ajaran & promosi |
| `/guru` | Dashboard guru |
| `/guru/banksoal` | Kelola bank soal |
| `/guru/ujian` | Kelola ujian |
| `/guru/monitoring` | Monitoring ujian berlangsung |
| `/guru/monitoring/[ujianId]` | Detail peserta & pelanggaran (live) |
| `/guru/history` | Riwayat ujian & export |
| `/guru/history/detailhasil/[ujianId]` | Detail hasil, tab peserta/esai |
| `/guru/history/detailhasil/[ujianId]/peserta/[pesertaUjianId]` | Detail jawaban peserta (halaman penuh, sidebar tetap) |
| `/guru/laporan` | Laporan own-scoped guru |
| `/siswa` | Dashboard siswa |
| `/siswa/ujian` | Daftar ujian berlangsung |
| `/siswa/ujian/[ujianId]` | Portal token ujian |
| `/siswa/ujian/[ujianId]/pengerjaan` | Halaman pengerjaan |
| `/siswa/history` | Riwayat ujian siswa |
| `/siswa/history/notdone` | Ujian belum diselesaikan |
| `/siswa/laporan` | Laporan own-scoped siswa |
| `/maintenance` | Halaman mode maintenance |

## Alur ujian siswa

1. Siswa login dan diarahkan ke `/siswa`.
2. Dashboard menampilkan 2 ujian aktif dengan jam mulai terdekat.
3. Dari `/siswa/ujian`, siswa memilih ujian lalu memasukkan token 6 karakter.
4. Server memvalidasi token, status ujian, waktu, dan kelas sebelum membuat `PesertaUjian`.
5. Halaman pengerjaan menampilkan soal dari database, timer, navigasi, dan progres.
6. Tombol "Selesai" meminta konfirmasi lalu kembali ke daftar ujian dengan banner selesai.
7. Ringkasan akhir dapat dilihat di `/siswa/history`; sesuai desain, siswa tidak mendapat halaman hasil/koreksi terpisah meski umpan balik esai dihitung di sisi guru.
8. Aktivitas penting (login, logout, mengerjakan ujian, selesai, pelanggaran, kirim laporan) tercatat di `AktivitasSiswa` dan 5 terakhir tampil di dashboard.

## Catatan penting

- Jawaban siswa autosave ke database per soal; konfirmasi "Selesai" menyimpan seluruh jawaban dan menandai `PesertaUjian` sebagai `SELESAI`.
- Bobot bersifat **per soal**, bukan bobot global ujian. Nilai akhir = `Σ(skor jawaban × bobot soal) / Σ(bobot jawaban)`; KKM `75`.
- Skor objektif tetap dihitung otomatis oleh `simpanJawaban`. Penilaian AI hanya menyentuh `ESAI` dan menulis `skorAi` (persentase `0-100`), `umpanBalikAi` (JSON string), serta `statusKoreksi`. Permintaan dibatasi 30 jawaban per request (chunk 2, jeda 1 detik) dengan retry 429 hingga 3 kali (jeda 1/2/4 detik).
- Override guru tersedia untuk semua tipe soal di halaman detail jawaban peserta; untuk esai juga tersedia input persentase di tab **Esai**. Keduanya menandai `DIVERIFIKASI_GURU`.
- Sesuai desain, siswa hanya melihat ringkasan di `/siswa/history`; `umpanBalikAi` tetap terlihat oleh guru. Ini dianggap final, bukan utang fitur.
- Auto start/close ujian bersifat lazy (berjalan saat halaman/API terkait diakses), bukan cron job.
- Upload gambar soal tersimpan di storage lokal.
- Riwayat guru/siswa, dashboard, monitoring, laporan, dan aktivitas siswa sudah real-data; tidak ada data contoh lagi.
- `AktivitasSiswa` menyimpan `id`, `userId`, `aktivitas`, dan `tanggal`; dashboard mengambil 5 baris terakhir milik akun yang login.
- `npm run lint` lolos dengan 0 error dan 3 warning unused import/variable lama.

## Verifikasi

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Hasil terakhir: lint **0 error** (3 warning lama), TypeScript **lolos**, dan build **lolos** dengan 52 halaman statis plus rute dinamis. Seluruh alur utama, penilaian AI, dan laporan sudah diuji manual oleh user dan berjalan baik; proyek dinyatakan **100% selesai**. `script/tes-groq.mjs` tetap tersedia sebagai referensi kredensial/format respons; test otomatis tidak dibuat karena verifikasi manual sudah menyeluruh.
