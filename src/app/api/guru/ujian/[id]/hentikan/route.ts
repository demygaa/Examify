import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getGuruProfile } from "@/src/lib/session";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function POST(request: Request, { params }: RouteContext) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        await jalankanTransisiUjianOtomatis(profile.karyawanId);

        const body = (await request.json().catch(() => ({}))) as {
            alasan?: "DITUTUP_GURU" | "LANGGAR_ATURAN";
        };

        if (
            body.alasan !== undefined &&
            body.alasan !== "DITUTUP_GURU" &&
            body.alasan !== "LANGGAR_ATURAN"
        ) {
            return NextResponse.json(
                { success: false, message: "Alasan penghentian tidak valid" },
                { status: 400 }
            );
        }

        const { id } = await params;
        const bankSoal = await prisma.bankSoal.findFirst({
            where: {
                id,
                pembuatId: profile.karyawanId,
                deletedAt: null,
            },
            select: { id: true, judul: true, status: true },
        });

        if (!bankSoal) {
            return NextResponse.json(
                { success: false, message: "Ujian tidak ditemukan" },
                { status: 404 }
            );
        }

        if (bankSoal.status !== "BERLANGSUNG") {
            return NextResponse.json(
                { success: false, message: "Ujian tidak sedang berlangsung" },
                { status: 400 }
            );
        }

        const sekarang = new Date();

        await prisma.$transaction(async (tx) => {
            await tx.bankSoal.update({
                where: { id },
                data: { status: "SELESAI", token: null },
            });

            await tx.pesertaUjian.updateMany({
                where: {
                    bankSoalId: id,
                    status: "MENGERJAKAN",
                },
                data: {
                    status: "SELESAI",
                    selesaiAt: sekarang,
                    alasanSelesai: body.alasan ?? "DITUTUP_GURU",
                },
            });

            await tx.aktivitasLog.create({
                data: {
                    userId: profile.karyawanId,
                    aktivitas: `Hentikan ujian: ${bankSoal.judul}`,
                },
            });
        });

        revalidatePath("/guru/ujian");
        revalidatePath("/guru");
        revalidatePath("/guru/history");
        revalidatePath("/siswa");
        revalidatePath("/siswa/ujian");
        revalidatePath("/siswa/history/notdone");
        revalidatePath("/guru/history/detailhasil/[ujianId]", "page");
        revalidatePath("/guru/monitoring");
        revalidatePath(`/guru/monitoring/${id}`);

        return NextResponse.json({
            success: true,
            message: "Ujian berhasil dihentikan",
        });
    } catch (error) {
        console.error("POST /api/guru/ujian/[id]/hentikan error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal menghentikan ujian" },
            { status: 500 }
        );
    }
}
