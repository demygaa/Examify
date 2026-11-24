import { prisma } from "@/src/lib/prisma";

export function isValidTahunAjaranNama(value: unknown): value is string {
    if (typeof value !== "string") return false;

    const nama = value.trim();
    const match = /^(\d{4})\/(\d{4})$/.exec(nama);

    if (!match) return false;

    return Number(match[2]) === Number(match[1]) + 1;
}

export function suggestTargetKodeKelas(kodeKelas: string): string | null {
    const match = /^(XII|XI|X)-(.+)$/.exec(kodeKelas.trim().toUpperCase());

    if (!match) return null;

    const tingkat = match[1];
    const next = tingkat === "X" ? "XI" : tingkat === "XI" ? "XII" : null;

    return next ? `${next}-${match[2]}` : null;
}

export type KelasPromosiAksi = "PROMOSI" | "LULUS";

export function getKelasAksi(kodeKelas: string): {
    targetKodeKelas: string | null;
    aksi: KelasPromosiAksi;
} {
    const match = /^(XII|XI|X)-(.+)$/.exec(kodeKelas.trim().toUpperCase());

    if (!match) {
        return { targetKodeKelas: null, aksi: "PROMOSI" };
    }

    if (match[1] === "XII") {
        return { targetKodeKelas: null, aksi: "LULUS" };
    }

    return {
        targetKodeKelas: suggestTargetKodeKelas(kodeKelas),
        aksi: "PROMOSI",
    };
}

export async function getActiveTahunAjaran() {
    return prisma.tahunAjaran.findFirst({ where: { isActive: true } });
}
