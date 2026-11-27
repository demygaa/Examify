import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { Prisma } from "@/src/generated/prisma/client";
import { prisma } from "@/src/lib/prisma";
import { getGuruProfile } from "@/src/lib/session";
import {
    buatTokenUjian,
    jalankanTransisiUjianOtomatis,
} from "@/src/lib/status-ujian";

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
            select: {
                id: true,
                judul: true,
                status: true,
                mulaiAt: true,
                selesaiAt: true,
                _count: { select: { soal: true } },
            },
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
                    message: "Ujian hanya bisa dimulai dari status SIAP",
                },
                { status: 400 }
            );
        }

        if (!bankSoal.mulaiAt || !bankSoal.selesaiAt) {
            return NextResponse.json(
                { success: false, message: "Simpan jadwal terlebih dahulu" },
                { status: 400 }
            );
        }

        if (bankSoal._count.soal === 0) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Ujian harus memiliki minimal satu soal",
                },
                { status: 400 }
            );
        }

        if (bankSoal.selesaiAt <= new Date()) {
            return NextResponse.json(
                { success: false, message: "Jadwal ujian sudah lewat" },
                { status: 400 }
            );
        }

        let token = "";
        let tersimpan = false;

        for (let percobaan = 0; percobaan < 5; percobaan += 1) {
            token = buatTokenUjian();

            try {
                await prisma.$transaction(async (tx) => {
                    const hasil = await tx.bankSoal.updateMany({
                        where: { id, status: "SIAP" },
                        data: { status: "BERLANGSUNG", token },
                    });

                    if (hasil.count !== 1) {
                        throw new Error("STATUS_UJIAN_BERUBAH");
                    }

                    await tx.aktivitasLog.create({
                        data: {
                            userId: profile.karyawanId,
                            aktivitas: `Mulai ujian: ${bankSoal.judul}`,
                        },
                    });
                });

                tersimpan = true;
                break;
            } catch (error) {
                if (error instanceof Error && error.message === "STATUS_UJIAN_BERUBAH") {
                    return NextResponse.json(
                        {
                            success: false,
                            message: "Status ujian berubah, silakan muat ulang halaman",
                        },
                        { status: 409 }
                    );
                }

                if (
                    error instanceof Prisma.PrismaClientKnownRequestError &&
                    error.code === "P2002"
                ) {
                    continue;
                }

                throw error;
            }
        }

        if (!tersimpan) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Gagal membuat token ujian, silakan coba lagi",
                },
                { status: 409 }
            );
        }

        revalidatePath("/guru/ujian");
        revalidatePath("/guru");
        revalidatePath("/guru/monitoring");
        revalidatePath("/siswa");
        revalidatePath("/siswa/ujian");
        revalidatePath("/siswa/history/notdone");

        return NextResponse.json({
            success: true,
            message: "Ujian berhasil dimulai",
            data: { token },
        });
    } catch (error) {
        console.error("POST /api/guru/ujian/[id]/mulai error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal memulai ujian" },
            { status: 500 }
        );
    }
}
