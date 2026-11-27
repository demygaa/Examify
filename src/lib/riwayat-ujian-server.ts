import { Prisma } from "@/src/generated/prisma/client";
import type { StatusKoreksi } from "@/src/generated/prisma/enums";
import { formatJam, formatTanggal } from "@/src/lib/monitoring";
import { prisma } from "@/src/lib/prisma";
import { distribusiNilai, statistikNilai, statusLulus } from "@/src/lib/riwayat-ujian";
import { nilaiBerbobot } from "@/src/lib/grading/nilai-ujian";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";
import type { GuruProfile } from "@/src/lib/session";
import type {
    DetailJawabanEsai,
    DetailJawabanPeserta,
    DetailRiwayatUjian,
    HasilPesertaRingkas,
    RiwayatFilterOptions,
    RiwayatUjianKartu,
    RiwayatUjianList,
    StatistikNilai,
} from "@/src/lib/ujian-types";

export type RiwayatQuery = {
    q?: string;
    tahun?: string;
    mapelId?: string;
    kelasId?: string;
    dari?: string;
    sampai?: string;
    page?: number;
    pageSize?: number;
};

type RekapPeserta = {
    bankSoalId: string;
    hasil: HasilPesertaRingkas;
    skorMentah: number;
    skorMaksimum: number;
    durasiMenit: number;
    menungguKoreksi: boolean;
};

const riwayatInclude = {
    mapel: { select: { nama: true } },
    tahunAjaran: { select: { nama: true } },
    kelas: { select: { kodeKelas: true } },
    targetKelas: { select: { kelas: { select: { kodeKelas: true } } } },
    pembuat: { select: { nama: true } },
    _count: { select: { soal: true } },
} as const satisfies Prisma.BankSoalInclude;

type RiwayatUjianRecord = Prisma.BankSoalGetPayload<{
    include: typeof riwayatInclude;
}>;

function angkaValid(nilai: string | number | undefined, bawah: number, atas: number) {
    const angka = Number(nilai);
    if (!Number.isFinite(angka)) return bawah;
    return Math.min(atas, Math.max(bawah, Math.floor(angka)));
}

function tanggalValid(nilai?: string, akhirHari = false) {
    if (!nilai) return undefined;
    const tanggal = new Date(nilai);
    if (Number.isNaN(tanggal.getTime())) return undefined;
    if (akhirHari) tanggal.setHours(23, 59, 59, 999);
    return tanggal;
}

function daftarKelas(ujian: RiwayatUjianRecord) {
    if (ujian.semuaKelas) return ["Semua Kelas"];
    const kelas = ujian.targetKelas.map((item) => item.kelas.kodeKelas);
    return kelas.length > 0 ? kelas : [ujian.kelas?.kodeKelas ?? "-"];
}

function statusKoreksiGabungan(daftar: StatusKoreksi[]): StatusKoreksi {
    if (daftar.length === 0 || daftar.includes("BELUM")) return "BELUM";
    if (daftar.includes("DIVERIFIKASI_GURU")) return "DIVERIFIKASI_GURU";
    if (daftar.includes("DIKOREKSI_AI")) return "DIKOREKSI_AI";
    return "OTOMATIS";
}

function durasiPeserta(mulaiAt: Date, selesaiAt: Date | null) {
    if (!selesaiAt) return 0;
    const selisih = Math.max(0, Math.floor((selesaiAt.getTime() - mulaiAt.getTime()) / 60000));
    return Math.min(selisih, 24 * 60);
}

async function ambilJawabanEsai(ujianId: string): Promise<DetailJawabanEsai[]> {
    const jawaban = await prisma.jawabanSiswa.findMany({
        where: {
            pesertaUjian: { bankSoalId: ujianId },
            soal: { tipe: "ESAI" },
        },
        select: {
            id: true,
            teksJawaban: true,
            skor: true,
            skorAi: true,
            umpanBalikAi: true,
            statusKoreksi: true,
            soal: {
                select: {
                    id: true,
                    urutan: true,
                    pertanyaan: true,
                    bobot: true,
                    kunciEsai: true,
                    rubrik: true,
                },
            },
            pesertaUjian: {
                select: {
                    siswaId: true,
                    siswa: { select: { nama: true, nis: true } },
                },
            },
        },
        orderBy: { createdAt: "asc" },
    });

    return jawaban
        .map((item) => ({
            jawabanSiswaId: item.id,
            siswaId: item.pesertaUjian.siswaId,
            nama: item.pesertaUjian.siswa.nama,
            nis: item.pesertaUjian.siswa.nis,
            soalId: item.soal.id,
            nomorSoal: item.soal.urutan,
            pertanyaan: item.soal.pertanyaan,
            bobot: Number(item.soal.bobot),
            kunciEsai: item.soal.kunciEsai,
            rubrik: item.soal.rubrik,
            teksJawaban: item.teksJawaban,
            skor: item.skor === null ? null : Number(item.skor),
            skorAi: item.skorAi === null ? null : Number(item.skorAi),
            umpanBalikAi: item.umpanBalikAi,
            statusKoreksi: item.statusKoreksi,
        }))
        .sort(
            (a, b) =>
                a.nomorSoal - b.nomorSoal || a.nama.localeCompare(b.nama, "id-ID")
        );
}

