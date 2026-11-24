import type { StatusBankSoal } from "@/src/generated/prisma/client";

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
