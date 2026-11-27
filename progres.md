# Laporan Progres Examify

> Dibuat: 19 November 2026  
> Diperbarui: 28 November 2026  
> Lokasi repo: `D:\project\examify`  
> Branch: `main`  
> Commit terakhir: `4e10fff updatedatasiswa`

---

## 1. Ringkasan Umum

Examify adalah aplikasi ujian online berbasis **Next.js 16 (App Router)** dengan tiga peran utama: **Admin**, **Guru**, dan **Siswa**.

**Estimasi penyelesaian project saat ini: sekitar 91%.**

Fondasi, admin, bank soal, kelola ujian, dan alur siswa sudah matang. Pengalaman pengerjaan memakai data asli dari database (soal, opsi/pernyataan, timer, navigasi, progres, bobot per soal), jawaban autosave/submit, monitoring guru live, dashboard guru/siswa real-data, riwayat ujian guru/siswa, koreksi esai AI via Groq, override skor manual guru, dan halaman detail jawaban peserta tanpa modal. Yang masih terbuka terutama adalah **halaman hasil sisi siswa**, **detail riwayat/export siswa**, **laporan user**, serta **test otomatis**.

| Area | Status | Estimasi |
| --- | --- | --- |
| Autentikasi, otorisasi, proxy/maintenance | Selesai | 100% |
| Admin: akun, master data, tahun ajaran, sekolah, laporan, sistem | Selesai | 100% |
| Guru: bank soal & soal (CRUD, upload, preview, multi-kelas, bobot per soal, rubrik esai, log) | Selesai | 100% |
| Guru: kelola ujian (jadwal, token, auto start/close, hentikan, filter AJAX) | Selesai | 95% |
| Siswa: daftar ujian, join token, guard akses, dashboard real-data | Selesai | 100% |
| Siswa: pengerjaan (soal/timer/navigasi/progres dari DB) | Selesai | 95% |
| Siswa: jawaban tersimpan & submit | Selesai | 95% |
| Koreksi esai AI (Groq) + override skor guru | Selesai | 90% |
| Siswa: halaman hasil/koreksi esai | Awal | 20% |
| Monitoring live guru dengan data real | Selesai | 100% |
| Pengumuman guru → popup siswa saat ujian | Selesai | 95% |
| Riwayat & detail jawaban guru (guru + siswa, export guru) | Sebagian | 92% |
| Laporan dari siswa/guru & test otomatis | Awal | 10% |
| Dokumentasi/README & cleanup teknis | Sebagian | 45% |

Perhitungan kasar berbobot menghasilkan **~91%**, naik dari ~88% karena koreksi esai AI, override skor manual, dan halaman detail jawaban peserta sudah tersedia.

---

## 2. Teknologi yang Digunakan

- **Framework:** Next.js `16.3.3`, React `19.2.8`, TypeScript `^5`
- **Database:** MySQL/MariaDB, Prisma `^7.10.0` + `@prisma/adapter-mariadb`
- **Styling:** Tailwind CSS `^4`
- **Auth:** `jsonwebtoken` (JWT 7 hari) + `bcryptjs`, cookie `examify_token`
- **Lainnya:** `exceljs` (import akun), `systeminformation` (monitoring server), `lucide-react` (ikon), `openai` (client Groq untuk penilaian esai; `baseURL` `https://api.groq.com/openai/v1`, env `GROQ_API_KEY` dan `GROQ_MODEL`)
- **Lint:** ESLint `^9` + `eslint-config-next 16.3.3`

**Script:** `dev`, `build`, `start`, `lint`  
**Konfigurasi penting:** `next.config.ts` (`serverExternalPackages`), `prisma7.config.ts`, generator Prisma ke `src/generated/prisma`.

> `npm run build` dan `npx tsc --noEmit` lolos. `npm run lint` lolos dengan 0 error dan **3 warning** unused import lama (`LoginForm.tsx`, `StatisticCardMonitoring.tsx`, turun dari 10). Build menghasilkan 48 halaman statis plus rute dinamis, termasuk halaman detail jawaban peserta.

> README sudah diselaraskan dengan laporan ini (estimasi ~91%, fitur AI/override, halaman detail jawaban, dan env Groq).

---

## 3. Riwayat Git

| Commit | Tanggal | Keterangan |
| --- | --- | --- |
| `ec09f79` | 2026-08-30 | Initial commit dari Create Next App |
| `5aaac02` | 2026-09-22 | Upload file |
| `8949cfc` | 2026-11-14 | Update admin |
| `495ab12` | 2026-11-24 | Update guru kelola bank soal dan kelola ujian |
| `4e10fff` | 2026-11-25 | Update data siswa |