export async function getDetailJawabanPesertaGuru(
    profile: GuruProfile,
    ujianId: string,
    pesertaUjianId: string
): Promise<DetailJawabanPeserta[] | null> {
    const peserta = await prisma.pesertaUjian.findFirst({
        where: {
            id: pesertaUjianId,
            bankSoalId: ujianId,
            bankSoal: {
                pembuatId: profile.karyawanId,
                deletedAt: null,
                status: "SELESAI",
            },
        },
        select: { id: true },
    });

    if (!peserta) return null;

    const jawaban = await prisma.jawabanSiswa.findMany({
        where: { pesertaUjianId: peserta.id },
        select: {
            id: true,
            teksJawaban: true,
            ragu: true,
            skor: true,
            skorAi: true,
            umpanBalikAi: true,
            statusKoreksi: true,
            opsi: { select: { opsiId: true } },
            pernyataan: {
                select: { pernyataanId: true, jawaban: true },
            },
            soal: {
                select: {
                    urutan: true,
                    tipe: true,
                    pertanyaan: true,
                    bobot: true,
                    kunciEsai: true,
                    opsi: {
                        select: {
                            id: true,
                            label: true,
                            teks: true,
                            isBenar: true,
                        },
                        orderBy: { urutan: "asc" },
                    },
                    pernyataan: {
                        select: { id: true, teks: true, isBenar: true },
                        orderBy: { urutan: "asc" },
                    },
                },
            },
        },
    });

    return jawaban
        .map((item) => {
            const opsiDipilih = new Set(item.opsi.map((opsi) => opsi.opsiId));
            const jawabanPernyataan = new Map(
                item.pernyataan.map((pernyataan) => [
                    pernyataan.pernyataanId,
                    pernyataan.jawaban,
                ])
            );

            return {
                jawabanSiswaId: item.id,
                nomorSoal: item.soal.urutan,
                tipe: item.soal.tipe,
                pertanyaan: item.soal.pertanyaan,
                bobot: Number(item.soal.bobot),
                skor: item.skor === null ? null : Number(item.skor),
                skorAi: item.skorAi === null ? null : Number(item.skorAi),
                umpanBalikAi: item.umpanBalikAi,
                statusKoreksi: item.statusKoreksi,
                ragu: item.ragu,
                teksJawaban: item.teksJawaban,
                kunciEsai: item.soal.kunciEsai,
                opsi: item.soal.opsi.map((opsi) => ({
                    label: opsi.label,
                    teks: opsi.teks,
                    isBenar: opsi.isBenar,
                    dipilih: opsiDipilih.has(opsi.id),
                })),
                pernyataan: item.soal.pernyataan.map((pernyataan) => ({
                    teks: pernyataan.teks,
                    jawaban: jawabanPernyataan.get(pernyataan.id) ?? false,
                    dijawab: jawabanPernyataan.has(pernyataan.id),
                    kunci: pernyataan.isBenar,
                })),
            };
        })
        .sort((a, b) => a.nomorSoal - b.nomorSoal);
}

