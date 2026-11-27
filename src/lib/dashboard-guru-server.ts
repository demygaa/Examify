import { formatUptime } from "@/src/lib/format";
import { prisma } from "@/src/lib/prisma";
import type { GuruProfile } from "@/src/lib/session";
import {
    bankSoalKeUjianKartu,
    ujianKartuInclude,
} from "@/src/lib/status-ujian";
import type {
    DashboardDraftItem,
    DashboardStatistikGuru,
    DashboardUjianBerlangsungItem,
    UjianKartuData,
} from "@/src/lib/ujian-types";

export async function getDashboardJadwal(
    profile: GuruProfile,
    limit = 5
): Promise<UjianKartuData[]> {
    const ujian = await prisma.bankSoal.findMany({
        where: {
            pembuatId: profile.karyawanId,
            deletedAt: null,
            status: { in: ["SIAP", "BERLANGSUNG"] },
        },
        include: ujianKartuInclude,
        orderBy: [{ status: "asc" }, { mulaiAt: "asc" }],
        take: limit,
    });

    return ujian.map(bankSoalKeUjianKartu);
}

export async function getDashboardUjianBerlangsung(
    profile: GuruProfile
): Promise<DashboardUjianBerlangsungItem[]> {
    const sekarang = new Date();
    const ujian = await prisma.bankSoal.findMany({
        where: {
            deletedAt: null,
            pembuatId: profile.karyawanId,
            status: "BERLANGSUNG",
        },
        include: {
            ...ujianKartuInclude,
            _count: { select: { peserta: true, soal: true } },
        },
        orderBy: { mulaiAt: "asc" },
    });

    return ujian.map((item) => {
        const kartu = bankSoalKeUjianKartu(item);
        const totalPeserta = item._count.peserta;
        const pesertaAktif = kartu.pesertaAktif;
        const detikTersisa = item.selesaiAt
            ? Math.floor((item.selesaiAt.getTime() - sekarang.getTime()) / 1000)
            : item.durasiMenit * 60;
        const progres =
            totalPeserta > 0 ? Math.round((pesertaAktif / totalPeserta) * 100) : 0;

        return {
            id: item.id,
            judul: kartu.judul,
            kelas: kartu.kelas,
            timer: formatUptime(detikTersisa),
            peserta: `${pesertaAktif}/${totalPeserta}`,
            progres: `${progres}%`,
        };
    });
}

export async function getDashboardDraft(
    profile: GuruProfile,
    limit = 5
): Promise<DashboardDraftItem[]> {
    const draft = await prisma.bankSoal.findMany({
        where: {
            pembuatId: profile.karyawanId,
            deletedAt: null,
            status: "DRAFT",
        },
        orderBy: { updatedAt: "desc" },
        take: limit,
        select: {
            id: true,
            judul: true,
            mapel: { select: { nama: true } },
            _count: { select: { soal: true } },
            updatedAt: true,
        },
    });

    return draft.map((item) => ({
        id: item.id,
        judul: item.judul,
        mapel: item.mapel.nama,
        jumlahSoal: item._count.soal,
        updatedAt: item.updatedAt.toISOString(),
    }));
}

function batasHariWIB(sekarang: Date = new Date()) {
    const [tahun, bulan, hari] = new Intl.DateTimeFormat("en-CA", {
        day: "2-digit",
        month: "2-digit",
        timeZone: "Asia/Jakarta",
        year: "numeric",
    })
        .format(sekarang)
        .split("-")
        .map(Number);

    const mulai = new Date(Date.UTC(tahun, bulan - 1, hari, -7));

    return {
        mulai,
        selesai: new Date(mulai.getTime() + 24 * 60 * 60 * 1000),
    };
}

export async function getDashboardStatistik(
    profile: GuruProfile
): Promise<DashboardStatistikGuru> {
    const { mulai, selesai } = batasHariWIB();
    const whereUjian = {
        deletedAt: null,
        pembuatId: profile.karyawanId,
    };
    const wherePeserta = {
        bankSoal: whereUjian,
    };

    const [
        totalUjian,
        ujianAktif,
        totalPeserta,
        pesertaAktifHariIni,
        ujianHariIni,
        ujianAkanDimulai,
    ] = await Promise.all([
        prisma.bankSoal.count({ where: whereUjian }),
        prisma.bankSoal.count({ where: { ...whereUjian, status: "BERLANGSUNG" } }),
        prisma.pesertaUjian.count({ where: wherePeserta }),
        prisma.pesertaUjian.count({
            where: {
                ...wherePeserta,
                terakhirAktifAt: { gte: mulai, lt: selesai },
            },
        }),
        prisma.bankSoal.count({
            where: { ...whereUjian, mulaiAt: { gte: mulai, lt: selesai } },
        }),
        prisma.bankSoal.count({
            where: {
                ...whereUjian,
                mulaiAt: { gte: mulai, lt: selesai },
                status: "SIAP",
            },
        }),
    ]);

    return {
        totalUjian,
        ujianAktif,
        totalPeserta,
        pesertaAktifHariIni,
        ujianHariIni,
        ujianAkanDimulai,
    };
}
