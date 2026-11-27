import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminUser } from "@/src/lib/session";
import { writeActivity } from "@/src/lib/activity";

export const runtime = "nodejs";

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string; siswaId: string }> }
) {
    const admin = await getAdminUser();

    if (!admin) {
        return NextResponse.json(
            { success: false, message: "Tidak memiliki akses" },
            { status: 401 }
        );
    }

    try {
        const { id, siswaId } = await params;
        const tahunAjaranId =
            new URL(request.url).searchParams.get("tahunAjaranId") ?? "";

        if (!tahunAjaranId) {
            return NextResponse.json(
                { success: false, message: "Tahun ajaran wajib dipilih" },
                { status: 400 }
            );
        }

        const [kelas, siswa, tahunAjaran] = await Promise.all([
            prisma.kelas.findUnique({ where: { id } }),
            prisma.siswa.findUnique({ where: { id: siswaId } }),
            prisma.tahunAjaran.findUnique({ where: { id: tahunAjaranId } }),
        ]);

        if (!kelas || !siswa || !tahunAjaran) {
            return NextResponse.json(
                { success: false, message: "Data tidak ditemukan" },
                { status: 404 }
            );
        }

        if (!tahunAjaran.isActive) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Data siswa hanya bisa diubah pada tahun ajaran aktif",
                },
                { status: 400 }
            );
        }

        const penempatan = await prisma.siswaKelas.findUnique({
            where: {
                siswaId_tahunAjaranId: {
                    siswaId,
                    tahunAjaranId,
                },
            },
        });

        if (!penempatan || penempatan.kelasId !== id) {
            return NextResponse.json(
                { success: false, message: "Siswa tidak terdaftar di kelas ini" },
                { status: 404 }
            );
        }

        await prisma.siswaKelas.delete({ where: { id: penempatan.id } });

        await writeActivity({
            eventType: "KELAS_SISWA_REMOVE",
            description: `${siswa.nama} dikeluarkan dari kelas ${kelas.kodeKelas}`,
            actor: admin.username,
        });

        return NextResponse.json({
            success: true,
            message: "Siswa berhasil dikeluarkan dari kelas",
        });
    } catch (error) {
        console.error("DELETE /api/admin/kelas/[id]/siswa/[siswaId]", error);

        return NextResponse.json(
            { success: false, message: "Gagal mengeluarkan siswa dari kelas" },
            { status: 500 }
        );
    }
}