async function ambilRekap(bankSoalIds: string[]): Promise<RekapPeserta[]> {
    if (bankSoalIds.length === 0) return [];

    const [peserta, daftarSoal] = await Promise.all([
        prisma.pesertaUjian.findMany({
            where: { bankSoalId: { in: bankSoalIds }, status: "SELESAI" },
            select: {
                id: true,
                bankSoalId: true,
                siswaId: true,
                status: true,
                alasanSelesai: true,
                mulaiAt: true,
                selesaiAt: true,
                siswa: { select: { nama: true, nis: true } },
                jawabanSiswa: {
                    select: { soalId: true, skor: true, statusKoreksi: true },
                },
            },
        }),
        prisma.soal.findMany({
            where: { bankSoalId: { in: bankSoalIds } },
            select: { id: true, bankSoalId: true, bobot: true },
        }),
    ]);

    const bobotPerSoal = new Map(daftarSoal.map((soal) => [soal.id, soal.bobot]));

    return peserta.map((item) => {
        const { skorMentah, skorMaksimum, nilai } = nilaiBerbobot(
            item.jawabanSiswa.map((jawaban) => ({
                skor: jawaban.skor,
                bobot: bobotPerSoal.get(jawaban.soalId) ?? 0,
            }))
        );
        const statusKoreksi = statusKoreksiGabungan(
            item.jawabanSiswa.map((jawaban) => jawaban.statusKoreksi)
        );
        const durasiMenit = durasiPeserta(item.mulaiAt, item.selesaiAt);

        return {
            bankSoalId: item.bankSoalId,
            hasil: {
                pesertaUjianId: item.id,
                siswaId: item.siswaId,
                nama: item.siswa.nama,
                nis: item.siswa.nis,
                skorMentah,
                skorMaksimum,
                nilai,
                lulus: statusLulus(nilai),
                status: item.status,
                alasanSelesai: item.alasanSelesai,
                mulaiAt: item.mulaiAt.toISOString(),
                selesaiAt: item.selesaiAt?.toISOString() ?? null,
                statusKoreksi,
                durasiMenit,
            },
            skorMentah,
            skorMaksimum,
            durasiMenit,
            menungguKoreksi: statusKoreksi === "BELUM",
        };
    });
}

function ringkasStatistik(rekap: RekapPeserta[]): StatistikNilai {
    return statistikNilai(
        rekap.map((item) => item.hasil.nilai),
        rekap.map((item) => item.durasiMenit),
        rekap.filter((item) => item.menungguKoreksi).length
    );
}

function buatWhere(profile: GuruProfile, filter: RiwayatQuery) {
    const where: Prisma.BankSoalWhereInput = {
        pembuatId: profile.karyawanId,
        deletedAt: null,
        status: "SELESAI",
    };
    const conditions: Prisma.BankSoalWhereInput[] = [];
    const q = filter.q?.trim();
    const dari = tanggalValid(filter.dari);
    const sampai = tanggalValid(filter.sampai, true);

    if (q) {
        conditions.push({
            OR: [
                { judul: { contains: q } },
                { mapel: { nama: { contains: q } } },
                { kelas: { kodeKelas: { contains: q } } },
                {
                    targetKelas: {
                        some: { kelas: { kodeKelas: { contains: q } } },
                    },
                },
            ],
        });
    }

    if (filter.mapelId) conditions.push({ mapelId: filter.mapelId });

    if (filter.kelasId) {
        conditions.push({
            OR: [
                { semuaKelas: true },
                { kelasId: filter.kelasId },
                { targetKelas: { some: { kelasId: filter.kelasId } } },
            ],
        });
    }

    if (filter.tahun) {
        conditions.push({ tahunAjaran: { nama: filter.tahun } });
    }

    if (dari || sampai) {
        conditions.push({
            OR: [
                {
                    mulaiAt: {
                        ...(dari ? { gte: dari } : {}),
                        ...(sampai ? { lte: sampai } : {}),
                    },
                },
                {
                    selesaiAt: {
                        ...(dari ? { gte: dari } : {}),
                        ...(sampai ? { lte: sampai } : {}),
                    },
                },
            ],
        });
    }

    if (conditions.length > 0) where.AND = conditions;
    return where;
}

function keKartu(
    ujian: RiwayatUjianRecord,
    rekap: RekapPeserta[]
): RiwayatUjianKartu {
    const milik = rekap.filter((item) => item.bankSoalId === ujian.id);
    const statistik = ringkasStatistik(milik);
    const tanggal = ujian.mulaiAt ?? ujian.selesaiAt;

    return {
        id: ujian.id,
        judul: ujian.judul,
        mapel: ujian.mapel.nama,
        kelas: daftarKelas(ujian),
        tahun: ujian.tahunAjaran.nama,
        semester: ujian.semester,
        jumlahSoal: ujian._count.soal,
        jumlahPeserta: statistik.jumlahPeserta,
        tanggal: tanggal
            ? `${formatTanggal(tanggal)} ${formatJam(tanggal)}`
            : "-",
        durasiMenit: ujian.durasiMenit,
        rataRata: statistik.rataRata,
        tertinggi: statistik.tertinggi,
        terendah: statistik.terendah,
        persentaseLulus: statistik.persentaseLulus,
        menungguKoreksi: statistik.menungguKoreksi,
    };
}

