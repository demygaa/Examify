import type { StatusBankSoal, TipeSoal } from "@/src/generated/prisma/client";
import type {
    AlasanSelesai,
    Semester,
    StatusKoreksi,
    StatusPeserta,
} from "@/src/generated/prisma/enums";

export type StatusUjianTampil = Extract<
    StatusBankSoal,
    "SIAP" | "BERLANGSUNG"
>;

export type StatusUjianLabel = StatusUjianTampil | "SELESAI";

export const STATUS_UJIAN_TAMPIL: StatusUjianTampil[] = [
    "SIAP",
    "BERLANGSUNG",
];

export const STATUS_UJIAN_LABEL: Record<StatusUjianLabel, string> = {
    SIAP: "SIAP",
    BERLANGSUNG: "BERLANGSUNG",
    SELESAI: "SELESAI",
};

export type UjianKartuData = {
    id: string;
    status: StatusUjianTampil;
    judul: string;
    mapel: string;
    kelas: string;
    jumlahSoal: number;
    durasiMenit: number;
    mulaiAt: string | null;
    selesaiAt: string | null;
    token: string | null;
    pesertaAktif: number;
};

export type OpsiTampil = {
    id: string;
    label: string;
    teks: string;
    gambarUrl: string | null;
};

export type PernyataanTampil = {
    id: string;
    teks: string;
};

export type SoalTampil = {
    id: string;
    urutan: number;
    tipe: TipeSoal;
    pertanyaan: string;
    gambarUrl: string | null;
    bobot: number;
    opsi: OpsiTampil[];
    pernyataan: PernyataanTampil[];
};

export type NilaiJawaban = string | string[] | Record<string, boolean>;
export type JawabanPeta = Record<string, NilaiJawaban>;
export type StatusNavigasi = "answered" | "review" | "unanswered";

export const KKM_NILAI = 75;

export type KriteriaPenilaian = {
    id: string;
    kriteria: string;
    skorMaks: number;
};

export type PenilaianEsai = {
    kriteria: {
        id: string;
        skor: number;
        alasan: string;
    }[];
    feedback: string;
};

export type HasilPenilaianEsai = PenilaianEsai & {
    totalSkor: number;
    skorMaksimum: number;
    nilaiPersentase: number;
};

export type DetailJawabanEsai = {
    jawabanSiswaId: string;
    siswaId: string;
    nama: string;
    nis: string | null;
    soalId: string;
    nomorSoal: number;
    pertanyaan: string;
    bobot: number;
    kunciEsai: string | null;
    rubrik: string | null;
    teksJawaban: string | null;
    skor: number | null;
    skorAi: number | null;
    umpanBalikAi: string | null;
    statusKoreksi: StatusKoreksi;
};

export type OpsiJawabanDetail = {
    label: string;
    teks: string;
    isBenar: boolean;
    dipilih: boolean;
};

export type PernyataanJawabanDetail = {
    teks: string;
    jawaban: boolean;
    dijawab: boolean;
    kunci: boolean;
};

export type DetailJawabanPeserta = {
    jawabanSiswaId: string;
    nomorSoal: number;
    tipe: TipeSoal;
    pertanyaan: string;
    bobot: number;
    skor: number | null;
    skorAi: number | null;
    umpanBalikAi: string | null;
    statusKoreksi: StatusKoreksi;
    ragu: boolean;
    teksJawaban: string | null;
    kunciEsai: string | null;
    opsi: OpsiJawabanDetail[];
    pernyataan: PernyataanJawabanDetail[];
};

export type StatistikNilai = {
    jumlahPeserta: number;
    rataRata: number;
    tertinggi: number;
    terendah: number;
    lulus: number;
    persentaseLulus: number;
    menungguKoreksi: number;
    rataRataDurasiMenit: number;
};

export type DistribusiNilai = {
    label: string;
    jumlah: number;
};

export type RiwayatUjianKartu = {
    id: string;
    judul: string;
    mapel: string;
    kelas: string[];
    tahun: string;
    semester: Semester;
    jumlahSoal: number;
    jumlahPeserta: number;
    tanggal: string;
    durasiMenit: number;
    rataRata: number;
    tertinggi: number;
    terendah: number;
    persentaseLulus: number;
    menungguKoreksi: number;
};

export type HasilPesertaRingkas = {
    pesertaUjianId: string;
    siswaId: string;
    nama: string;
    nis: string | null;
    skorMentah: number;
    skorMaksimum: number;
    nilai: number;
    lulus: boolean;
    status: StatusPeserta;
    alasanSelesai: AlasanSelesai | null;
    mulaiAt: string;
    selesaiAt: string | null;
    statusKoreksi: StatusKoreksi;
    durasiMenit: number;
};

export type DetailRiwayatUjian = {
    ujian: {
        id: string;
        judul: string;
        mapel: string;
        kelas: string[];
        tahun: string;
        semester: Semester;
        pembuat: string;
        jumlahSoal: number;
        durasiMenit: number;
        mulaiAt: string | null;
        selesaiAt: string | null;
    };
    statistik: StatistikNilai;
    distribusi: DistribusiNilai[];
    peserta: HasilPesertaRingkas[];
    jawabanEsai: DetailJawabanEsai[];
};

export type RiwayatUjianList = {
    data: RiwayatUjianKartu[];
    statistik: StatistikNilai;
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
};

export type RiwayatFilterOptions = {
    tahun: { id: string; nama: string }[];
    mapel: { id: string; nama: string }[];
    kelas: { id: string; kodeKelas: string }[];
};

export type DashboardDraftItem = {
    id: string;
    judul: string;
    mapel: string;
    jumlahSoal: number;
    updatedAt: string;
};

export type DashboardStatistikGuru = {
    totalUjian: number;
    ujianAktif: number;
    totalPeserta: number;
    pesertaAktifHariIni: number;
    ujianHariIni: number;
    ujianAkanDimulai: number;
};

export type DashboardUjianBerlangsungItem = {
    id: string;
    judul: string;
    kelas: string;
    timer: string;
    peserta: string;
    progres: string;
};

export type DashboardStatistikSiswa = {
    tersedia: number;
    dikerjakan: number;
    belumDikerjakan: number;
};

export type AktivitasSiswaItem = {
    id: string;
    aktivitas: string;
    tanggal: string;
};

export type RiwayatUjianSiswaItem = {
    id: string;
    judul: string;
    mapel: string;
    tanggal: string;
    status: string;
    nilai: string;
    keterangan: string;
};

export type UjianBelumSiswaItem = {
    id: string;
    judul: string;
    mapel: string;
    durasiMenit: number;
    jumlahSoal: number;
    sisaWaktu: string;
    tanggalBatas: string;
    href: string;
};
