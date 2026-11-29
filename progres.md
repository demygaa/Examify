# Laporan Progres Examify

> Dibuat: 19 November 2026  
> Diperbarui: 29 November 2026  
> Lokasi repo: `D:\project\examify`  
> Branch: `main`  
> Commit terakhir: `753f498 tambahfiturlaporan`  
> Status: seluruh fitur dan alur sudah diuji manual oleh user dan berjalan baik

---

## 1. Ringkasan Umum

Examify adalah aplikasi ujian online berbasis **Next.js 16 (App Router)** dengan tiga peran utama: **Admin**, **Guru**, dan **Siswa**.

**Penyelesaian project saat ini: 100%** — seluruh fitur dan alur sudah diuji manual oleh user dan berjalan baik.

Fondasi, admin, bank soal, kelola ujian, dan alur siswa sudah matang. Pengalaman pengerjaan memakai data asli dari database (soal, opsi/pernyataan, timer, navigasi, progres, bobot per soal), jawaban autosave/submit, monitoring guru live, dashboard guru/siswa real-data, riwayat ujian guru/siswa, koreksi esai AI via Groq, override skor manual guru, halaman detail jawaban peserta tanpa modal, **laporan siswa/guru/admin**, dan **AktivitasSiswa** yang tampil 5 terakhir di dashboard siswa. Sesuai keputusan, siswa hanya melihat **riwayat** (tanpa halaman hasil/koreksi terpisah) sebagai tampilan final. Penilaian AI kini membatasi 30 jawaban per request, memberi jeda antar kelompok, retry 429, dan menampilkan progres di panel guru. Seluruh alur dinyatakan selesai tanpa fitur yang tertunda.

| Area | Status | Penyelesaian |
| --- | --- | --- |
| Autentikasi, otorisasi, proxy/maintenance | Selesai | 100% |
| Admin: akun, master data, tahun ajaran, sekolah, laporan, sistem | Selesai | 100% |
| Guru: bank soal & soal (CRUD, upload, preview, multi-kelas, bobot per soal, rubrik esai, log) | Selesai | 100% |
| Guru: kelola ujian (jadwal, token, auto start/close, hentikan, filter AJAX) | Selesai | 100% |
| Siswa: daftar ujian, join token, guard akses, dashboard real-data | Selesai | 100% |
| Siswa: pengerjaan (soal/timer/navigasi/progres dari DB) | Selesai | 100% |
| Siswa: jawaban tersimpan & submit | Selesai | 100% |
| Koreksi esai AI (Groq, batch/progres/retry) + override skor guru | Selesai | 100% |
| Siswa: riwayat final (tanpa halaman hasil, sesuai desain) | Selesai | 100% |
| Monitoring live guru dengan data real | Selesai | 100% |
| Pengumuman guru → popup siswa saat ujian | Selesai | 100% |
| Riwayat & detail jawaban guru (export guru) | Selesai | 100% |
| Laporan siswa/guru/admin | Selesai | 100% |
| AktivitasSiswa + dashboard 5 kegiatan terakhir | Selesai | 100% |
| Verifikasi lint/typecheck/build + uji manual seluruh alur oleh user | Selesai | 100% |
| Dokumentasi/README & sinkronisasi laporan | Selesai | 100% |

Project dinyatakan **100% selesai**: laporan user, AktivitasSiswa, finalisasi riwayat siswa, perbaikan penilaian AI, dan verifikasi manual seluruh alur sudah dilakukan. Tidak ada fitur yang tertunda.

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

> `npm run build` dan `npx tsc --noEmit` lolos. `npm run lint` lolos dengan 0 error dan **3 warning** unused import lama (`LoginForm.tsx`, `StatisticCardMonitoring.tsx`, turun dari 10). Build menghasilkan 52 halaman statis plus rute dinamis, termasuk halaman detail jawaban peserta, laporan guru/siswa, dan aktivitas siswa.

