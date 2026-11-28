import type { StatusBankSoal } from "@/src/generated/prisma/client";
import { formatInTimezone } from "@/src/lib/format";
import { prisma } from "@/src/lib/prisma";
import type { SiswaProfile } from "@/src/lib/session";
import { filterUjianUntukSiswa } from "@/src/lib/siswa-ujian";
import type {
    AktivitasSiswaItem,
    DashboardStatistikSiswa,
} from "@/src/lib/ujian-types";

export async function getDashboardStatistikSiswa(
    profile: SiswaProfile | null
): Promise<DashboardStatistikSiswa> {
    if (!profile) {
        return { tersedia: 0, dikerjakan: 0, belumDikerjakan: 0 };
    }

    const sekarang = new Date();
    const whereUjianAktif = {
        deletedAt: null,
        selesaiAt: { gt: sekarang },
        status: { in: ["SIAP", "BERLANGSUNG"] as StatusBankSoal[] },
        ...filterUjianUntukSiswa(profile),
    };

    const [tersedia, dikerjakan, belumDikerjakan] = await Promise.all([
        prisma.bankSoal.count({ where: whereUjianAktif }),
        prisma.pesertaUjian.count({
            where: { siswaId: profile.siswaId, status: "SELESAI" },
        }),
        prisma.bankSoal.count({
            where: {
                ...whereUjianAktif,
                peserta: {
                    none: { siswaId: profile.siswaId, status: "SELESAI" },
                },
            },
        }),
    ]);

    return { tersedia, dikerjakan, belumDikerjakan };
}

export async function getAktivitasSiswa(
    profile: SiswaProfile | null,
    batas = 5
): Promise<AktivitasSiswaItem[]> {
    if (!profile) return [];

    const aktivitas = await prisma.aktivitasSiswa.findMany({
        where: { userId: profile.userId },
        orderBy: { tanggal: "desc" },
        take: batas,
    });

    return aktivitas.map((item) => ({
        id: item.id,
        aktivitas: item.aktivitas,
        tanggal: formatInTimezone(item.tanggal, "WIB"),
    }));
}
