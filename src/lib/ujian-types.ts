import type { StatusBankSoal, TipeSoal } from "@/src/generated/prisma/client";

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
