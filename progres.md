# Laporan Progres Examify

> Dibuat: 19 November 2026  
> Diperbarui: 25 November 2026  
> Lokasi repo: `D:\project\examify`  
> Branch: `main`  
> Commit terakhir: `495ab12 update guru kelola bank soal dan kelola ujian` (sudah di-push ke `origin/main`)

---

## 1. Ringkasan Umum

Examify adalah aplikasi ujian online berbasis **Next.js 16 (App Router)** dengan tiga peran utama: **Admin**, **Guru**, dan **Siswa**.

**Estimasi penyelesaian project saat ini: sekitar 75%.**

Fondasi, admin, bank soal, kelola ujian, dan alur masuk siswa sudah matang. Pada pembaruan ini, **pengalaman pengerjaan siswa sudah memakai data asli dari database** (soal, opsi/pernyataan, timer, navigasi, progres), bukan mock. Yang masih terbuka terutama adalah **penyimpanan jawaban/submit/hasil**, **monitoring & riwayat real-data**, **laporan user**, serta **test otomatis**.

| Area | Status | Estimasi |
| --- | --- | --- |
| Autentikasi, otorisasi, proxy/maintenance | Selesai | 100% |
| Admin: akun, master data, tahun ajaran, sekolah, laporan, sistem | Selesai | 100% |
| Guru: bank soal & soal (CRUD, upload, preview, multi-kelas, log) | Selesai | 95% |
| Guru: kelola ujian (jadwal, token, auto start/close, hentikan, filter AJAX) | Selesai | 95% |
| Siswa: daftar ujian, join token, guard akses, dashboard | Selesai | 90% |
| Siswa: pengerjaan (soal/timer/navigasi/progres dari DB) | Sebagian | 65% |
| Siswa: jawaban tersimpan, submit, hasil/koreksi | Belum ada | 10% |
| Monitoring & riwayat dengan data real | Awal | 20% |
| Laporan dari siswa/guru & test otomatis | Awal | 10% |
| Dokumentasi/README & cleanup teknis | Sebagian | 30% |

Perhitungan kasar berbobot menghasilkan **~75%**, naik dari ~70% pada laporan sebelumnya karena pengerjaan siswa dan dashboard sudah terhubung database.

---

## 2. Teknologi yang Digunakan

- **Framework:** Next.js `16.3.3`, React `19.2.8`, TypeScript `^5`
- **Database:** MySQL/MariaDB, Prisma `^7.10.0` + `@prisma/adapter-mariadb`
- **Styling:** Tailwind CSS `^4`
- **Auth:** `jsonwebtoken` (JWT 7 hari) + `bcryptjs`, cookie `examify_token`
- **Lainnya:** `exceljs` (import akun), `systeminformation` (monitoring server), `lucide-react` (ikon)
- **Lint:** ESLint `^9` + `eslint-config-next 16.3.3`

**Script:** `dev`, `build`, `start`, `lint`  
**Konfigurasi penting:** `next.config.ts` (`serverExternalPackages`), `prisma7.config.ts`, generator Prisma ke `src/generated/prisma`.

> `npm run build` dan `npx tsc --noEmit` lolos. `npm run lint` lolos dengan 0 error dan **10 warning** unused import/variable (turun dari 15). Build menghasilkan 44 halaman statis/dinamis.

> README masih template default `create-next-app`, belum disesuaikan.

---

## 3. Riwayat Git

| Commit | Tanggal | Keterangan |
| --- | --- | --- |
| `ec09f79` | 2026-08-30 | Initial commit dari Create Next App |
| `5aaac02` | 2026-09-22 | Upload file |
| `8949cfc` | 2026-11-14 | Update admin |
| `495ab12` | 2026-11-24 | Update guru kelola bank soal dan kelola ujian |

- Total file terlacak: **449**.
- Belum ada commit baru setelah `495ab12`. Working tree berisi **24 file modified** dan **3 file untracked**: `progres.md`, `src/components/siswa/ujian/joinexam/TokenInput.tsx`, dan `src/lib/siswa-ujian.ts`.
- Perubahan aktif mencakup header profil siswa, alur pengerjaan, dashboard real-data, helper bersama, dan tipe aman untuk soal.

---

## 4. Detail Progres per Area

