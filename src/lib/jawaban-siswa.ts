import type { StatusKoreksi, TipeSoal } from "@/src/generated/prisma/client";
import type { Prisma } from "@/src/generated/prisma/client";
import type { JawabanPeta, NilaiJawaban } from "@/src/lib/ujian-types";

export type JawabanAwal = {
    jawaban: JawabanPeta;
    ragu: Record<string, boolean>;
};

type SoalUntukJawaban = {
    id: string;
    tipe: TipeSoal;
    bobot: number;
    skorParsial: boolean;
    opsi: { id: string; isBenar: boolean }[];
    pernyataan: { id: string; isBenar: boolean }[];
};

type HasilJawaban = {
    teksJawaban: string | null;
    opsiIds: string[];
    pernyataan: { pernyataanId: string; jawaban: boolean }[];
    skor: number | null;
    statusKoreksi: StatusKoreksi;
};

export class JawabanTidakValid extends Error {}

const BATAS_TEKS_ESAI = 20000;

export function adaJawaban(nilai: NilaiJawaban | null | undefined) {
    if (nilai === null || nilai === undefined) return false;
    if (typeof nilai === "string") return nilai.trim().length > 0;
    if (Array.isArray(nilai)) return nilai.length > 0;
    return Object.keys(nilai).length > 0;
}

function validasiOpsi(soal: SoalUntukJawaban, nilai: NilaiJawaban | null | undefined) {
    const daftarId = new Set(soal.opsi.map((item) => item.id));

    if (typeof nilai !== "string") {
        throw new JawabanTidakValid("Jawaban pilihan ganda tidak valid");
    }

    if (nilai.length === 0) {
        return { ids: [] as string[], teksJawaban: null };
    }

    if (!daftarId.has(nilai)) {
        throw new JawabanTidakValid("Opsi yang dipilih tidak tersedia");
    }

    return { ids: [nilai], teksJawaban: null };
}

function validasiKompleks(soal: SoalUntukJawaban, nilai: NilaiJawaban | null | undefined) {
    if (!Array.isArray(nilai)) {
        throw new JawabanTidakValid("Jawaban pilihan ganda kompleks tidak valid");
    }

    const daftarId = new Set(soal.opsi.map((item) => item.id));
    if (nilai.some((id) => typeof id !== "string" || !daftarId.has(id))) {
        throw new JawabanTidakValid("Opsi yang dipilih tidak tersedia");
    }

    return { ids: [...new Set(nilai)], teksJawaban: null };
}

function validasiBenarSalah(soal: SoalUntukJawaban, nilai: NilaiJawaban | null | undefined) {
    if (!nilai || typeof nilai !== "object" || Array.isArray(nilai)) {
        throw new JawabanTidakValid("Jawaban benar/salah tidak valid");
    }

    const daftarId = new Set(soal.pernyataan.map((item) => item.id));
    const entri = Object.entries(nilai);

    if (
        entri.some(
            ([id, jawaban]) =>
                !daftarId.has(id) || typeof jawaban !== "boolean"
        )
    ) {
        throw new JawabanTidakValid("Pernyataan yang dijawab tidak tersedia");
    }

    return {
        pernyataan: entri.map(([pernyataanId, jawaban]) => ({
            pernyataanId,
            jawaban: jawaban as boolean,
        })),
        teksJawaban: null,
    };
}

function hitungSkor(
    soal: SoalUntukJawaban,
    opsiIds: string[],
    pernyataan: { pernyataanId: string; jawaban: boolean }[]
) {
    const bobot = Number(soal.bobot);

    if (soal.tipe === "PILIHAN_GANDA") {
        const dipilih = soal.opsi.find((item) => item.id === opsiIds[0]);
        return dipilih?.isBenar ? bobot : 0;
    }

    if (soal.tipe === "PILIHAN_GANDA_KOMPLEKS") {
        const kunci = soal.opsi.filter((item) => item.isBenar).map((item) => item.id);
        const benarDipilih = opsiIds.filter((id) => kunci.includes(id)).length;
        const salahDipilih = opsiIds.length - benarDipilih;
        const tepat = opsiIds.length === kunci.length && benarDipilih === kunci.length;

        if (tepat) return bobot;
        if (!soal.skorParsial || kunci.length === 0) return 0;

        return Math.max(0, (bobot * (benarDipilih - salahDipilih)) / kunci.length);
    }

    if (soal.tipe === "BENAR_SALAH") {
        if (soal.pernyataan.length === 0 || pernyataan.length !== soal.pernyataan.length) {
            return 0;
        }

        const benar = pernyataan.filter((item) => {
            const kunci = soal.pernyataan.find(
                (pernyataanSoal) => pernyataanSoal.id === item.pernyataanId
            );
            return kunci?.isBenar === item.jawaban;
        }).length;

        return (bobot * benar) / soal.pernyataan.length;
    }

    return null;
}