- Total file terlacak: **452**.
- Working tree belum bersih: **81 file modified**, **1 file deleted** (`src/app/api/monitoring/data.ts`), dan **54 file untracked** dari total status `git status --porcelain`.
- Perubahan aktif mencakup dashboard guru/siswa real-data, riwayat guru/siswa + export, monitoring/pengumuman, kelola kelas/jurusan, helper bersama, bobot per soal, rubrik esai, penilaian AI Groq, override skor guru, halaman detail jawaban peserta, dan tipe aman untuk soal.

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
- **Bobot per soal** di form create/edit (`0,01` - `9999,99`, maksimal 2 desimal, default `1`) ikut tersimpan di `Soal.bobot`, ditampilkan di kartu draft, dan dipakai saat menghitung nilai; tidak perlu migrasi karena kolom sudah ada.
- Bobot bersifat **per soal**, bukan bobot global ujian; nilai akhir adalah `Σ(skor jawaban × bobot soal) / Σ(bobot jawaban)`.
- Untuk `ESAI`, form create/edit menyediakan editor rubrik dinamis (kriteria + `skor_maks`, maksimal 20 kriteria) yang disimpan di `Soal.rubrik` bersama `kunciEsai`; rubrik tampil di preview dan dipakai prompt AI. Jika kosong, pemakaian AI memakai satu kriteria default dengan `skor_maks: 100`.
- Validasi soal lengkap sebelum status `SIAP`, termasuk validasi bobot dan rubrik di client dan server.
- Log aktivitas guru: buat, update, hapus, atur jadwal, mulai, hentikan, auto start/close, nilai esai AI, override skor.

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

**Riwayat guru**
- Helper `src/lib/riwayat-ujian.ts` + `src/lib/riwayat-ujian-server.ts`; API `/api/guru/history`, `/api/guru/history/[ujianId]`, dan `/api/guru/history/[ujianId]/export`.
- Halaman `/guru/history` dan detail `/guru/history/detailhasil/[ujianId]` memakai data DB dengan filter/status, statistik, dan tabel nilai; export PDF/Excel tersedia.
- Nilai dihitung lewat helper terpusat `nilaiBerbobot()` di `src/lib/grading/nilai-ujian.ts`: `Σ(persen tiap jawaban × bobot soal) / Σ(bobot)`, dengan KKM `75`; esai `statusKoreksi: BELUM` ditandai menunggu koreksi.
- Tabel peserta pada detail hasil memiliki ikon eye yang menuju halaman penuh `/guru/history/detailhasil/[ujianId]/peserta/[pesertaUjianId]` (bukan modal), sehingga sidebar guru tetap tampil dan daftar soal yang banyak lebih nyaman. Halaman ini menampilkan pertanyaan, jawaban siswa, kunci, status koreksi, skor AI untuk esai, pencarian, serta input skor per jawaban.
- `GET /api/guru/history/[ujianId]/peserta/[pesertaUjianId]` mengambil detail jawaban peserta secara owner-scoped; `PATCH /api/guru/history/[ujianId]/jawaban/[jawabanId]` menyimpan override skor manual.

**Koreksi esai AI**
- Helper baru: `src/lib/grading/rubrik.ts`, `penilaian-esai.ts`, `umpan-balik-ai.ts`, dan `nilai-ujian.ts`; tipe pendukung di `src/lib/ujian-types.ts`.
- `penilaian-esai.ts` memakai SDK `openai` dengan `baseURL` Groq, JSON schema `strict`, prompt injection guard, retry/timeout, clamp skor per kriteria, dan menghitung persentase di backend — bukan mempercayai angka dari model.
- `POST /api/guru/history/[ujianId]/nilai-ai` menilai esai `BELUM`/`SELESAI` secara batch (chunk 3, `Promise.allSettled`), menulis `skor`, `skorAi` (persentase `0-100`), `umpanBalikAi` (JSON string), dan `statusKoreksi: DIKOREKSI_AI`; tab **Esai** di detail hasil menyediakan tombol nilai semua/per jawaban.
- Override guru untuk esai memakai `skorPersentase`; override untuk semua tipe soal di halaman detail jawaban memakai `skor` dalam satuan bobot soal. Keduanya menandai `DIVERIFIKASI_GURU`, menulis `ActivityLog`, dan `revalidatePath`.
- Penilaian non-esai dari `simpanJawaban` tidak diubah; penilaian AI hanya menyentuh `ESAI`.

