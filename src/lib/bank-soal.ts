import type {
    Prisma,
    Semester,
    StatusBankSoal,
    TipeSoal,
} from "@/src/generated/prisma/client";
import { validasiRubrikTeks } from "@/src/lib/grading/rubrik";

export type {
    Semester,
    StatusBankSoal,
    TipeSoal,
} from "@/src/generated/prisma/client";

export type StatusSimpan = "DRAFT" | "SIAP";

export type QuestionType =
    | "pilihan-ganda"
    | "pilihan-ganda-kompleks"
    | "benar-salah"
    | "esai";

export type BenarSalahDraftRow = {
    id: number;
    keterangan: string;
    jawaban: "benar" | "salah" | null;
};

export type QuestionDraft = {
    id: string;
    tipe: QuestionType;
    soal: string;
    gambar: string | null;
    bobot: number;
    jawaban: string[];
    jawabanBenar: number | number[] | null;
    contohJawaban: string;
    rubrik: string | null;
};

export type OpsiPayload = {
    urutan: number;
    label: string;
    teks: string;
    gambarUrl: string | null;
    isBenar: boolean;
};

export type PernyataanPayload = {
    urutan: number;
    teks: string;
    isBenar: boolean;
};

export type SoalPayload = {
    urutan: number;
    tipe: TipeSoal;
    pertanyaan: string;
    gambarUrl: string | null;
    bobot: number;
    pembahasan: string | null;
    kunciEsai: string | null;
    rubrik: string | null;
    skorParsial: boolean;
    opsi: OpsiPayload[];
    pernyataan: PernyataanPayload[];
};

export type BankSoalPayload = {
    judul: string;
    deskripsi: string | null;
    mapelId: string;
    kelasId?: string | null;
    kelasIds: string[];
    semuaKelas: boolean;
    tahunAjaranId: string;
    semester: Semester;
    durasiMenit: number;
    status: StatusSimpan;
    soal: SoalPayload[];
};

export const bankSoalDetailInclude = {
    mapel: true,
    kelas: true,
    targetKelas: { include: { kelas: true } },
    tahunAjaran: true,
    soal: {
        include: {
            opsi: true,
            pernyataan: true,
        },
    },
} as const satisfies Prisma.BankSoalInclude;

export type BankSoalDetail = Prisma.BankSoalGetPayload<{
    include: typeof bankSoalDetailInclude;
}>;

export type OpsiPreview = {
    id: string;
    urutan: number;
    label: string;
    teks: string;
    gambarUrl: string | null;
    isBenar: boolean;
};

export type PernyataanPreview = {
    id: string;
    urutan: number;
    teks: string;
    isBenar: boolean;
};

export type SoalPreview = {
    id: string;
    urutan: number;
    tipe: TipeSoal;
    pertanyaan: string;
    gambarUrl: string | null;
    bobot: number;
    pembahasan: string | null;
    kunciEsai: string | null;
    rubrik: string | null;
    skorParsial: boolean;
    opsi: OpsiPreview[];
    pernyataan: PernyataanPreview[];
};

export type BankSoalPreview = {
    id: string;
    judul: string;
    deskripsi: string | null;
    mapelId: string;
    mapel: string;
    kelasId: string;
    kelas: string;
    kelasIds: string[];
    daftarKelas: string[];
    semuaKelas: boolean;
    tahunAjaranId: string;
    tahunAjaran: string;
    semester: Semester;
    semesterLabel: string;
    durasiMenit: number;
    status: StatusBankSoal;
    statusLabel: string;
    updatedAt: string;
    soal: SoalPreview[];
};

export const STATUS_BANK_SOAL_LABEL: Record<StatusBankSoal, string> = {
    DRAFT: "Draft",
    SIAP: "Siap",
    TERJADWAL: "Terjadwal",
    BERLANGSUNG: "Berlangsung",
    SELESAI: "Selesai",
};

export const SEMESTER_LABEL: Record<Semester, string> = {
    GANJIL: "Ganjil",
    GENAP: "Genap",
};

export function normalisasiKelasPayload(payload: BankSoalPayload): {
    kelasIds: string[];
    semuaKelas: boolean;
} {
    const semuaKelas = payload.semuaKelas === true;
    const dariPayload = Array.isArray(payload.kelasIds)
        ? payload.kelasIds.filter(
              (id): id is string => typeof id === "string" && id.length > 0
          )
        : [];
    const dariLegacy =
        typeof payload.kelasId === "string" && payload.kelasId.length > 0
            ? [payload.kelasId]
            : [];

    return {
        kelasIds: [...new Set([...dariPayload, ...dariLegacy])],
        semuaKelas,
    };
}

