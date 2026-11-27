import { Prisma } from "@/src/generated/prisma/client";
import type { StatusBankSoal } from "@/src/generated/prisma/client";
import { prisma } from "@/src/lib/prisma";
import type { SiswaProfile } from "@/src/lib/session";
import {
    STATUS_UJIAN_TAMPIL,
    type StatusUjianLabel,
} from "@/src/lib/ujian-types";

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

export type StatusFilterUjianSiswa = "all" | "ongoing" | "upcoming";

type OpsiUjianSiswa = {
    batas?: number;
    status?: StatusFilterUjianSiswa;
    urutan?: "selesai" | "mulai";
};

export function filterUjianUntukSiswa(
    profile: SiswaProfile
): Prisma.BankSoalWhereInput {
    return {
        OR: [
            { semuaKelas: true },
            {
                targetKelas: {
                    some: { kelasId: { in: profile.kelasIds } },
                },
            },
        ],
    };
}

function formatJam(value: Date) {
    return value.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

export async function getUjianSiswa(
    profile: SiswaProfile | null,
    options?: OpsiUjianSiswa
): Promise<UjianSiswaKartu[]> {
    if (!profile) return [];

    const sekarang = new Date();
    const statusFilter = options?.status ?? "all";
    const where: Prisma.BankSoalWhereInput = {
        deletedAt: null,
        selesaiAt: { gt: sekarang },
        ...filterUjianUntukSiswa(profile),
        ...(statusFilter === "ongoing"
            ? { status: "BERLANGSUNG" }
            : statusFilter === "upcoming"
              ? { status: "SIAP", mulaiAt: { gt: sekarang } }
              : {
                    status: {
                        in: STATUS_UJIAN_TAMPIL as StatusBankSoal[],
                    },
                }),
    };

    const data = await prisma.bankSoal.findMany({
        where,
        include: {
            mapel: true,
            targetKelas: { include: { kelas: true } },
            _count: { select: { soal: true } },
        },
        orderBy:
            statusFilter === "upcoming"
                ? { mulaiAt: "asc" }
                : { selesaiAt: "asc" },
    });

    const jarakMulai = (item: (typeof data)[number]) =>
        item.mulaiAt
            ? Math.abs(item.mulaiAt.getTime() - sekarang.getTime())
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
            : item.status) as StatusUjianLabel,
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

export async function getUjianBerlangsungSiswa(
    profile: SiswaProfile | null,
    options?: Omit<OpsiUjianSiswa, "status">
): Promise<UjianSiswaKartu[]> {
    return getUjianSiswa(profile, { ...options, status: "ongoing" });
}