### 4.1 Autentikasi dan Keamanan

- Halaman login utama (`/`) untuk Siswa/Guru dan login admin (`/login/admin`).
- API: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.
- Password di-hash dengan bcrypt; ada fallback plaintext untuk data lama.
- JWT disimpan di cookie `examify_token`, berlaku 7 hari, dan `lastLogin` diperbarui saat login.
- `src/proxy.ts` (menggantikan `middleware.ts` di Next.js 16) melindungi `/admin`, `/guru`, dan `/siswa` sesuai role, redirect otomatis, menghapus cookie invalid/expired, serta menangani mode maintenance.
- Helper session: `getCurrentUser()`, `getAdminUser()`, `getGuruProfile()`, `getSiswaProfile()`, `roleHome`, `writeActivity()`.
- `getSiswaProfile()` kini mengembalikan `siswaId`, `kelasIds`, `kelasNama` (dari `kodeKelas`, `-` jadi spasi), dan `tahunAjaranNama`.
- `me` dan login sudah memfilter guru mapel/wali kelas berdasarkan tahun ajaran aktif.

### 4.2 Admin

Halaman:
- `/admin` — dashboard statistik akun, kesehatan sistem, aksi cepat.
- `/admin/kelolaakun` — CRUD akun, pencarian, filter, paginasi, modal, import Excel.
- `/admin/kelolalaporan` — daftar laporan, filter status, detail, ubah status.
- `/admin/masterdata` — kelas dan mata pelajaran.
- `/admin/tahunajaran` dan `/admin/tahunajaran/[id]` — CRUD, history, preview, promosi.
- `/admin/sekolah` — profil, kontak, deskripsi, logo.
- `/admin/system` — monitoring server/DB, pengaturan, log aktivitas, aksi maintenance.

API admin sudah terhubung Prisma: `accounts`, `accounts/[id]`, `accounts/import`, `accounts/import/template`, `guru`, `kelas`, `kelas/[id]`, `mapel`, `mapel/[id]`, `tahunajaran`, `tahunajaran/[id]`, `tahunajaran/[id]/preview`, `tahunajaran/[id]/promote`, `school`, `laporan`, `laporan/[id]`, `system`, `system/settings`, `system/actions`, `system/ping`, `system/activity`.

Fitur pendukung:
- Import akun Excel dengan validasi NIS/NIP, kelas, tahun ajaran aktif, mapel, duplikat, dan template 2 tab.
- Cache pengaturan sistem 10 detik + invalidasi saat diubah.
- `ActivityLog` untuk aksi penting, termasuk promosi tahun ajaran.

### 4.3 Guru — Bank Soal

Halaman:
- `/guru/banksoal` — daftar bank soal dengan filter status, pencarian, sorting, paginasi, dan statistik.
- `/guru/banksoal/createsoal` — konfigurasi ujian dan penyusunan soal.
- `/guru/banksoal/[id]` — pratinjau soal interaktif.
- `/guru/banksoal/[id]/edit` — edit bank soal.

API:
- `GET/POST /api/guru/banksoal`
- `GET/PATCH/DELETE /api/guru/banksoal/[id]`
- `POST /api/guru/banksoal/upload`

Yang sudah berfungsi:
- CRUD bank soal dengan soft delete `deletedAt` dan owner-scoped `pembuatId`.
- Upload gambar soal ke storage lokal.
- Multi-kelas melalui `BankSoalKelas` + legacy `kelasId`, normalisasi payload di `src/lib/bank-soal.ts`.
- Tipe soal: pilihan ganda, pilihan ganda kompleks, esai, dan pernyataan benar/salah.
- Validasi soal lengkap sebelum status `SIAP`.
- Log aktivitas guru: buat, update, hapus, atur jadwal, mulai, hentikan, auto start/close.

### 4.4 Guru — Kelola Ujian

Halaman:
- `/guru/ujian` — daftar ujian `SIAP` dan `BERLANGSUNG`, statistik, filter status dropdown, pencarian, dan kartu aksi.

API:
- `GET /api/guru/ujian` — daftar ujian dengan `status=all|SIAP|BERLANGSUNG` dan `q`.
- `PATCH /api/guru/ujian/[id]/jadwal` — simpan `mulaiAt`/`selesaiAt`.
- `POST /api/guru/ujian/[id]/mulai` — mulai manual, membuat token unik.
- `POST /api/guru/ujian/[id]/hentikan` — paksa selesai, hapus token, tutup peserta.

