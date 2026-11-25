# Examify

Aplikasi ujian online berbasis **Next.js 16 (App Router)** dengan tiga peran: **Admin**, **Guru**, dan **Siswa**. Data tersimpan di MariaDB/MySQL melalui Prisma 7 + `@prisma/adapter-mariadb`.

Ringkasan progres terkini ada di [`progres.md`](./progres.md). Estimasi penyelesaian saat ini **~75%**.

## Status fitur

| Area | Kondisi |
| --- | --- |
| Autentikasi, otorisasi, mode maintenance | Selesai |
| Admin: akun, master data, tahun ajaran, sekolah, laporan, sistem | Selesai |
| Guru: bank soal, soal, upload gambar, jadwal/token ujian, monitoring | Selesai |
| Siswa: daftar ujian, join token, pengerjaan (soal/timer/navigasi/progres dari DB) | Selesai |
| Siswa: jawaban tersimpan, submit, hasil/koreksi | Belum tersedia |
| Monitoring & riwayat real-data, laporan user, test otomatis | Belum tuntas |

## Teknologi

- Next.js `16.3.3`, React `19.2.8`, TypeScript `^5`
- Tailwind CSS `^4`
- Prisma `^7.10.0` + `@prisma/adapter-mariadb`
- JWT (`jsonwebtoken`) + `bcryptjs`, `exceljs`, `systeminformation`, `lucide-react`
- ESLint `^9` + `eslint-config-next`

## Fitur utama

### Admin
- Dashboard statistik, kelola akun (CRUD, pencarian, filter, paginasi, import Excel).
- Master data kelas & mata pelajaran, sekolah, pengaturan sistem, log aktivitas.
- Tahun ajaran: CRUD, preview, promosi kelas (X → XI → XII → LULUS).
- Kelola laporan dan monitoring kondisi server/DB.

### Guru
- Bank soal: CRUD, soft delete, upload gambar, tipe soal pilihan ganda, pilihan ganda kompleks, benar/salah, dan esai.
- Multi-kelas pada bank soal, validasi kelengkapan soal sebelum `SIAP`.
- Kelola ujian: atur jadwal, mulai manual/otomatis, token 6 karakter, hentikan ujian.
- Transisi otomatis `SIAP → BERLANGSUNG → SELESAI` berdasarkan jadwal (lazy saat halaman/API diakses).
- Monitoring dan riwayat ujian (sebagian masih memakai data contoh).

### Siswa
- Header profil mengikuti akun yang login (nama, kelas, tahun ajaran).
- Dashboard menampilkan **2 ujian berlangsung** dengan jam mulai paling dekat dengan waktu sekarang, plus tautan "Lihat Semua".
- `/siswa/ujian`: daftar ujian sesuai kelas, badge `BERLANGSUNG`/`SELESAI`, jumlah soal.
- Portal join: validasi token 6 kotak, cek status/waktu/kelas, dan info ujian dari database.
- Pengerjaan: soal berurut dari DB, 4 tipe soal, navigasi nomor (answered/review/unanswered), timer, dan progres.
- Kunci jawaban, rubrik, dan pembahasan **tidak dikirim** ke browser saat pengerjaan.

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
```

> `DATABASE_URL` dipakai oleh `prisma7.config.ts` untuk migrasi/generate. Koneksi aplikasi saat runtime memakai adapter yang dikonfigurasi di `src/lib/prisma.ts`. `JWT_SECRET` memiliki fallback bawaan, tetapi wajib diganti di lingkungan produksi.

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
  api/admin/                   API modul admin
  api/auth/                    login, logout, me
  api/guru/                    bank soal & kelola ujian
  api/siswa/ujian/[id]/join    validasi token join siswa
  siswa/                       dashboard, daftar ujian, portal, pengerjaan
  guru/                        bank soal, ujian, monitoring, history
  admin/                       seluruh modul admin
src/components/                komponen UI per area
src/lib/                       session, auth, prisma, status ujian, helper siswa
prisma/schema.prisma           model database
prisma/migrations/             riwayat migrasi
src/generated/prisma/          generated Prisma Client
```

Helper penting: `src/lib/siswa-ujian.ts` berisi `getUjianBerlangsungSiswa()` yang dipakai bersama oleh dashboard dan halaman daftar ujian siswa.

## Rute utama

| Rute | Keterangan |
| --- | --- |
| `/` | Login siswa/guru |
| `/login/admin` | Login admin |
| `/admin` | Dashboard admin |
| `/admin/tahunajaran` | Kelola tahun ajaran & promosi |
| `/guru` | Dashboard guru |
| `/guru/banksoal` | Kelola bank soal |
| `/guru/ujian` | Kelola ujian |
| `/siswa` | Dashboard siswa |
| `/siswa/ujian` | Daftar ujian berlangsung |
| `/siswa/ujian/[ujianId]` | Portal token ujian |
| `/siswa/ujian/[ujianId]/pengerjaan` | Halaman pengerjaan |
| `/maintenance` | Halaman mode maintenance |

## Alur ujian siswa

1. Siswa login dan diarahkan ke `/siswa`.
2. Dashboard menampilkan 2 ujian aktif dengan jam mulai terdekat.
3. Dari `/siswa/ujian`, siswa memilih ujian lalu memasukkan token 6 karakter.
4. Server memvalidasi token, status ujian, waktu, dan kelas sebelum membuat `PesertaUjian`.
5. Halaman pengerjaan menampilkan soal dari database, timer, navigasi, dan progres.
6. Tombol "Selesai" meminta konfirmasi lalu kembali ke daftar ujian dengan banner selesai.

## Catatan penting

- Jawaban siswa saat ini hanya disimpan di state browser; me-refresh halaman menghilangkannya. Belum ada autosave, submit, koreksi, atau hasil ujian.
- Konfirmasi selesai belum menyimpan data ke database; hanya menandai alur UI.
- Auto start/close ujian bersifat lazy (berjalan saat halaman/API terkait diakses), bukan cron job.
- Upload gambar soal tersimpan di storage lokal.
- Beberapa halaman monitoring/riwayat dan kartu statistik dashboard masih memakai data contoh.
- `npm run lint` lolos dengan 0 error dan 10 warning unused import/variable lama.

## Verifikasi

```bash
npm run lint
npx tsc --noEmit
npm run build
```
