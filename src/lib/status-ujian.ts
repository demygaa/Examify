import { randomInt } from "node:crypto";
import { Prisma } from "@/src/generated/prisma/client";
import { prisma } from "@/src/lib/prisma";
import { denganRetryP2034 } from "@/src/lib/prisma-retry";
import type { UjianKartuData } from "@/src/lib/ujian-types";

export const ujianKartuInclude = {
    mapel: true,
    kelas: true,
    targetKelas: { include: { kelas: true } },
    _count: { select: { soal: true } },
    peserta: {
        where: { status: "MENGERJAKAN" },
        select: { id: true },
    },
} as const satisfies Prisma.BankSoalInclude;

type UjianKartuRecord = Prisma.BankSoalGetPayload<{
    include: typeof ujianKartuInclude;
}>;

export function bankSoalKeUjianKartu(data: UjianKartuRecord): UjianKartuData {
    const daftarKelas = data.semuaKelas
        ? ["Semua Kelas"]
        : data.targetKelas.map((item) => item.kelas.kodeKelas);

    return {
        id: data.id,
        status: data.status as UjianKartuData["status"],
        judul: data.judul,
        mapel: data.mapel.nama,
        kelas: daftarKelas.join(", ") || data.kelas?.kodeKelas || "-",
        jumlahSoal: data._count.soal,
        durasiMenit: data.durasiMenit,
        mulaiAt: data.mulaiAt?.toISOString() ?? null,
        selesaiAt: data.selesaiAt?.toISOString() ?? null,
        token: data.token,
        pesertaAktif: data.peserta.length,
    };
}

export async function jalankanTransisiUjianOtomatis(pembuatId?: string) {
    const sekarang = new Date();
    const scope: Prisma.BankSoalWhereInput = pembuatId ? { pembuatId } : {};

    const kadaluarsa = await prisma.bankSoal.findMany({
        where: {
            deletedAt: null,
            status: { in: ["SIAP", "BERLANGSUNG"] },
            selesaiAt: { lte: sekarang },
            ...scope,
        },
        select: { id: true, judul: true, pembuatId: true },
    });

    const siapDimulai = await prisma.bankSoal.findMany({
        where: {
            deletedAt: null,
            status: "SIAP",
            mulaiAt: { lte: sekarang },
            selesaiAt: { gt: sekarang },
            ...scope,
        },
        select: { id: true, judul: true, pembuatId: true },
    });

    if (kadaluarsa.length === 0 && siapDimulai.length === 0) return;

    const tokenDipakai = new Set<string>();
    const tokenUjian = new Map<string, string>();

    for (const item of siapDimulai) {
        tokenUjian.set(item.id, await buatTokenUjianUnik(tokenDipakai));
    }

    const kadaluarsaIds = kadaluarsa.map((item) => item.id);

    await denganRetryP2034(() =>
        prisma.$transaction(async (tx) => {
            if (kadaluarsaIds.length > 0) {
                const pesertaTerdampak = await tx.pesertaUjian.findMany({
                    where: {
                        bankSoalId: { in: kadaluarsaIds },
                        status: "MENGERJAKAN",
                    },
                    select: {
                        siswa: { select: { userId: true } },
                        bankSoal: { select: { judul: true } },
                    },
                });

                await tx.bankSoal.updateMany({
                    where: { id: { in: kadaluarsaIds } },
                    data: { status: "SELESAI", token: null },
                });

                await tx.pesertaUjian.updateMany({
                    where: {
                        bankSoalId: { in: kadaluarsaIds },
                        status: "MENGERJAKAN",
                    },
                    data: {
                        status: "SELESAI",
                        selesaiAt: sekarang,
                        alasanSelesai: "WAKTU_HABIS",
                    },
                });

                await tx.aktivitasSiswa.createMany({
                    data: pesertaTerdampak.flatMap((item) =>
                        item.siswa.userId
                            ? [
                                  {
                                      userId: item.siswa.userId,
                                      aktivitas: `Ujian ditutup otomatis: ${item.bankSoal.judul}`,
                                      tanggal: sekarang,
                                  },
                              ]
                            : []
                    ),
                });
            }

            for (const item of siapDimulai) {
                await tx.bankSoal.update({
                    where: { id: item.id },
                    data: {
                        status: "BERLANGSUNG",
                        token: tokenUjian.get(item.id)!,
                    },
                });
            }

            await tx.aktivitasLog.createMany({
                data: [
                    ...kadaluarsa.map((item) => ({
                        userId: item.pembuatId,
                        aktivitas: `Ujian ditutup otomatis: ${item.judul}`,
                    })),
                    ...siapDimulai.map((item) => ({
                        userId: item.pembuatId,
                        aktivitas: `Ujian dimulai otomatis: ${item.judul}`,
                    })),
                ],
            });
        })
    );
}

const KARAKTER_TOKEN = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function buatTokenUjian(panjang = 6) {
    let token = "";

    for (let index = 0; index < panjang; index += 1) {
        token += KARAKTER_TOKEN[randomInt(KARAKTER_TOKEN.length)];
    }

    return token;
}

async function buatTokenUjianUnik(tokenDipakai: Set<string>) {
    for (let percobaan = 0; percobaan < 10; percobaan += 1) {
        const token = buatTokenUjian();

        if (tokenDipakai.has(token)) continue;

        const ada = await prisma.bankSoal.findUnique({
            where: { token },
            select: { id: true },
        });

        if (!ada) {
            tokenDipakai.add(token);
            return token;
        }
    }

    throw new Error("Gagal membuat token ujian unik");
}