**Dashboard guru**
- Helper `src/lib/dashboard-guru-server.ts` menyediakan jadwal, draft, statistik, dan ujian berlangsung dari database; `formatWaktuRelatif` ada di `src/lib/format.ts`.
- `TabelUjian`, `Ujianjadwal`, `TabelDraft`, `DraftSoal`, dan statistik memakai data real.
- `CardExamLive` hanya dirender jika benar-benar ada ujian `BERLANGSUNG`; fallback contoh sudah dihapus, empty state menautkan ke `/guru/ujian`.
- `src/app/guru/page.tsx` memanggil `jalankanTransisiUjianOtomatis(profile.karyawanId)` sekali per kunjungan dashboard.

### 4.5 Siswa

**Header & identitas**
- Semua header siswa (dashboard, daftar ujian, join, pengerjaan, history, notdone) menerima `nama` dan `kelas` dari `getSiswaProfile()`; hardcode `"Dimas Prayoga"` / `"XI RPL 1"` sudah dihapus.

**Daftar ujian & dashboard**
- Helper bersama `src/lib/siswa-ujian.ts` → `getUjianBerlangsungSiswa(profile, { batas, urutan })`:
  - Filter `deletedAt: null`, `status: BERLANGSUNG`, `selesaiAt > now`, dan kelas aktif siswa (`semuaKelas` atau `targetKelas`).
  - Menandai ujian yang sudah dikerjakan dari `PesertaUjian.status = SELESAI`.
  - Opsi `urutan: "selesai"` (default, dipakai `/siswa/ujian`) atau `"mulai"` (kedekatan `mulaiAt` dengan sekarang).
- `/siswa/ujian` memakai helper tanpa batas, kartu `ExamifyCard` status-aware (`BERLANGSUNG`/`SELESAI`), menampilkan jumlah soal, dan banner untuk `error=ujian-tidak-aktif`, `error=ujian-selesai`, serta `selesai=1`.
- Dashboard `/siswa` menampilkan **2 ujian** dengan jam mulai paling dekat dengan waktu sekarang + tautan "Lihat Semua"; empty state tersedia.
- Kartu statistik dan "Aktivitas Terbaru" dashboard siswa sudah real-data via `src/lib/dashboard-siswa-server.ts` (`AktivitasLog`/`PesertaUjian`/`JawabanSiswa`).
- `FilterTimeNav` di `/siswa/ujian` sudah diwire ke filter status `SEMUA/BERLANGSUNG/TERSELESAI`; `FilterTime` lama tidak dipakai.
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
- Jawaban autosave per soal lewat `/api/siswa/ujian/[id]/jawaban`; submit akhir lewat `/api/siswa/ujian/[id]/selesai` dengan `alasan` (`SUBMIT_SISWA`/`WAKTU_HABIS`).
- Heartbeat 15 detik dan deteksi pindah tab/keluar fullscreen mengisi `terakhirAktifAt` serta `LogPelanggaran` untuk monitoring guru.
- Progres dihitung dari jumlah soal terisi dan ditampilkan di header/status simpan.

**Riwayat & belum dikerjakan**
- `/siswa/history` memakai `src/lib/riwayat-siswa-server.ts`: statistik, filter mapel, dan tabel dari `PesertaUjian`/`BankSoal`; nilai dihitung dari `JawabanSiswa.skor × Soal.bobot` dengan KKM `75`, esai `BELUM` ditandai menunggu koreksi.
- `/siswa/history/notdone` memakai `src/lib/notdone-siswa-server.ts` untuk daftar dan statistik ujian yang belum diselesaikan; aksi menyesuaikan status `SIAP`/`BERLANGSUNG`.
- Detail per ujian dan export untuk siswa belum tersedia (fitur ini baru ada di sisi guru).

Masih perlu diselesaikan:
- Penulis koreksi esai (AI + manual) sudah ada di sisi guru, tetapi **halaman hasil siswa** belum menampilkan umpan balik AI / skor final.
- Model/API `HasilUjian` belum ada; nilai masih dihitung langsung dari `JawabanSiswa`.
- Detail riwayat per ujian dan export untuk siswa belum tersedia.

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

### Model (26)
Model lama: `User`, `Siswa`, `Karyawan`, `MataPelajaran`, `GuruMapel`, `Jurusan`, `Kelas`, `WaliKelas`, `TahunAjaran`, `SiswaKelas`, `School`, `Laporan`, `SystemSetting`, `ActivityLog`.