> README sudah diselaraskan dengan laporan ini (100% selesai, laporan, AktivitasSiswa, riwayat siswa final, fitur AI/override, halaman detail jawaban, dan env Groq).

---

## 3. Riwayat Git

| Commit | Tanggal | Keterangan |
| --- | --- | --- |
| `ec09f79` | 2026-08-30 | Initial commit dari Create Next App |
| `5aaac02` | 2026-09-22 | Upload file |
| `8949cfc` | 2026-11-14 | Update admin |
| `495ab12` | 2026-11-24 | Update guru kelola bank soal dan kelola ujian |
| `4e10fff` | 2026-11-25 | Update data siswa |
| `6554e0d` | 2026-11-28 | penyelesaiianujian |
| `753f498` | 2026-11-28 | tambahfiturlaporan |

- Total file terlacak: **537**.
- Working tree belum bersih: **4 file modified**, **0 deleted**, dan **1 file untracked** (`prisma/resetujian.sql`) dari total status `git status --porcelain` (5 entri).
- Perubahan aktif mencakup retry rate-limit Groq (429, 3 kali dengan jeda 1/2/4 detik), pembatasan 30 jawaban per request dengan jeda 1 detik, progres "Menilai x/y jawaban" di panel koreksi esai, batas 10 baris pada aktivitas admin, dan skrip reset data ujian `prisma/resetujian.sql`.

---

## 4. Detail Progres per Area

### 4.1 Autentikasi dan Keamanan

