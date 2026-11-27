import type { PenilaianEsai } from "@/src/lib/ujian-types";

function angkaValid(nilai: unknown) {
    const angka = Number(nilai);
    return Number.isFinite(angka) ? angka : 0;
}

export function formatUmpanBalikAi(hasil: PenilaianEsai): string {
    return JSON.stringify({
        kriteria: hasil.kriteria.map((item) => ({
            id: item.id,
            skor: angkaValid(item.skor),
            alasan: String(item.alasan ?? ""),
        })),
        feedback: String(hasil.feedback ?? ""),
    });
}

export function parseUmpanBalikAi(
    teks: string | null | undefined
): PenilaianEsai | null {
    if (!teks?.trim()) return null;

    try {
        const data = JSON.parse(teks) as unknown;
        if (!data || typeof data !== "object" || Array.isArray(data)) return null;

        const objek = data as Record<string, unknown>;
        if (!Array.isArray(objek.kriteria)) return null;

        const kriteria = objek.kriteria
            .filter((item): item is Record<string, unknown> => {
                return Boolean(item) && typeof item === "object" && !Array.isArray(item);
            })
            .map((item) => ({
                id: typeof item.id === "string" ? item.id : "",
                skor: angkaValid(item.skor),
                alasan: typeof item.alasan === "string" ? item.alasan : "",
            }))
            .filter((item) => item.id || item.alasan);

        return {
            kriteria,
            feedback: typeof objek.feedback === "string" ? objek.feedback : "",
        };
    } catch {
        return { kriteria: [], feedback: teks };
    }
}