export const TIPE_SOAL_LABEL: Record<TipeSoal, string> = {
    PILIHAN_GANDA: "Pilihan Ganda",
    PILIHAN_GANDA_KOMPLEKS: "Pilihan Ganda Kompleks",
    BENAR_SALAH: "Benar / Salah",
    ESAI: "Esai",
};

const QUESTION_TYPE_ENUM: Record<QuestionType, TipeSoal> = {
    "pilihan-ganda": "PILIHAN_GANDA",
    "pilihan-ganda-kompleks": "PILIHAN_GANDA_KOMPLEKS",
    "benar-salah": "BENAR_SALAH",
    esai: "ESAI",
};

const ENUM_QUESTION_TYPE: Record<TipeSoal, QuestionType> = {
    PILIHAN_GANDA: "pilihan-ganda",
    PILIHAN_GANDA_KOMPLEKS: "pilihan-ganda-kompleks",
    BENAR_SALAH: "benar-salah",
    ESAI: "esai",
};

export function tipeSoalKeEnum(tipe: QuestionType): TipeSoal {
    return QUESTION_TYPE_ENUM[tipe];
}

export function enumKeTipeSoal(tipe: TipeSoal): QuestionType {
    return ENUM_QUESTION_TYPE[tipe];
}

export function draftKePayload(drafts: QuestionDraft[]): SoalPayload[] {
    return drafts.map((draft, index) => {
        const base = {
            urutan: index + 1,
            tipe: tipeSoalKeEnum(draft.tipe),
            pertanyaan: draft.soal.trim(),
            gambarUrl: draft.gambar,
            bobot: draft.bobot,
            pembahasan: null,
            kunciEsai: null,
            rubrik: null,
            skorParsial: false,
            opsi: [] as OpsiPayload[],
            pernyataan: [] as PernyataanPayload[],
        };

        if (draft.tipe === "pilihan-ganda") {
            return {
                ...base,
                opsi: draft.jawaban.map((teks, urutan) => ({
                    urutan: urutan + 1,
                    label: String.fromCharCode(65 + urutan),
                    teks: teks.trim(),
                    gambarUrl: null,
                    isBenar: urutan === draft.jawabanBenar,
                })),
            };
        }

        if (draft.tipe === "pilihan-ganda-kompleks") {
            const jawabanBenar = Array.isArray(draft.jawabanBenar)
                ? draft.jawabanBenar
                : [];

            return {
                ...base,
                opsi: draft.jawaban.map((teks, urutan) => ({
                    urutan: urutan + 1,
                    label: String.fromCharCode(65 + urutan),
                    teks: teks.trim(),
                    gambarUrl: null,
                    isBenar: jawabanBenar.includes(urutan),
                })),
                skorParsial: false,
            };
        }

        if (draft.tipe === "benar-salah") {
            const kunci = Array.isArray(draft.jawabanBenar)
                ? draft.jawabanBenar
                : [];

            return {
                ...base,
                pernyataan: draft.jawaban.map((teks, urutan) => ({
                    urutan: urutan + 1,
                    teks: teks.trim(),
                    isBenar: kunci[urutan] === 0,
                })),
            };
        }

        return {
            ...base,
            kunciEsai: draft.contohJawaban.trim() || null,
            rubrik: draft.rubrik,
        };
    });
}

export function soalPayloadKeCreate(
    daftarSoal: SoalPayload[]
): Prisma.SoalCreateWithoutBankSoalInput[] {
    return daftarSoal.map((soal) => ({
        urutan: soal.urutan,
        tipe: soal.tipe,
        pertanyaan: soal.pertanyaan.trim(),
        gambarUrl: soal.gambarUrl,
        bobot: soal.bobot,
        pembahasan: soal.pembahasan,
        kunciEsai: soal.kunciEsai,
        rubrik: soal.rubrik,
        skorParsial: soal.skorParsial,
        opsi: {
            create: soal.opsi.map((opsi) => ({
                urutan: opsi.urutan,
                label: opsi.label,
                teks: opsi.teks.trim(),
                gambarUrl: opsi.gambarUrl,
                isBenar: opsi.isBenar,
            })),
        },
        pernyataan: {
            create: soal.pernyataan.map((pernyataan) => ({
                urutan: pernyataan.urutan,
                teks: pernyataan.teks.trim(),
                isBenar: pernyataan.isBenar,
            })),
        },
    }));
}

