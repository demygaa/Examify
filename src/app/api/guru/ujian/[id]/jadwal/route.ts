import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getGuruProfile } from "@/src/lib/session";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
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

        if (bankSoal.status !== "SIAP") {
            return NextResponse.json(
                {
                    success: false,
                    message: "Jadwal hanya bisa diubah saat ujian berstatus SIAP",
                },
                { status: 400 }
            );
        }

        const body = (await request.json()) as {
            mulaiAt?: string;
            selesaiAt?: string;
        };
        const mulai = new Date(body.mulaiAt ?? "");
        const selesai = new Date(body.selesaiAt ?? "");

        if (Number.isNaN(mulai.getTime()) || Number.isNaN(selesai.getTime())) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Waktu mulai dan selesai wajib diisi",
                },
                { status: 400 }
            );
        }

        if (selesai <= mulai) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Waktu selesai harus setelah waktu mulai",
                },
                { status: 400 }
            );
        }

        if (selesai <= new Date()) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Waktu selesai harus di masa depan",
                },
                { status: 400 }
            );
        }

        await prisma.$transaction(async (tx) => {
            await tx.bankSoal.update({
                where: { id },
                data: { mulaiAt: mulai, selesaiAt: selesai },
            });

            await tx.aktivitasLog.create({
                data: {
                    userId: profile.karyawanId,
                    aktivitas: `Atur jadwal ujian: ${bankSoal.judul}`,
                },
            });
        });

        revalidatePath("/guru/ujian");
        revalidatePath("/guru");
        revalidatePath("/siswa");
        revalidatePath("/siswa/ujian");
        revalidatePath("/siswa/history/notdone");

        return NextResponse.json({
            success: true,
            message: "Jadwal ujian berhasil disimpan",
            data: {
                mulaiAt: mulai.toISOString(),
                selesaiAt: selesai.toISOString(),
            },
        });
    } catch (error) {
        console.error("PATCH /api/guru/ujian/[id]/jadwal error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal menyimpan jadwal ujian" },
            { status: 500 }
        );
    }
}
