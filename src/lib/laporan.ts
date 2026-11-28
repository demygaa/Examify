import type {
    KategoriLaporan,
    StatusLaporan,
} from "@/src/generated/prisma/client";

export const KATEGORI_LAPORAN = [
    { value: "AKUN", label: "Akun" },
    { value: "SERVER", label: "Server" },
    { value: "SOAL", label: "Soal" },
] as const satisfies ReadonlyArray<{
    value: KategoriLaporan;
    label: string;
}>;

export const STATUS_LAPORAN = [
    { value: "PENDING", label: "Pending" },
    { value: "PROSES", label: "Proses" },
    { value: "SELESAI", label: "Selesai" },
] as const satisfies ReadonlyArray<{
    value: StatusLaporan;
    label: string;
}>;

export type KategoriLaporanForm = (typeof KATEGORI_LAPORAN)[number]["value"];
export type StatusLaporanForm = (typeof STATUS_LAPORAN)[number]["value"];

export const JUDUL_LAPORAN_MAKSIMAL = 120;
export const ISI_LAPORAN_MAKSIMAL = 2000;

export function adalahKategoriLaporan(
    value: unknown
): value is KategoriLaporanForm {
    return (
        typeof value === "string" &&
        KATEGORI_LAPORAN.some((item) => item.value === value)
    );
}

export function adalahStatusLaporan(value: unknown): value is StatusLaporanForm {
    return (
        typeof value === "string" &&
        STATUS_LAPORAN.some((item) => item.value === value)
    );
}

export function kategoriLaporanLabel(kategori: KategoriLaporan): string {
    return (
        KATEGORI_LAPORAN.find((item) => item.value === kategori)?.label ??
        "Lainnya"
    );
}

export function statusLaporanLabel(status: StatusLaporan): string {
    return (
        STATUS_LAPORAN.find((item) => item.value === status)?.label ?? status
    );
}

export function statusLaporanWarna(status: StatusLaporan): string {
    if (status === "PENDING") {
        return "rounded bg-orange-100 px-2 py-1 text-[10px] font-semibold text-orange-700";
    }
    if (status === "PROSES") {
        return "rounded bg-blue-100 px-2 py-1 text-[10px] font-semibold text-blue-700";
    }
    return "rounded bg-emerald-100 px-2 py-1 text-[10px] font-semibold text-emerald-700";
}

export type LaporanSerial = {
    id: string;
    judul: string;
    isi: string;
    kategori: KategoriLaporan;
    kategoriLabel: string;
    status: StatusLaporan;
    statusLabel: string;
    createdAt: string;
    updatedAt: string;
};

export function serialisasiLaporan(laporan: {
    id: string;
    judul: string;
    isi: string | null;
    kategori: KategoriLaporan;
    status: StatusLaporan;
    createdAt: Date;
    updatedAt: Date;
}): LaporanSerial {
    return {
        id: laporan.id,
        judul: laporan.judul,
        isi: laporan.isi ?? "",
        kategori: laporan.kategori,
        kategoriLabel: kategoriLaporanLabel(laporan.kategori),
        status: laporan.status,
        statusLabel: statusLaporanLabel(laporan.status),
        createdAt: laporan.createdAt.toISOString(),
        updatedAt: laporan.updatedAt.toISOString(),
    };
}
