import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import type {
    KategoriLaporan,
    StatusLaporan,
} from "@/src/generated/prisma/client";
import type { LaporanWhereInput } from "@/src/generated/prisma/models/Laporan";
import {
    adalahKategoriLaporan,
    adalahStatusLaporan,
    ISI_LAPORAN_MAKSIMAL,
    JUDUL_LAPORAN_MAKSIMAL,
    serialisasiLaporan,
} from "@/src/lib/laporan";
import { catatAktivitasSiswa } from "@/src/lib/aktivitas-siswa";
import { prisma } from "@/src/lib/prisma";

const PAGE_SIZE_MAKSIMAL = 50;

function halamanValid(nilai: string | null, fallback: number): number {
    const angka = Number.parseInt(nilai ?? "", 10);
    return Number.isFinite(angka) && angka > 0 ? angka : fallback;
}

function ukuranHalamanValid(nilai: string | null): number {
    const angka = Number.parseInt(nilai ?? "", 10);
    if (!Number.isFinite(angka) || angka <= 0) return 10;
    return Math.min(angka, PAGE_SIZE_MAKSIMAL);
}

export async function daftarLaporanSaya({
    request,
    userId,
}: {
    request: Request;
    userId: string;
}) {
    try {
        const { searchParams } = new URL(request.url);
        const page = halamanValid(searchParams.get("page"), 1);
        const pageSize = ukuranHalamanValid(searchParams.get("pageSize"));
        const search = (searchParams.get("search") ?? "").trim();
        const status = (searchParams.get("status") ?? "all").trim();

        const where: LaporanWhereInput = { userId };

        if (search) {
            where.OR = [
                { judul: { contains: search } },
                { isi: { contains: search } },
            ];
        }

        if (status !== "all" && adalahStatusLaporan(status)) {
            where.status = status as StatusLaporan;
        }

        const [laporan, total] = await Promise.all([
            prisma.laporan.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            prisma.laporan.count({ where }),
        ]);

        return NextResponse.json({
            success: true,
            data: laporan.map(serialisasiLaporan),
            total,
            page,
            pageSize,
            totalPages: Math.max(1, Math.ceil(total / pageSize)),
        });
    } catch (error) {
        console.error("GET /api/laporan", error);
        return NextResponse.json(
            { success: false, message: "Gagal mengambil riwayat laporan" },
            { status: 500 }
        );
    }
}

export async function buatLaporanSaya({
    request,
    userId,
    refreshPaths = [],
    aktivitasSiswa,
}: {
    request: Request;
    userId: string;
    refreshPaths?: string[];
    aktivitasSiswa?: string;
}) {
    try {
        const body = (await request.json().catch(() => ({}))) as {
            judul?: unknown;
            isi?: unknown;
            kategori?: unknown;
        };

        const judul =
            typeof body.judul === "string" ? body.judul.trim() : "";
        const isi = typeof body.isi === "string" ? body.isi.trim() : "";

        if (!judul) {
            return NextResponse.json(
                { success: false, message: "Judul laporan wajib diisi" },
                { status: 400 }
            );
        }

        if (judul.length > JUDUL_LAPORAN_MAKSIMAL) {
            return NextResponse.json(
                {
                    success: false,
                    message: `Judul laporan maksimal ${JUDUL_LAPORAN_MAKSIMAL} karakter`,
                },
                { status: 400 }
            );
        }

        if (!isi) {
            return NextResponse.json(
                { success: false, message: "Isi laporan wajib diisi" },
                { status: 400 }
            );
        }

        if (isi.length > ISI_LAPORAN_MAKSIMAL) {
            return NextResponse.json(
                {
                    success: false,
                    message: `Isi laporan maksimal ${ISI_LAPORAN_MAKSIMAL} karakter`,
                },
                { status: 400 }
            );
        }

        if (!adalahKategoriLaporan(body.kategori)) {
            return NextResponse.json(
                { success: false, message: "Kategori laporan tidak valid" },
                { status: 400 }
            );
        }

        const laporan = await prisma.laporan.create({
            data: {
                judul,
                isi,
                kategori: body.kategori as KategoriLaporan,
                status: "PENDING",
                userId,
            },
        });

        if (aktivitasSiswa) {
            await catatAktivitasSiswa({
                userId,
                aktivitas: aktivitasSiswa,
            });
        }

        for (const path of refreshPaths) {
            revalidatePath(path);
        }

        return NextResponse.json({
            success: true,
            message: "Laporan berhasil dikirim",
            data: serialisasiLaporan(laporan),
        });
    } catch (error) {
        console.error("POST /api/laporan", error);
        return NextResponse.json(
            { success: false, message: "Gagal mengirim laporan" },
            { status: 500 }
        );
    }
}

export async function detailLaporanSaya({
    id,
    userId,
}: {
    id: string;
    userId: string;
}) {
    try {
        const laporan = await prisma.laporan.findFirst({
            where: { id, userId },
        });

        if (!laporan) {
            return NextResponse.json(
                { success: false, message: "Laporan tidak ditemukan" },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: serialisasiLaporan(laporan),
        });
    } catch (error) {
        console.error("GET /api/laporan/[id]", error);
        return NextResponse.json(
            { success: false, message: "Gagal memuat detail laporan" },
            { status: 500 }
        );
    }
}