Perilaku penting:
- Token dibuat saat ujian mulai, baik manual maupun otomatis, dengan charset `[A-HJ-NP-Z2-9]` 6 karakter.
- `jalankanTransisiUjianOtomatis()` di `src/lib/status-ujian.ts` dipanggil secara lazy dari halaman/API terkait (kini termasuk dashboard siswa):
  - `SIAP -> BERLANGSUNG` saat `mulaiAt <= now` dan `selesaiAt > now`.
  - `SIAP/BERLANGSUNG -> SELESAI` saat `selesaiAt <= now`.
- Saat ditutup, token dihapus dan peserta `MENGERJAKAN` menjadi `SELESAI`.
- Filter dan pencarian memakai AJAX (`fetch` + `AbortController`, debounce), tanpa reload penuh.
- Setelah aksi jadwal/mulai/hentikan, daftar di-refetch via callback `onUpdated()`, sementara statistik tetap di-refresh dari server.

### 4.5 Siswa

**Header & identitas**
- Semua header siswa (dashboard, daftar ujian, join, pengerjaan, history, notdone) menerima `nama` dan `kelas` dari `getSiswaProfile()`; hardcode `"Dimas Prayoga"` / `"XI RPL 1"` sudah dihapus.

**Daftar ujian & dashboard**
- Helper bersama `src/lib/siswa-ujian.ts` → `getUjianBerlangsungSiswa(profile, { batas, urutan })`:
  - Filter `deletedAt: null`, `status: BERLANGSUNG`, `selesaiAt > now`, dan kelas aktif siswa (`semuaKelas` atau `targetKelas`).
  - Menandai ujian yang sudah dikerjakan dari `PesertaUjian.status = SELESAI`.
  - Opsi `urutan: "selesai"` (default, dipakai `/siswa/ujian`) atau `"mulai"` (kedekatan `mulaiAt` dengan sekarang).
- `/siswa/ujian` memakai helper tanpa batas, kartu `ExamifyCard` status-aware (`BERLANGSUNG`/`SELESAI`), menampilkan jumlah soal, dan banner untuk `error=ujian-tidak-aktif`, `error=ujian-selesai`, serta `selesai=1`.
- Dashboard `/siswa` menampilkan **2 ujian** dengan jam mulai paling dekat dengan waktu sekarang + tautan "Lihat Semua"; empty state tersedia. Kartu statistik dan "Aktivitas Terbaru" masih memakai data contoh.
- Judul seksi dashboard diubah dari "Daftar Ujian Mendatang" menjadi "Daftar Ujian Berlangsung".

**Join ujian**
- `/siswa/ujian/[ujianId]` memakai `findFirst` dengan guard kelas, `status: BERLANGSUNG`, `selesaiAt > now`; redirect bila peserta sudah `SELESAI`.
- Info portal diambil dari `BankSoal`: deskripsi, mapel, jadwal, jumlah soal, durasi, kelas tujuan, tahun ajaran + semester.
- Komponen baru `TokenInput.tsx`: 6 kotak karakter dengan auto-focus, Backspace, arrow, dan paste. Client menormalkan spasi + uppercase sebelum POST; server `join` tetap memvalidasi token, status, waktu, dan kelas lalu upsert `PesertaUjian`.

**Pengerjaan**
- `src/lib/ujian-types.ts` menyediakan tipe aman `SoalTampil`, `OpsiTampil`, `PernyataanTampil`, `NilaiJawaban`, `JawabanPeta`, `StatusNavigasi`.
- Halaman `/siswa/ujian/[ujianId]/pengerjaan` mengambil `Soal` berurut beserta `opsi` dan `pernyataan`; field kunci (`isBenar`, `kunciEsai`, `rubrik`, `pembahasan`) **tidak dikirim** ke client.
- `PengerjaanClient.tsx` menangani 4 tipe soal (pilihan ganda, kompleks, benar/salah, esai), navigasi nomor dengan status `answered`/`review`/`unanswered`, tombol Sebelumnya/Berikutnya/Tandai/Selesai, dan konfirmasi `ShowDone`.
- Timer menghitung mundur dari `min(mulaiAt + durasiMenit, selesaiAt)` dan menampilkan overlay "Waktu Ujian Habis".
- Progres dihitung dari jumlah soal terisi; label di header secara jujur menyebut "Progres tersimpan di sesi ini".