export function bankSoalDetailKePreview(data: BankSoalDetail): BankSoalPreview {
    const daftarKelas = [
        ...new Map<string, { id: string; label: string }>(
            [
                ...(data.kelas
                    ? [
                          {
                              id: data.kelas.id,
                              label: data.kelas.kodeKelas,
                          },
                      ]
                    : []),
                ...data.targetKelas.map((item) => ({
                    id: item.kelasId,
                    label: item.kelas.kodeKelas,
                })),
            ].map((item) => [item.id, item])
        ).values(),
    ].sort((a, b) => a.label.localeCompare(b.label));

    return {
        id: data.id,
        judul: data.judul,
        deskripsi: data.deskripsi,
        mapelId: data.mapelId,
        mapel: data.mapel.nama,
        kelasId: daftarKelas[0]?.id ?? "",
        kelas: data.semuaKelas
            ? "Semua Kelas"
            : daftarKelas.map((item) => item.label).join(", "),
        kelasIds: daftarKelas.map((item) => item.id),
        daftarKelas: daftarKelas.map((item) => item.label),
        semuaKelas: data.semuaKelas,
        tahunAjaranId: data.tahunAjaranId,
        tahunAjaran: data.tahunAjaran.nama,
        semester: data.semester,
        semesterLabel: SEMESTER_LABEL[data.semester],
        durasiMenit: data.durasiMenit,
        status: data.status,
        statusLabel: STATUS_BANK_SOAL_LABEL[data.status],
        updatedAt: data.updatedAt.toISOString(),
        soal: [...data.soal]
            .sort((a, b) => a.urutan - b.urutan)
            .map((item) => ({
                id: item.id,
                urutan: item.urutan,
                tipe: item.tipe,
                pertanyaan: item.pertanyaan,
                gambarUrl: item.gambarUrl,
                bobot: Number(item.bobot),
                pembahasan: item.pembahasan,
                kunciEsai: item.kunciEsai,
                rubrik: item.rubrik,
                skorParsial: item.skorParsial,
                opsi: [...item.opsi]
                    .sort((a, b) => a.urutan - b.urutan)
                    .map((opsi) => ({
                        id: opsi.id,
                        urutan: opsi.urutan,
                        label: opsi.label,
                        teks: opsi.teks,
                        gambarUrl: opsi.gambarUrl,
                        isBenar: opsi.isBenar,
                    })),
                pernyataan: [...item.pernyataan]
                    .sort((a, b) => a.urutan - b.urutan)
                    .map((pernyataan) => ({
                            id: pernyataan.id,
                            urutan: pernyataan.urutan,
                            teks: pernyataan.teks,
                            isBenar: pernyataan.isBenar,
                        })),
            })),
    };
}

export function previewKeDraft(soal: SoalPreview): QuestionDraft {
    return {
        id: soal.id,
        tipe: enumKeTipeSoal(soal.tipe),
        soal: soal.pertanyaan,
        gambar: soal.gambarUrl,
        bobot: soal.bobot,
        jawaban:
            soal.tipe === "BENAR_SALAH"
                ? soal.pernyataan.map((item) => item.teks)
                : soal.opsi.map((item) => item.teks),
        jawabanBenar:
            soal.tipe === "BENAR_SALAH"
                ? soal.pernyataan.map((item) => (item.isBenar ? 0 : 1))
                : soal.tipe === "PILIHAN_GANDA"
                  ? (soal.opsi.findIndex((item) => item.isBenar) ?? -1) < 0
                      ? null
                      : soal.opsi.findIndex((item) => item.isBenar)
                  : soal.opsi
                        .map((item, index) => (item.isBenar ? index : -1))
                        .filter((index) => index >= 0),
        contohJawaban: soal.kunciEsai ?? "",
        rubrik: soal.rubrik,
    };
}