export function normalisasiJawaban(
    soal: SoalUntukJawaban,
    nilai: NilaiJawaban | null | undefined
): HasilJawaban {
    if (soal.tipe === "ESAI") {
        if (nilai !== null && typeof nilai !== "string") {
            throw new JawabanTidakValid("Jawaban esai tidak valid");
        }

        const teks = nilai ?? "";
        if (teks.length > BATAS_TEKS_ESAI) {
            throw new JawabanTidakValid("Jawaban esai terlalu panjang");
        }

        return {
            teksJawaban: teks,
            opsiIds: [],
            pernyataan: [],
            skor: null,
            statusKoreksi: "BELUM",
        };
    }

    if (soal.tipe === "PILIHAN_GANDA") {
        const { ids } = validasiOpsi(soal, nilai);
        return {
            teksJawaban: null,
            opsiIds: ids,
            pernyataan: [],
            skor: hitungSkor(soal, ids, []),
            statusKoreksi: "OTOMATIS",
        };
    }

    if (soal.tipe === "PILIHAN_GANDA_KOMPLEKS") {
        const { ids } = validasiKompleks(soal, nilai);
        return {
            teksJawaban: null,
            opsiIds: ids,
            pernyataan: [],
            skor: hitungSkor(soal, ids, []),
            statusKoreksi: "OTOMATIS",
        };
    }

    const { pernyataan } = validasiBenarSalah(soal, nilai);
    return {
        teksJawaban: null,
        opsiIds: [],
        pernyataan,
        skor: hitungSkor(soal, [], pernyataan),
        statusKoreksi: "OTOMATIS",
    };
}

export async function simpanJawaban(
    tx: Prisma.TransactionClient,
    params: {
        pesertaUjianId: string;
        soal: SoalUntukJawaban;
        nilai: NilaiJawaban | null;
        ragu: boolean;
    }
) {
    const hasil = normalisasiJawaban(params.soal, params.nilai);
    const data = {
        ragu: params.ragu,
        teksJawaban: hasil.teksJawaban,
        skor: hasil.skor,
        statusKoreksi: hasil.statusKoreksi,
    };

    await tx.jawabanSiswa.upsert({
        where: {
            pesertaUjianId_soalId: {
                pesertaUjianId: params.pesertaUjianId,
                soalId: params.soal.id,
            },
        },
        create: {
            pesertaUjianId: params.pesertaUjianId,
            soalId: params.soal.id,
            ...data,
            opsi:
                hasil.opsiIds.length > 0
                    ? { create: hasil.opsiIds.map((opsiId) => ({ opsiId })) }
                    : undefined,
            pernyataan:
                hasil.pernyataan.length > 0
                    ? { create: hasil.pernyataan }
                    : undefined,
        },
        update: {
            ...data,
            opsi: {
                deleteMany: {},
                create: hasil.opsiIds.map((opsiId) => ({ opsiId })),
            },
            pernyataan: {
                deleteMany: {},
                create: hasil.pernyataan,
            },
        },
    });

    return { skor: hasil.skor, statusKoreksi: hasil.statusKoreksi };
}

type JawabanTersimpan = {
    soalId: string;
    teksJawaban: string | null;
    ragu: boolean;
    opsi: { opsiId: string }[];
    pernyataan: { pernyataanId: string; jawaban: boolean }[];
};

export function jawabanAwalDariDb(
    daftarSoal: { id: string; tipe: TipeSoal }[],
    jawabanTersimpan: JawabanTersimpan[]
): JawabanAwal {
    const jawaban: JawabanPeta = {};
    const ragu: Record<string, boolean> = {};

    for (const soal of daftarSoal) {
        const tersimpan = jawabanTersimpan.find((item) => item.soalId === soal.id);

        if (tersimpan?.ragu) {
            ragu[soal.id] = true;
        }

        if (!tersimpan) continue;

        if (soal.tipe === "ESAI") {
            jawaban[soal.id] = tersimpan.teksJawaban ?? "";
        } else if (soal.tipe === "PILIHAN_GANDA") {
            if (tersimpan.opsi[0]) jawaban[soal.id] = tersimpan.opsi[0].opsiId;
        } else if (soal.tipe === "PILIHAN_GANDA_KOMPLEKS") {
            jawaban[soal.id] = tersimpan.opsi.map((item) => item.opsiId);
        } else {
            jawaban[soal.id] = Object.fromEntries(
                tersimpan.pernyataan.map((item) => [item.pernyataanId, item.jawaban])
            );
        }
    }

    return { jawaban, ragu };
}