Masih perlu diselesaikan:
- Jawaban hanya berupa state browser; belum ada autosave/submit ke database, koreksi, atau hasil.
- Riwayat siswa masih memakai data contoh (header saja yang real).
- Statistik dan aktivitas dashboard masih hardcoded.
- `FilterTime` di `/siswa/ujian` masih UI-only; `onChange` belum diwire ke query.

### 4.6 Tahun Ajaran

- Schema & migrasi: `TahunAjaran` mendapat created/updated, relasi history; `GuruMapel` dan `WaliKelas` menjadi per tahun ajaran dengan unique compound.
- Data lama di-backfill ke tahun ajaran aktif saat migrasi.
- Helper `src/lib/tahun-ajaran.ts`: validasi nama `YYYY/YYYY`, tahun aktif tunggal, saran kode kelas, dan aksi promosi `X -> XI -> XII -> LULUS`.
- Preview memakai semua kelas master, mapping tujuan bisa diubah manual.
- Promosi membuat `SiswaKelas` baru untuk X/XI; XII menjadi `LULUS` dan user dinonaktifkan.
- UI tabel + halaman detail + modal promosi dengan ringkasan dan `ActivityLog`.

---

## 5. Database (Prisma)

**Datasource:** MySQL/MariaDB · **Generator:** `prisma-client` → `src/generated/prisma`

### Enum (15)
`Role`, `UserStatus`, `JenisKaryawan`, `StatusSiswa`, `StatusLaporan`, `KategoriLaporan`, `ActivityStatus`, `TipeSoal`, `StatusBankSoal`, `Semester`, `StatusUjian`, `StatusPeserta`, `AlasanSelesai`, `StatusKoreksi`, `JenisPelanggaran`.

### Model (21)
Model lama: `User`, `Siswa`, `Karyawan`, `MataPelajaran`, `GuruMapel`, `Jurusan`, `Kelas`, `WaliKelas`, `TahunAjaran`, `SiswaKelas`, `School`, `Laporan`, `SystemSetting`, `ActivityLog`.

Model domain ujian baru: `BankSoal`, `BankSoalKelas`, `Soal`, `OpsiSoal`, `PernyataanSoal`, `PesertaUjian`, `AktivitasLog`.

### Migrasi
1. `20261024113838_table_new`
2. `20261111130917_add_mapel_status_created`
3. `20261112194420_add_wali_kelas`
4. `20261112233902_add_school_profile`
5. `20261113153035_add_laporan`
6. `20261113160904_add_system_settings_activity_log`
7. `20261114053411_school_logo_mediumtext`
8. `20261119120000_add_tahun_ajaran_history`
9. `20261122120234_init`
10. `20261122122721_add_pernyataan_soal`
11. `20261122132321_update_bank_soal`
12. `20261122135025_multi_kelas_bank_soal`
13. `20261124003447_add_aktivitas_log_bank_soal`
14. `20261124022305_update_bank_soal`

Tidak ada migrasi atau perubahan schema baru pada pembaruan ini; `src/lib/ujian-types.ts` hanya berupa tipe TypeScript untuk payload client.

### Kesenjangan schema
Belum ada model untuk `JawabanSiswa`, `HasilUjian`, dan detail monitoring/pelanggaran. Enum `AlasanSelesai`, `StatusKoreksi`, dan `JenisPelanggaran` sudah disiapkan tetapi belum dipakai model mana pun.

> Setiap perubahan `prisma/schema.prisma` wajib diikuti `npx prisma generate --config prisma7.config.ts`; sebelumnya pernah terjadi generated client stale.

---

## 6. Struktur API

Jumlah route handler saat ini: **34 file** (31 `route.ts` + 3 `route.js`), tidak berubah dari laporan sebelumnya.

