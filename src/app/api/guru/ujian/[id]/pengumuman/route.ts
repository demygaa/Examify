import { revalidatePath } from "next/cache";
import { prisma } from "@/src/lib/prisma";
import { PENGUMUMAN_MAKSIMAL } from "@/src/lib/pengumuman";
import { getGuruProfile } from "@/src/lib/session";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function POST(request: Request, { params }: RouteContext) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return Response.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        await jalankanTransisiUjianOtomatis(profile.karyawanId);

        const { id } = await params;
        const body = (await request.json().catch(() => ({}))) as {
            isi?: unknown;
        };
        const isi = typeof body.isi === "string" ? body.isi.trim() : "";

        if (!isi) {
            return Response.json(
                { success: false, message: "Isi pengumuman wajib diisi" },
                { status: 400 }
            );
        }

        if (isi.length > PENGUMUMAN_MAKSIMAL) {
            return Response.json(
                {
                    success: false,
                    message: `Pengumuman maksimal ${PENGUMUMAN_MAKSIMAL} karakter`,
                },
                { status: 400 }
            );
        }

        const ujian = await prisma.bankSoal.findFirst({
            where: {
                id,
                pembuatId: profile.karyawanId,
                deletedAt: null,
            },
            select: {
                id: true,
                judul: true,
                status: true,
            },
        });

        if (!ujian) {
            return Response.json(
                { success: false, message: "Ujian tidak ditemukan" },
                { status: 404 }
            );
        }

        if (ujian.status !== "BERLANGSUNG") {
            return Response.json(
                {
                    success: false,
                    message: "Pengumuman hanya bisa dikirim saat ujian berlangsung",
                },
                { status: 400 }
            );
        }

        const pengumuman = await prisma.$transaction(async (tx) => {
            const dibuat = await tx.pengumuman.create({
                data: {
                    isi,
                    bankSoalId: id,
                    pembuatId: profile.karyawanId,
                },
                select: {
                    id: true,
                    isi: true,
                    createdAt: true,
                },
            });

            await tx.aktivitasLog.create({
                data: {
                    userId: profile.karyawanId,
                    aktivitas: `Mengirim pengumuman untuk ujian ${ujian.judul}`,
                },
            });

            return dibuat;
        });

        revalidatePath("/guru/monitoring");
        revalidatePath(`/guru/monitoring/${id}`);

        return Response.json({
            success: true,
            message: "Pengumuman terkirim ke siswa",
            data: {
                id: pengumuman.id,
                isi: pengumuman.isi,
                createdAt: pengumuman.createdAt.toISOString(),
            },
        });
    } catch (error) {
        console.error("POST /api/guru/ujian/[id]/pengumuman error:", error);
        return Response.json(
            { success: false, message: "Gagal mengirim pengumuman" },
            { status: 500 }
        );
    }
}
