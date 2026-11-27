import type { KriteriaPenilaian } from "@/src/lib/ujian-types";

const BATAS_KRITERIA = 20;
const BATAS_SKOR = 10000;

const KRITERIA_DEFAULT: KriteriaPenilaian = {
    id: "default",
    kriteria: "Kesesuaian makna jawaban dengan kunci jawaban",
    skorMaks: 100,
};

function bulatDuaDesimal(nilai: number) {
    return Math.round(nilai * 100) / 100;
}

function kriteriaDariObjek(value: unknown, index: number): KriteriaPenilaian | null {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;

    const item = value as Record<string, unknown>;
    const kriteria =
        typeof item.kriteria === "string" ? item.kriteria.trim() : "";
    const skorMaks = Number(item.skor_maks ?? item.skorMaks);

    if (
        !kriteria ||
        !Number.isFinite(skorMaks) ||
        skorMaks <= 0 ||
        skorMaks > BATAS_SKOR
    ) {
        return null;
    }

    const id =
        typeof item.id === "string" && item.id.trim()
            ? item.id.trim()
            : `kriteria-${index + 1}`;

    return { id, kriteria, skorMaks: bulatDuaDesimal(skorMaks) };
}

function kriteriaDariBaris(teks: string): KriteriaPenilaian[] | null {
    const daftar = teks
        .split(/\r?\n/)
        .map((baris) => baris.trim())
        .filter(Boolean);
    const hasil: KriteriaPenilaian[] = [];
    const idTerpakai = new Set<string>();

    daftar.forEach((baris, index) => {
        const cocok = baris.match(/^(.+?)\s*:\s*(\d+(?:[.,]\d+)?)$/);
        if (!cocok) return;

        const skorMaks = Number(cocok[2].replace(",", "."));
        const id = `kriteria-${index + 1}`;

        if (
            !Number.isFinite(skorMaks) ||
            skorMaks <= 0 ||
            skorMaks > BATAS_SKOR ||
            idTerpakai.has(id)
        ) {
            return;
        }

        idTerpakai.add(id);
        hasil.push({
            id,
            kriteria: cocok[1].trim(),
            skorMaks: bulatDuaDesimal(skorMaks),
        });
    });

    return hasil.length > 0 ? hasil : null;
}

function ambilArrayRubrik(data: unknown): unknown[] | null {
    if (Array.isArray(data)) return data;
    if (!data || typeof data !== "object") return null;

    const nilai = (data as Record<string, unknown>).kriteria;
    return Array.isArray(nilai) ? nilai : null;
}

export function rubrikDariTeks(teks: string | null | undefined): KriteriaPenilaian[] | null {
    if (!teks?.trim()) return null;

    try {
        const data = JSON.parse(teks) as unknown;
        const array = ambilArrayRubrik(data);
        if (!array) return null;

        const hasil: KriteriaPenilaian[] = [];
        const idTerpakai = new Set<string>();

        array.forEach((item, index) => {
            const kriteria = kriteriaDariObjek(item, index);
            if (!kriteria || idTerpakai.has(kriteria.id)) return;

            idTerpakai.add(kriteria.id);
            hasil.push(kriteria);
        });

        return hasil.length > 0 ? hasil : null;
    } catch {
        return kriteriaDariBaris(teks);
    }
}

export function parseRubrik(teks: string | null | undefined): KriteriaPenilaian[] {
    const hasil = rubrikDariTeks(teks);
    if (!hasil || hasil.length === 0) return [{ ...KRITERIA_DEFAULT }];
    return hasil.slice(0, BATAS_KRITERIA);
}

export function validasiRubrikTeks(teks: string | null | undefined): string | null {
    if (!teks?.trim()) return null;

    const hasil = rubrikDariTeks(teks);
    if (!hasil || hasil.length === 0) {
        return "Format rubrik tidak valid. Gunakan daftar kriteria JSON atau baris 'Kriteria: skor'.";
    }

    if (hasil.length > BATAS_KRITERIA) {
        return `Rubrik maksimal ${BATAS_KRITERIA} kriteria`;
    }

    if (hasil.some((item) => !item.kriteria || item.skorMaks <= 0)) {
        return "Setiap kriteria rubrik wajib memiliki nama dan skor maksimal lebih dari 0";
    }

    return null;
}

export function rubrikKeTeks(kriteria: KriteriaPenilaian[]): string {
    return JSON.stringify(
        kriteria.map((item) => ({
            id: item.id,
            kriteria: item.kriteria,
            skor_maks: item.skorMaks,
        }))
    );
}

export function rubrikKePrompt(kriteria: KriteriaPenilaian[]) {
    return kriteria.slice(0, BATAS_KRITERIA).map((item) => ({
        id: item.id,
        kriteria: item.kriteria,
        skor_maks: item.skorMaks,
    }));
}
