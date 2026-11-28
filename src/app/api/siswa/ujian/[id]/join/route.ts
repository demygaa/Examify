import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { catatAktivitasSiswa } from "@/src/lib/aktivitas-siswa";
import { getSiswaProfile } from "@/src/lib/session";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function POST(request: Request, { params }: RouteContext) {
    try {
        const profile = await getSiswaProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        if (profile.status !== "AKTIF") {
            return NextResponse.json(
                { success: false, message: "Akun siswa tidak aktif" },
                { status: 403 }
            );
        }

        await jalankanTransisiUjianOtomatis();

        const { id } = await params;
        const body = (await request.json()) as { token?: string };
        const token = body.token?.trim().toUpperCase() ?? "";

        if (!token) {
            return NextResponse.json(
                { success: false, message: "Token wajib diisi" },
                { status: 400 }
            );
        }

        const bankSoal = await prisma.bankSoal.findFirst({
            where: { id, token, deletedAt: null },
            include: {
                targetKelas: { select: { kelasId: true } },
            },
        });

        if (!bankSoal) {
            return NextResponse.json(
                { success: false, message: "Token atau ujian tidak valid" },
                { status: 404 }
            );
        }

        if (bankSoal.status !== "BERLANGSUNG") {
            return NextResponse.json(
                { success: false, message: "Ujian tidak sedang berlangsung" },
                { status: 403 }
            );
        }

        if (!bankSoal.selesaiAt || bankSoal.selesaiAt <= new Date()) {
            return NextResponse.json(
                { success: false, message: "Waktu ujian sudah habis" },
                { status: 403 }
            );
        }

        if (!bankSoal.semuaKelas) {
            const kelasDiizinkan = bankSoal.targetKelas.some((target) =>
                profile.kelasIds.includes(target.kelasId)
            );

            if (!kelasDiizinkan) {
                return NextResponse.json(
                    {
                        success: false,
                        message: "Ujian tidak ditujukan untuk kelas Anda",
                    },
                    { status: 403 }
                );
            }
        }

        const kunciPeserta = {
            bankSoalId_siswaId: {
                bankSoalId: id,
                siswaId: profile.siswaId,
            },
        };
        const pesertaSebelumnya = await prisma.pesertaUjian.findUnique({
            where: kunciPeserta,
            select: { status: true },
        });

        if (pesertaSebelumnya?.status === "SELESAI") {
            return NextResponse.json(
                {
                    success: false,
                    message: "Anda telah menyelesaikan ujian ini",
                },
                { status: 403 }
            );
        }

        const sekarang = new Date();

        await prisma.pesertaUjian.upsert({
            where: kunciPeserta,
            create: {
                bankSoalId: id,
                siswaId: profile.siswaId,
                status: "MENGERJAKAN",
                mulaiAt: sekarang,
                terakhirAktifAt: sekarang,
            },
            update: {
                status: "MENGERJAKAN",
                mulaiAt: sekarang,
                selesaiAt: null,
                terakhirAktifAt: sekarang,
                alasanSelesai: null,
            },
        });

        await catatAktivitasSiswa({
            userId: profile.userId,
            aktivitas: `Mengerjakan ujian: ${bankSoal.judul}`,
            tanggal: sekarang,
        });

        revalidatePath(`/siswa/ujian/${id}/pengerjaan`);
        revalidatePath("/siswa");
        revalidatePath("/siswa/ujian");
        revalidatePath("/siswa/history/notdone");
        revalidatePath("/guru");

        return NextResponse.json({
            success: true,
            message: "Berhasil bergabung dengan ujian",
            data: { pengerjaanUrl: `/siswa/ujian/${id}/pengerjaan` },
        });
    } catch (error) {
        console.error("POST /api/siswa/ujian/[id]/join error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal bergabung dengan ujian" },
            { status: 500 }
        );
    }
}
