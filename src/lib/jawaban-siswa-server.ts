import { prisma } from "@/src/lib/prisma";
import type { SiswaProfile } from "@/src/lib/session";

type OpsiPeserta = {
    termasukSelesai?: boolean;
    abaikanJadwal?: boolean;
};

export async function ambilPesertaUntukJawaban(
    profile: SiswaProfile,
    ujianId: string,
    opsi: OpsiPeserta = {}
) {
    const sekarang = new Date();

    return prisma.pesertaUjian.findFirst({
        where: {
            bankSoalId: ujianId,
            siswaId: profile.siswaId,
            status: opsi.termasukSelesai
                ? { in: ["MENGERJAKAN", "SELESAI"] }
                : "MENGERJAKAN",
            bankSoal: {
                deletedAt: null,
                ...(opsi.abaikanJadwal
                    ? {}
                    : { status: "BERLANGSUNG", selesaiAt: { gt: sekarang } }),
            },
        },
        include: {
            bankSoal: {
                select: {
                    id: true,
                    judul: true,
                    durasiMenit: true,
                    selesaiAt: true,
                },
            },
        },
    });
}

export function masihBerlaku(
    peserta: {
        mulaiAt: Date;
        bankSoal: { durasiMenit: number; selesaiAt: Date | null };
    },
    sekarang = new Date()
) {
    const dariMulai =
        peserta.mulaiAt.getTime() + peserta.bankSoal.durasiMenit * 60 * 1000;
    const dariJadwal = peserta.bankSoal.selesaiAt?.getTime() ?? Number.POSITIVE_INFINITY;

    return Math.min(dariMulai, dariJadwal) > sekarang.getTime();
}