- **Auth:** `login`, `logout`, `me`
- **Utilitas:** `test-db`
- **Admin:** `accounts`, `accounts/[id]`, `accounts/import`, `accounts/import/template`, `guru`, `kelas`, `kelas/[id]`, `mapel`, `mapel/[id]`, `tahunajaran`, `tahunajaran/[id]`, `tahunajaran/[id]/preview`, `tahunajaran/[id]/promote`, `school`, `laporan`, `laporan/[id]`, `system`, `system/settings`, `system/actions`, `system/ping`, `system/activity`
- **Guru:** `banksoal`, `banksoal/[id]`, `banksoal/upload`, `ujian`, `ujian/[id]/jadwal`, `ujian/[id]/mulai`, `ujian/[id]/hentikan`
- **Siswa:** `ujian/[id]/join`

Belum ada endpoint untuk: submit jawaban, autosave, hasil/koreksi, monitoring real-time, dan pengajuan laporan oleh siswa/guru. `src/app/api/monitoring/data.ts` masih modul data statis, bukan route handler. Tidak ada Server Action (`'use server'`); semua mutasi lewat Route Handlers.

---

## 7. Utang Teknis

1. Jawaban dan hasil ujian belum tersimpan; enum koreksi/pelanggaran belum terpakai.
2. `PengerjaanClient.tsx` sudah memakai soal/timer dari DB, tetapi jawaban masih state browser dan progres belum tersimpan permanen.
3. Riwayat siswa dan monitoring guru masih memakai data statis; header sudah real.
4. Kartu statistik dan "Aktivitas Terbaru" di dashboard siswa masih hardcoded.
5. `FilterTime` di `/siswa/ujian` belum memfilter data secara nyata.
6. Belum ada endpoint laporan dari sisi siswa/guru.
7. Belum ada test otomatis, termasuk untuk promosi tahun ajaran dan alur ujian.
8. `README.md` masih template bawaan.
9. `npm run lint` menyisakan 10 warning unused import/variable (0 error).
10. Masih ada file `.js` di tengah proyek TypeScript (`api/admin/kelas`, `api/admin/mapel`).
11. `src/components/guru/monitoring/detailmonitoring/PaginationCardmon.tsx` masih kosong.
12. Auto start/close memakai pendekatan lazy saat halaman/API diakses, bukan cron/job berjadwal.

---

## 8. Rekomendasi Langkah Selanjutnya

1. Tambah model `JawabanSiswa`, `HasilUjian`, dan relasinya; migrasi + generate Prisma.
2. Implementasi API autosave/submit jawaban dan koreksi otomatis untuk pilihan ganda.
3. Simpan jawaban ke DB dan ganti label "Progres tersimpan di sesi ini" setelah persistensi tersedia.
4. Hubungkan monitoring dan halaman history dengan data real dari database.
5. Ganti statistik dan aktivitas dashboard siswa dengan hitungan/`ActivityLog` asli.
6. Wire `FilterTime` ke query/filter ujian.
7. Tambah endpoint laporan untuk siswa/guru.
8. Tambah test otomatis untuk alur promosi tahun ajaran dan alur ujian (jadwal -> start -> join -> pengerjaan -> close).
9. Perbarui `README.md` dan bersihkan sisa warning lint.
10. Pertimbangkan cron/job atau endpoint heartbeat jika auto start/close harus berjalan tanpa ada yang membuka halaman.

---

## 9. Cara Menjalankan

```bash
npm install
# pastikan koneksi MariaDB di src/lib/prisma.ts / DATABASE_URL sesuai
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npm run lint
npm run build
npm run dev
```

Buka `http://localhost:3000`. Rute utama: `/` (login), `/admin`, `/admin/tahunajaran`, `/guru`, `/guru/banksoal`, `/guru/ujian`, `/siswa`, `/maintenance`.

---

## 10. Kesimpulan Singkat

Fitur inti yang sudah bisa dipakai end-to-end: **login, semua modul admin, tahun ajaran, bank soal guru, kelola ujian guru, join ujian siswa, dashboard ujian berlangsung, dan pengerjaan ujian dengan soal/timer/navigasi/progres dari database**. Dengan estimasi **~75%**, sisi siswa sudah jauh dari mock untuk alur masuk dan pengerjaan, tetapi belum menghasilkan hasil tersimpan. Prioritas berikutnya adalah persistensi jawaban + koreksi/hasil, lalu real-data untuk monitoring/riwayat, laporan user, dan pengujian otomatis sebelum siap produksi.
