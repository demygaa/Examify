import { Prisma } from "@/src/generated/prisma/client";
import type { StatusBankSoal, StatusPeserta } from "@/src/generated/prisma/client";
import { formatWaktuRelatif } from "@/src/lib/format";
import { formatTanggal } from "@/src/lib/monitoring";
import { prisma } from "@/src/lib/prisma";
import type { SiswaProfile } from "@/src/lib/session";
import { filterUjianUntukSiswa } from "@/src/lib/siswa-ujian";
import type { UjianBelumSiswaItem } from "@/src/lib/ujian-types";

const STATUS_AKTIF = ["SIAP", "BERLANGSUNG"] as StatusBankSoal[];
const BATAS_DEADLINE_JAM = 24;

export type UjianBelumSiswaData = {
    items: UjianBelumSiswaItem[];
    total: number;
    mendekatiDeadline: number;
};

export async function getUjianBelumDikerjakanSiswa(
    profile: SiswaProfile | null
): Promise<UjianBelumSiswaData> {
    if (!profile) {
        return { items: [], total: 0, mendekatiDeadline: 0 };
    }

    const sekarang = new Date();
    const batasDeadline = new Date(
        sekarang.getTime() + BATAS_DEADLINE_JAM * 60 * 60 * 1000
    );
    const where: Prisma.BankSoalWhereInput = {
        deletedAt: null,
        selesaiAt: { gt: sekarang },
        status: { in: STATUS_AKTIF },
        peserta: {
            none: {
                siswaId: profile.siswaId,
                status: "SELESAI" as StatusPeserta,
            },
        },
        ...filterUjianUntukSiswa(profile),
    };

    const [ujian, mendekatiDeadline] = await Promise.all([
        prisma.bankSoal.findMany({
            where,
            include: {
                mapel: { select: { nama: true } },
                _count: { select: { soal: true } },
            },
            orderBy: { selesaiAt: "asc" },
        }),
        prisma.bankSoal.count({
            where: {
                ...where,
                selesaiAt: { gt: sekarang, lte: batasDeadline },
            },
        }),
    ]);

    return {
        items: ujian.map((item) => ({
            id: item.id,
            judul: item.judul,
            mapel: item.mapel.nama,
            durasiMenit: item.durasiMenit,
            jumlahSoal: item._count.soal,
            sisaWaktu: item.selesaiAt
                ? formatWaktuRelatif(item.selesaiAt, sekarang)
                : "-",
            tanggalBatas: formatTanggal(item.selesaiAt),
            href:
                item.status === "BERLANGSUNG"
                    ? `/siswa/ujian/${item.id}`
                    : "/siswa/ujian",
        })),
        total: ujian.length,
        mendekatiDeadline,
    };
}