export function previewKePayload(bankSoal: BankSoalPreview): BankSoalPayload {
    return {
        judul: bankSoal.judul,
        deskripsi: bankSoal.deskripsi,
        mapelId: bankSoal.mapelId,
        kelasId: bankSoal.kelasId,
        kelasIds: bankSoal.kelasIds,
        semuaKelas: bankSoal.semuaKelas,
        tahunAjaranId: bankSoal.tahunAjaranId,
        semester: bankSoal.semester,
        durasiMenit: bankSoal.durasiMenit,
        status: bankSoal.status === "DRAFT" ? "DRAFT" : "SIAP",
        soal: bankSoal.soal.map((soal, index) => ({
            urutan: index + 1,
            tipe: soal.tipe,
            pertanyaan: soal.pertanyaan,
            gambarUrl: soal.gambarUrl,
            bobot: soal.bobot,
            pembahasan: soal.pembahasan,
            kunciEsai: soal.kunciEsai,
            rubrik: soal.rubrik,
            skorParsial: soal.skorParsial,
            opsi: soal.opsi.map((opsi) => ({
                urutan: opsi.urutan,
                label: opsi.label,
                teks: opsi.teks,
                gambarUrl: opsi.gambarUrl,
                isBenar: opsi.isBenar,
            })),
            pernyataan: soal.pernyataan.map((pernyataan) => ({
                urutan: pernyataan.urutan,
                teks: pernyataan.teks,
                isBenar: pernyataan.isBenar,
            })),
        })),
    };
}

export function validasiPayloadBankSoal(payload: BankSoalPayload): string | null {
    if (!payload.judul.trim()) return "Judul bank soal wajib diisi";
    if (!payload.mapelId) return "Mata pelajaran wajib dipilih";

    const { kelasIds, semuaKelas } = normalisasiKelasPayload(payload);

    if (!semuaKelas && kelasIds.length === 0) return "Kelas wajib dipilih";
    if (!payload.tahunAjaranId) return "Tahun ajaran wajib dipilih";

    if (payload.semester !== "GANJIL" && payload.semester !== "GENAP") {
        return "Semester tidak valid";
    }

    if (
        !Number.isInteger(payload.durasiMenit) ||
        payload.durasiMenit < 1 ||
        payload.durasiMenit > 600
    ) {
        return "Durasi ujian harus berupa bilangan bulat 1 sampai 600 menit";
    }

    if (payload.status !== "DRAFT" && payload.status !== "SIAP") {
        return "Status hanya boleh Draft atau Siap";
    }

    if (payload.status === "SIAP" && payload.soal.length === 0) {
        return "Status Siap minimal membutuhkan 1 soal";
    }

    for (const [index, soal] of payload.soal.entries()) {
        const nomor = index + 1;

        if (!soal.pertanyaan.trim()) {
            return `Pertanyaan soal ${nomor} wajib diisi`;
        }

        if (
            !Number.isFinite(soal.bobot) ||
            soal.bobot <= 0 ||
            soal.bobot > 9999.99 ||
            Math.round(soal.bobot * 100) / 100 !== soal.bobot
        ) {
            return `Bobot soal ${nomor} harus antara 0,01 sampai 9999,99 dengan maksimal 2 angka desimal`;
        }

        if (soal.tipe === "PILIHAN_GANDA" || soal.tipe === "PILIHAN_GANDA_KOMPLEKS") {
            if (soal.opsi.length < 2) {
                return `Soal ${nomor} minimal harus memiliki 2 pilihan jawaban`;
            }

            if (soal.opsi.some((opsi) => !opsi.teks.trim())) {
                return `Pilihan jawaban soal ${nomor} wajib diisi`;
            }

            const jumlahBenar = soal.opsi.filter((opsi) => opsi.isBenar).length;

            if (soal.tipe === "PILIHAN_GANDA" && jumlahBenar !== 1) {
                return `Soal ${nomor} harus memiliki tepat satu jawaban benar`;
            }

            if (soal.tipe === "PILIHAN_GANDA_KOMPLEKS" && jumlahBenar < 1) {
                return `Soal ${nomor} harus memiliki minimal satu jawaban benar`;
            }
        }

        if (soal.tipe === "BENAR_SALAH") {
            if (soal.pernyataan.length === 0) {
                return `Soal ${nomor} minimal harus memiliki satu pernyataan`;
            }

            if (soal.pernyataan.some((item) => !item.teks.trim())) {
                return `Pernyataan soal ${nomor} wajib diisi`;
            }
        }

        if (soal.tipe === "ESAI") {
            if (!soal.kunciEsai?.trim()) {
                return `Kunci esai soal ${nomor} wajib diisi`;
            }

            const kesalahanRubrik = validasiRubrikTeks(soal.rubrik);
            if (kesalahanRubrik) {
                return `Rubrik soal ${nomor}: ${kesalahanRubrik}`;
            }
        }
    }

    return null;
}
