import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getGuruProfile } from "@/src/lib/session";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function POST(_request: Request, { params }: RouteContext) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        await jalankanTransisiUjianOtomatis(profile.karyawanId);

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