Model domain ujian: `BankSoal`, `BankSoalKelas`, `Soal`, `OpsiSoal`, `PernyataanSoal`, `PesertaUjian`, `AktivitasLog`, `JawabanSiswa`, `JawabanOpsi`, `JawabanPernyataan`, `LogPelanggaran`, `Pengumuman`.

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
15. `20261125053940_add_jawaban_siswa`
16. `20261127102222_add_monitoring_peserta`
17. `20261127113636_add_pengumuman`

`PesertaUjian` mendapat `terakhirAktifAt` dan `alasanSelesai` untuk monitoring live. Model `Pengumuman` menyimpan `isi`, `bankSoalId`, `pembuatId`, dan `createdAt`. `Soal.bobot` berupa `Decimal(6,2)` dengan default `1` dan dipakai untuk bobot per soal. `src/lib/ujian-types.ts` berupa tipe TypeScript untuk payload client; `src/lib/monitoring.ts` berisi tipe dan konstanta monitoring; `src/lib/pengumuman.ts` berisi tipe/konstanta pengumuman.

> `src/lib/prisma.ts` punya `skemaVersi` yang harus diubah ke nama migrasi terbaru setiap kali schema berubah, jika tidak client lama di `globalThis` akan dipakai ulang saat dev.

### Kesenjangan schema
Belum ada model `HasilUjian`; nilai masih dihitung langsung dari `JawabanSiswa`. `AlasanSelesai`, `StatusKoreksi`, dan `JenisPelanggaran` sudah dipakai (`PesertaUjian`, `JawabanSiswa`, `LogPelanggaran`). Penulis koreksi esai/AI kini ada di `src/lib/grading/` dan menulis ke field `skor`, `skorAi`, `umpanBalikAi`, serta `statusKoreksi` pada `JawabanSiswa`; tidak perlu migrasi schema tambahan untuk fitur ini.

> Setiap perubahan `prisma/schema.prisma` wajib diikuti `npx prisma generate --config prisma7.config.ts`; sebelumnya pernah terjadi generated client stale.

---

## 6. Struktur API

Jumlah route handler saat ini: **55 file** (52 `route.ts` + 3 `route.js`), bertambah dari laporan sebelumnya.

- **Auth:** `login`, `logout`, `me`
- **Utilitas:** `test-db`
- **Admin:** `accounts`, `accounts/[id]`, `accounts/import`, `accounts/import/template`, `guru`, `jurusan`, `jurusan/[id]`, `kelas`, `kelas/[id]`, `kelas/[id]/detail`, `kelas/[id]/siswa`, `kelas/[id]/siswa/[siswaId]`, `kelas/[id]/wali`, `mapel`, `mapel/[id]`, `siswa/tersedia`, `tahunajaran`, `tahunajaran/[id]`, `tahunajaran/[id]/preview`, `tahunajaran/[id]/promote`, `school`, `laporan`, `laporan/[id]`, `system`, `system/settings`, `system/actions`, `system/ping`, `system/activity`
- **Guru:** `banksoal`, `banksoal/[id]`, `banksoal/upload`, `history`, `history/[ujianId]`, `history/[ujianId]/export`, `history/[ujianId]/nilai-ai`, `history/[ujianId]/jawaban/[jawabanId]`, `history/[ujianId]/peserta/[pesertaUjianId]`, `monitoring`, `monitoring/[ujianId]`, `ujian`, `ujian/[id]/jadwal`, `ujian/[id]/mulai`, `ujian/[id]/hentikan`, `ujian/[id]/pengumuman`, `ujian/[id]/laporan-pelanggaran`
- **Siswa:** `ujian/[id]/join`, `ujian/[id]/jawaban`, `ujian/[id]/selesai`, `ujian/[id]/heartbeat`, `ujian/[id]/pelanggaran`, `ujian/[id]/pengumuman`

Endpoint tersedia: autosave jawaban, submit, heartbeat, pelanggaran siswa, kirim pengumuman guru (`POST /api/guru/ujian/[id]/pengumuman`), polling pengumuman siswa (`GET /api/siswa/ujian/[id]/pengumuman`), monitoring guru (`/api/guru/monitoring` list + detail), riwayat guru + detail + export, detail jawaban peserta, koreksi esai AI, override skor manual, dan export laporan pelanggaran. Mutasi bank soal/ujian/siswa/koreksi sudah memanggil `revalidatePath` untuk path guru/siswa terkait. Yang belum ada: halaman hasil/koreksi sisi siswa dan pengajuan laporan oleh siswa/guru. Fixture statis `src/app/api/monitoring/data.ts` sudah dihapus. Tidak ada Server Action (`'use server'`); semua mutasi lewat Route Handlers.

