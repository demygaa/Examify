import { prisma } from "@/src/lib/prisma";
import type { SiswaProfile } from "@/src/lib/session";
import type { StatusUjianLabel } from "@/src/lib/ujian-types";

export type UjianSiswaKartu = {
    id: string;
    status: StatusUjianLabel;
    mapel: string;
    judul: string;
    kelas: string;
    timer: string;
    schedule: string;
    jumlahSoal: number;
};

function formatJam(value: Date) {
    return value.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

export async function getUjianBerlangsungSiswa(
    profile: SiswaProfile | null,
    options?: { batas?: number; urutan?: "selesai" | "mulai" }
): Promise<UjianSiswaKartu[]> {
    if (!profile) {
        return [];
    }

    const data = await prisma.bankSoal.findMany({
        where: {
            deletedAt: null,
            status: "BERLANGSUNG",
            selesaiAt: { gt: new Date() },
            OR: [
                { semuaKelas: true },
                {
                    targetKelas: {
                        some: { kelasId: { in: profile.kelasIds } },
                    },
                },
            ],
        },
        include: {
            mapel: true,
            targetKelas: { include: { kelas: true } },
            _count: { select: { soal: true } },
        },
        orderBy: { selesaiAt: "asc" },
    });

    const sekarang = Date.now();
    const jarakMulai = (item: (typeof data)[number]) =>
        item.mulaiAt
            ? Math.abs(item.mulaiAt.getTime() - sekarang)
            : Number.MAX_SAFE_INTEGER;

    const dataDiurutkan =
        options?.urutan === "mulai"
            ? [...data].sort(
                  (a, b) =>
                      jarakMulai(a) - jarakMulai(b) ||
                      (a.selesaiAt?.getTime() ?? 0) - (b.selesaiAt?.getTime() ?? 0)
              )
            : data;

    const dipilih = options?.batas
        ? dataDiurutkan.slice(0, options.batas)
        : dataDiurutkan;

    const pesertaSelesai = await prisma.pesertaUjian.findMany({
        where: {
            siswaId: profile.siswaId,
            status: "SELESAI",
            bankSoalId: { in: dipilih.map((item) => item.id) },
        },
        select: { bankSoalId: true },
    });

    const selesaiIds = new Set(pesertaSelesai.map((item) => item.bankSoalId));

    return dipilih.map((item) => ({
        id: item.id,
        status: (selesaiIds.has(item.id)
            ? "SELESAI"
            : "BERLANGSUNG") as StatusUjianLabel,
        mapel: item.mapel.nama,
        judul: item.judul,
        kelas: item.semuaKelas
            ? "Semua Kelas"
            : item.targetKelas.map((target) => target.kelas.kodeKelas).join(", "),
        timer: `${item.durasiMenit} Menit`,
        schedule:
            item.mulaiAt && item.selesaiAt
                ? `${formatJam(item.mulaiAt)} - ${formatJam(item.selesaiAt)}`
                : "-",
        jumlahSoal: item._count.soal,
    }));
}