export async function getRiwayatUjianGuru(
    profile: GuruProfile,
    query: RiwayatQuery = {}
): Promise<RiwayatUjianList> {
    await jalankanTransisiUjianOtomatis(profile.karyawanId);

    const page = angkaValid(query.page, 1, 10000);
    const pageSize = angkaValid(query.pageSize, 12, 60);
    const where = buatWhere(profile, query);

    const [semuaUjian, ujianHalaman, total] = await Promise.all([
        prisma.bankSoal.findMany({
            where,
            select: { id: true },
            orderBy: [{ mulaiAt: "desc" }, { createdAt: "desc" }],
        }),
        prisma.bankSoal.findMany({
            where,
            include: riwayatInclude,
            orderBy: [{ mulaiAt: "desc" }, { createdAt: "desc" }],
            skip: (page - 1) * pageSize,
            take: pageSize,
        }),
        prisma.bankSoal.count({ where }),
    ]);

    const rekap = await ambilRekap(semuaUjian.map((item) => item.id));
    const statistik = ringkasStatistik(rekap);

    return {
        data: ujianHalaman.map((ujian) => keKartu(ujian, rekap)),
        statistik,
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
}

export async function getDetailRiwayatUjianGuru(
    profile: GuruProfile,
    ujianId: string
): Promise<DetailRiwayatUjian | null> {
    await jalankanTransisiUjianOtomatis(profile.karyawanId);

    const ujian = await prisma.bankSoal.findFirst({
        where: {
            id: ujianId,
            pembuatId: profile.karyawanId,
            deletedAt: null,
            status: "SELESAI",
        },
        include: riwayatInclude,
    });

    if (!ujian) return null;

    const [rekap, jawabanEsai] = await Promise.all([
        ambilRekap([ujian.id]),
        ambilJawabanEsai(ujian.id),
    ]);
    const nilai = rekap.map((item) => item.hasil.nilai);
    const statistik = statistikNilai(
        nilai,
        rekap.map((item) => item.durasiMenit),
        rekap.filter((item) => item.menungguKoreksi).length
    );

    return {
        ujian: {
            id: ujian.id,
            judul: ujian.judul,
            mapel: ujian.mapel.nama,
            kelas: daftarKelas(ujian),
            tahun: ujian.tahunAjaran.nama,
            semester: ujian.semester,
            pembuat: ujian.pembuat.nama,
            jumlahSoal: ujian._count.soal,
            durasiMenit: ujian.durasiMenit,
            mulaiAt: ujian.mulaiAt?.toISOString() ?? null,
            selesaiAt: ujian.selesaiAt?.toISOString() ?? null,
        },
        statistik,
        distribusi: distribusiNilai(nilai),
        peserta: rekap
            .map((item) => item.hasil)
            .sort((a, b) => a.nama.localeCompare(b.nama)),
        jawabanEsai,
    };
}

export async function getRiwayatFilterOptions(
    profile: GuruProfile
): Promise<RiwayatFilterOptions> {
    const ujian = await prisma.bankSoal.findMany({
        where: {
            pembuatId: profile.karyawanId,
            deletedAt: null,
            status: "SELESAI",
        },
        select: {
            mapel: { select: { id: true, nama: true } },
            tahunAjaran: { select: { id: true, nama: true } },
            kelas: { select: { id: true, kodeKelas: true } },
            targetKelas: {
                select: { kelas: { select: { id: true, kodeKelas: true } } },
            },
        },
    });

    const tahun = new Map<string, { id: string; nama: string }>();
    const mapel = new Map<string, { id: string; nama: string }>();
    const kelas = new Map<string, { id: string; kodeKelas: string }>();

    for (const item of ujian) {
        tahun.set(item.tahunAjaran.nama, item.tahunAjaran);
        mapel.set(item.mapel.nama, item.mapel);
        if (item.kelas) kelas.set(item.kelas.id, item.kelas);
        for (const target of item.targetKelas) {
            kelas.set(target.kelas.id, target.kelas);
        }
    }

    return {
        tahun: [...tahun.values()].sort((a, b) => b.nama.localeCompare(a.nama)),
        mapel: [...mapel.values()].sort((a, b) => a.nama.localeCompare(b.nama)),
        kelas: [...kelas.values()].sort((a, b) => a.kodeKelas.localeCompare(b.kodeKelas)),
    };
}