---

## 7. Utang Teknis

1. Belum ada model/API `HasilUjian`; nilai riwayat masih dihitung langsung dari jawaban, meskipun koreksi esai AI dan override skor sudah ditulis ke `JawabanSiswa`.
2. `PengerjaanClient.tsx` sudah autosave/submit, tetapi `index`, status simpan, dan timer masih state browser.
3. Riwayat guru/siswa sudah real-data dan detail jawaban peserta sudah berupa halaman penuh dengan sidebar; **detail per ujian dan export siswa** belum tersedia.
4. Dashboard guru/siswa sudah real-data, termasuk `CardExamLive` yang hanya tampil saat ada ujian berlangsung.
5. `FilterTimeNav` di `/siswa/ujian` sudah memfilter data; komponen `FilterTime` lama bisa dibersihkan.
6. Belum ada endpoint laporan dari sisi siswa/guru.
7. Belum ada test otomatis, termasuk untuk promosi tahun ajaran dan alur ujian.
8. `README.md` sudah diselaraskan dengan laporan ini; sisa penyesuaian hanya jika estimasi berubah lagi.
9. `npm run lint` menyisakan 3 warning unused import lama (0 error).
10. Masih ada 3 file `.js` di tengah proyek TypeScript (`api/admin/kelas/route.js`, `api/admin/mapel/route.js`, `api/admin/mapel/[id]/route.js`).
11. `src/components/guru/monitoring/detailmonitoring/PaginationCardmon.tsx` masih kosong.
12. Auto start/close memakai pendekatan lazy saat halaman/API diakses, bukan cron/job berjadwal.
13. Penilaian esai AI belum diuji live dari UI; verifikasi baru sampai build/typecheck/lint dan script referensi `script/tes-groq.mjs`.

---

## 8. Rekomendasi Langkah Selanjutnya

1. Tambah halaman hasil siswa untuk menampilkan skor final, `umpanBalikAi`, dan status koreksi; lalu pertimbangkan model/API `HasilUjian` jika ringkasan perlu dipersisten.
2. Tambah detail riwayat per ujian dan export untuk siswa, menyamakan kapabilitas dengan sisi guru.
3. Tambah endpoint laporan untuk siswa/guru dan uji live penilaian esai dengan kredensial Groq.
4. Tambah test otomatis untuk alur promosi tahun ajaran dan alur ujian (jadwal -> start -> join -> autosave -> submit -> monitoring -> close).
5. Bersihkan sisa warning lint, komponen `FilterTime` lama, `PaginationCardmon.tsx`, dan 3 file `.js` lama.
6. Pertimbangkan cron/job jika auto start/close harus berjalan tanpa ada yang membuka halaman (heartbeat siswa sudah ada untuk status online).
7. Perbarui `README.md` bersamaan dengan laporan ini jika estimasi atau fitur berubah lagi.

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

Untuk koreksi esai AI, siapkan `GROQ_API_KEY` di `.env` dan opsional `GROQ_MODEL` (default `openai/gpt-oss-120b`); tanpa keduanya, tombol penilaian AI akan mengembalikan error yang jelas.

Buka `http://localhost:3000`. Rute utama: `/` (login), `/admin`, `/admin/tahunajaran`, `/guru`, `/guru/banksoal`, `/guru/ujian`, `/guru/history/detailhasil/[ujianId]`, `/siswa`, `/maintenance`.

---

## 10. Kesimpulan Singkat

Fitur inti yang sudah bisa dipakai end-to-end: **login, semua modul admin, tahun ajaran, bank soal dengan bobot dan rubrik per soal, kelola ujian guru, dashboard guru/siswa real-data, join ujian siswa, pengerjaan dengan autosave/submit, monitoring ujian guru live (statistik, progres, heartbeat, pelanggaran, hentikan ujian), pengumuman guru yang muncul sebagai popup ringan di halaman siswa, riwayat ujian guru/siswa dengan export di sisi guru, koreksi esai AI via Groq, override skor manual, serta halaman detail jawaban peserta dengan sidebar tetap tampil**. Dengan estimasi **~91%**, prioritas berikutnya adalah halaman hasil/koreksi sisi siswa, detail riwayat/export siswa, laporan user, uji live AI, dan pengujian otomatis sebelum siap produksi.