- Halaman login utama (`/`) untuk Siswa/Guru dan login admin (`/login/admin`).
- API: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`. Login dan logout siswa kini menulis `AktivitasSiswa`.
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
- `POST /api/guru/history/[ujianId]/nilai-ai` menilai esai `BELUM`/`SELESAI` secara batch (maksimal 30 jawaban per request, chunk 2, `Promise.allSettled`, jeda 1 detik antar chunk), menulis `skor`, `skorAi` (persentase `0-100`), `umpanBalikAi` (JSON string), dan `statusKoreksi: DIKOREKSI_AI`; tab **Esai** di detail hasil menyediakan tombol nilai semua/per jawaban. Tombol "nilai semua" otomatis melanjutkan request berikutnya sampai habis dan menampilkan progres `Menilai x/y jawaban...`.
- Permintaan Groq melakukan retry untuk rate limit (`429`) hingga 3 kali dengan jeda 1/2/4 detik (`maxRetries: 3` pada SDK) dan mengembalikan pesan yang jelas jika kuota tetap habis.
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
- Kartu statistik dan "Aktivitas Terbaru" dashboard siswa sudah real-data via `src/lib/dashboard-siswa-server.ts`; kartu aktivitas kini membaca **hanya** tabel `AktivitasSiswa` milik `userId` yang login, diurutkan `tanggal desc`, 5 baris terakhir (fallback `PesertaUjian` dihapus).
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

**Riwayat & belum dikerjakan (final sesuai desain)**
- `/siswa/history` memakai `src/lib/riwayat-siswa-server.ts`: statistik, filter mapel, dan tabel dari `PesertaUjian`/`BankSoal`; nilai dihitung dari `JawabanSiswa.skor × Soal.bobot` dengan KKM `75`, esai `BELUM` ditandai menunggu koreksi.
- `/siswa/history/notdone` memakai `src/lib/notdone-siswa-server.ts` untuk daftar dan statistik ujian yang belum diselesaikan; aksi menyesuaikan status `SIAP`/`BERLANGSUNG`.
- Sesuai keputusan, siswa **tidak** mendapat halaman hasil/koreksi, detail per ujian, atau export; riwayat adalah satu-satunya tampilan akhir siswa dan dianggap selesai. `umpanBalikAi` tetap tersedia di sisi guru.
- Model/API `HasilUjian` sengaja tidak dibuat; nilai terus dihitung langsung dari `JawabanSiswa`.

**Laporan & aktivitas siswa**
- `/siswa/laporan` dan popup **Laporan** di halaman pengerjaan memakai `src/lib/laporan-server.ts` bersama `buatLaporanSaya()`; data own-scoped via `userId`, status `PENDING`/`PROSES`/`SELESAI`, dan masuk ke `/admin/kelolalaporan`.
- `/guru/laporan` memakai helper yang sama; label kategori `SOAL` diselaraskan menjadi `"Soal"` di tabel admin.
- Model `AktivitasSiswa` menyimpan `id` (cuid), `userId` FK `User.id`, `aktivitas` (`@db.Text`), dan `tanggal` (`DateTime @default(now())`).
- `src/lib/aktivitas-siswa.ts` → `catatAktivitasSiswa()` menjadi satu titik tulis dengan `try/catch` agar gagal log tidak menggagalkan aksi utama.
- Yang tercatat: login, logout, `Mengerjakan ujian: <judul>`, `Selesai ujian: <judul>`, pelanggaran ujian, kirim laporan, dan `Ujian ditutup otomatis: <judul>` dari transisi sistem.
- Dashboard hanya mengambil 5 aktivitas terakhir milik akun tersebut; tidak ada data contoh/fallback lagi.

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

### Model (27)
Model lama: `User`, `Siswa`, `Karyawan`, `MataPelajaran`, `GuruMapel`, `Jurusan`, `Kelas`, `WaliKelas`, `TahunAjaran`, `SiswaKelas`, `School`, `Laporan`, `SystemSetting`, `ActivityLog`.

Model domain ujian: `BankSoal`, `BankSoalKelas`, `Soal`, `OpsiSoal`, `PernyataanSoal`, `PesertaUjian`, `AktivitasLog`, `AktivitasSiswa`, `JawabanSiswa`, `JawabanOpsi`, `JawabanPernyataan`, `LogPelanggaran`, `Pengumuman`.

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
18. `20261128000109_add_aktivitas_siswa`

`PesertaUjian` mendapat `terakhirAktifAt` dan `alasanSelesai` untuk monitoring live. Model `Pengumuman` menyimpan `isi`, `bankSoalId`, `pembuatId`, dan `createdAt`. `Soal.bobot` berupa `Decimal(6,2)` dengan default `1` dan dipakai untuk bobot per soal. `AktivitasSiswa` menyimpan `id`, `userId`, `aktivitas`, dan `tanggal` dengan index pada `userId` serta `tanggal`. `src/lib/ujian-types.ts` berupa tipe TypeScript untuk payload client; `src/lib/monitoring.ts` berisi tipe dan konstanta monitoring; `src/lib/pengumuman.ts` berisi tipe/konstanta pengumuman.

> `src/lib/prisma.ts` punya `skemaVersi` yang harus diubah ke nama migrasi terbaru setiap kali schema berubah, jika tidak client lama di `globalThis` akan dipakai ulang saat dev. Saat ini sudah `20261128000109_add_aktivitas_siswa` dan `aktivitasSiswa` masuk daftar `modelBaru`.

### Kesenjangan schema
Model `HasilUjian` sengaja tidak dibuat; sesuai desain siswa hanya melihat riwayat dan nilai terus dihitung dari `JawabanSiswa`. `AlasanSelesai`, `StatusKoreksi`, dan `JenisPelanggaran` sudah dipakai (`PesertaUjian`, `JawabanSiswa`, `LogPelanggaran`). Penulis koreksi esai/AI ada di `src/lib/grading/` dan menulis ke `skor`, `skorAi`, `umpanBalikAi`, serta `statusKoreksi` pada `JawabanSiswa`; tidak perlu migrasi tambahan untuk fitur ini.

> Setiap perubahan `prisma/schema.prisma` wajib diikuti `npx prisma generate --config prisma7.config.ts`; sebelumnya pernah terjadi generated client stale.

`prisma/resetujian.sql` bukan migrasi, melainkan skrip reset data ujian untuk uji coba: menghapus jawaban, pelanggaran, peserta, pengumuman, soal, dan bank soal di dalam satu transaksi.

---

## 6. Struktur API

Jumlah route handler saat ini: **59 file** (56 `route.ts` + 3 `route.js`), bertambah 4 endpoint laporan (guru/siswa, list + detail).

- **Auth:** `login`, `logout`, `me`
- **Utilitas:** `test-db`
- **Admin:** `accounts`, `accounts/[id]`, `accounts/import`, `accounts/import/template`, `guru`, `jurusan`, `jurusan/[id]`, `kelas`, `kelas/[id]`, `kelas/[id]/detail`, `kelas/[id]/siswa`, `kelas/[id]/siswa/[siswaId]`, `kelas/[id]/wali`, `mapel`, `mapel/[id]`, `siswa/tersedia`, `tahunajaran`, `tahunajaran/[id]`, `tahunajaran/[id]/preview`, `tahunajaran/[id]/promote`, `school`, `laporan`, `laporan/[id]`, `system`, `system/settings`, `system/actions`, `system/ping`, `system/activity`
- **Guru:** `banksoal`, `banksoal/[id]`, `banksoal/upload`, `history`, `history/[ujianId]`, `history/[ujianId]/export`, `history/[ujianId]/nilai-ai`, `history/[ujianId]/jawaban/[jawabanId]`, `history/[ujianId]/peserta/[pesertaUjianId]`, `laporan`, `laporan/[id]`, `monitoring`, `monitoring/[ujianId]`, `ujian`, `ujian/[id]/jadwal`, `ujian/[id]/mulai`, `ujian/[id]/hentikan`, `ujian/[id]/pengumuman`, `ujian/[id]/laporan-pelanggaran`
- **Siswa:** `laporan`, `laporan/[id]`, `ujian/[id]/join`, `ujian/[id]/jawaban`, `ujian/[id]/selesai`, `ujian/[id]/heartbeat`, `ujian/[id]/pelanggaran`, `ujian/[id]/pengumuman`

Endpoint tersedia: autosave jawaban, submit, heartbeat, pelanggaran siswa, kirim pengumuman guru (`POST /api/guru/ujian/[id]/pengumuman`), polling pengumuman siswa (`GET /api/siswa/ujian/[id]/pengumuman`), monitoring guru (`/api/guru/monitoring` list + detail), riwayat guru + detail + export, detail jawaban peserta, koreksi esai AI, override skor manual, export laporan pelanggaran, dan laporan own-scoped siswa/guru (`/api/siswa/laporan`, `/api/guru/laporan`). Mutasi bank soal/ujian/siswa/koreksi/laporan sudah memanggil `revalidatePath` untuk path terkait. Sesuai desain, halaman hasil/koreksi sisi siswa tidak dibuat; siswa cukup melihat `/siswa/history`. Fixture statis `src/app/api/monitoring/data.ts` sudah dihapus. Tidak ada Server Action (`'use server'`); semua mutasi lewat Route Handlers.

---

## 7. Catatan Teknis (tidak menghalangi penyelesaian 100%)

1. Test otomatis tidak dibuat; seluruh alur sudah diverifikasi manual oleh user dan berjalan baik, sehingga tidak menjadi penghalang penyelesaian.
2. `PengerjaanClient.tsx` menyimpan `index`, status simpan, dan timer di state browser; jawaban tetap autosave dan submit ke database.
3. Sesuai keputusan, siswa hanya melihat riwayat; tidak direncanakan halaman hasil/koreksi, detail per ujian, atau export siswa. Ini bukan utang fitur.
4. Dashboard guru/siswa sudah real-data, termasuk `CardExamLive` dan 5 aktivitas terakhir dari `AktivitasSiswa`.
5. `FilterTimeNav` di `/siswa/ujian` sudah memfilter data; komponen `FilterTime` lama hanya perlu dibersihkan jika diinginkan.
6. Endpoint laporan siswa/guru sudah tersedia dan terhubung ke `/admin/kelolalaporan`.
7. `npm run lint` menyisakan 3 warning unused import lama (0 error); tidak mengganggu runtime.
8. Masih ada 3 file `.js` di tengah proyek TypeScript (`api/admin/kelas/route.js`, `api/admin/mapel/route.js`, `api/admin/mapel/[id]/route.js`).
9. `src/components/guru/monitoring/detailmonitoring/PaginationCardmon.tsx` masih kosong dan belum dipakai.
10. Auto start/close memakai pendekatan lazy saat halaman/API diakses, bukan cron/job berjadwal; heartbeat siswa sudah mengisi status online.
11. Penilaian esai AI (termasuk retry 429 dan batching), laporan, dan alur utama sudah diuji manual oleh user; `script/tes-groq.mjs` tetap jadi referensi kredensial/format respons.
12. `README.md` sudah diselaraskan dengan laporan ini (100% selesai).
13. `prisma/resetujian.sql` adalah skrip reset data ujian untuk keperluan uji coba, bukan migrasi produksi.
14. Jika `npx tsc --noEmit` error pada `.next/dev/types/routes.d.ts` (tipe generate Next.js yang stale), hapus folder `.next` lalu jalankan `npx next typegen` sebelum `tsc`; ini bukan error kode sumber.

---

## 8. Rekomendasi Opsional (setelah status 100%)

1. Jika diinginkan, tambah test otomatis untuk regression promosi tahun ajaran, ujian (jadwal -> start -> join -> autosave -> submit -> monitoring -> close), laporan, dan `AktivitasSiswa`.
2. Bersihkan sisa warning lint, komponen `FilterTime` lama, `PaginationCardmon.tsx`, dan 3 file `.js` lama.
3. Pertimbangkan cron/job hanya jika auto start/close harus berjalan tanpa ada yang membuka halaman.
4. Lakukan uji migrasi/backup sebelum deploy produksi, terutama untuk migrasi `20261128000109_add_aktivitas_siswa`.
5. Perbarui `README.md` bersamaan dengan laporan ini jika ada fitur atau status yang berubah lagi.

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

Untuk koreksi esai AI, siapkan `GROQ_API_KEY` di `.env` dan opsional `GROQ_MODEL` (default `openai/gpt-oss-120b`); tanpa keduanya, tombol penilaian AI akan mengembalikan error yang jelas. `npx prisma migrate deploy` wajib dijalankan setelah menarik perubahan karena ada migrasi baru `add_aktivitas_siswa`. `prisma/resetujian.sql` dapat dipakai untuk mengosongkan data ujian saat uji coba (hati-hati: menghapus jawaban, peserta, dan bank soal).

Buka `http://localhost:3000`. Rute utama: `/` (login), `/admin`, `/admin/kelolalaporan`, `/admin/tahunajaran`, `/guru`, `/guru/banksoal`, `/guru/ujian`, `/guru/history/detailhasil/[ujianId]`, `/guru/laporan`, `/siswa`, `/siswa/laporan`, `/maintenance`.

---

## 10. Kesimpulan Singkat

Fitur inti yang sudah bisa dipakai end-to-end: **login, semua modul admin, tahun ajaran, bank soal dengan bobot dan rubrik per soal, kelola ujian guru, dashboard guru/siswa real-data, join ujian siswa, pengerjaan dengan autosave/submit, monitoring ujian guru live (statistik, progres, heartbeat, pelanggaran, hentikan ujian), pengumuman guru yang muncul sebagai popup ringan di halaman siswa, riwayat ujian guru/siswa dengan export di sisi guru, koreksi esai AI via Groq, override skor manual, halaman detail jawaban peserta dengan sidebar tetap tampil, laporan siswa/guru/admin, serta AktivitasSiswa yang menampilkan 5 kegiatan terakhir di dashboard siswa**. Sesuai desain, siswa hanya melihat riwayat dan ini dianggap final. Seluruh alur sudah diuji manual oleh user dan berjalan baik, sehingga proyek dinyatakan **100% selesai**; tidak ada fitur yang tertunda.
