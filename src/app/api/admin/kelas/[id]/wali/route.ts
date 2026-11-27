import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminUser } from "@/src/lib/session";
import { writeActivity } from "@/src/lib/activity";

export const runtime = "nodejs";

export async function PUT(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const admin = await getAdminUser();

    if (!admin) {
        return NextResponse.json(
            { success: false, message: "Tidak memiliki akses" },
            { status: 401 }
        );
    }

    try {
        const { id } = await params;
        const body = await request.json();
        const tahunAjaranId = String(body.tahunAjaranId ?? "");
        const karyawanId = body.karyawanId ? String(body.karyawanId) : null;

        if (!tahunAjaranId) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Tahun ajaran wajib dipilih",
                },
                { status: 400 }
            );
        }

        const [kelas, tahunAjaran] = await Promise.all([
            prisma.kelas.findUnique({ where: { id } }),
            prisma.tahunAjaran.findUnique({ where: { id: tahunAjaranId } }),
        ]);

        if (!kelas || !tahunAjaran) {
            return NextResponse.json(
                { success: false, message: "Kelas atau tahun ajaran tidak ditemukan" },
                { status: 404 }
            );
        }

        if (!tahunAjaran.isActive) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Wali kelas hanya bisa diubah pada tahun ajaran aktif",
                },
                { status: 400 }
            );
        }

        if (!karyawanId) {
            await prisma.waliKelas.deleteMany({
                where: { kelasId: id, tahunAjaranId },
            });

            await writeActivity({
                eventType: "KELAS_WALI_REMOVE",
                description: `Wali kelas ${kelas.kodeKelas} dicopot`,
                actor: admin.username,
            });

            return NextResponse.json({
                success: true,
                message: "Wali kelas berhasil dicopot",
            });
        }

        const karyawan = await prisma.karyawan.findUnique({
            where: { id: karyawanId },
        });

        if (!karyawan || karyawan.jenis !== "GURU") {
            return NextResponse.json(
                { success: false, message: "Guru tidak ditemukan" },
                { status: 400 }
            );
        }

        const waliDiTempatLain = await prisma.waliKelas.findUnique({
            where: {
                karyawanId_tahunAjaranId: {
                    karyawanId,
                    tahunAjaranId,
                },
            },
        });

        if (waliDiTempatLain && waliDiTempatLain.kelasId !== id) {
            return NextResponse.json(
                {
                    success: false,
                    message: `${karyawan.nama} sudah menjadi wali kelas lain pada tahun ajaran ini`,
                },
                { status: 409 }
            );
        }

        const waliKelasSaatIni = await prisma.waliKelas.findUnique({
            where: {
                kelasId_tahunAjaranId: {
                    kelasId: id,
                    tahunAjaranId,
                },
            },
        });

        await prisma.$transaction(async (tx) => {
            if (waliKelasSaatIni) {
                await tx.waliKelas.update({
                    where: { id: waliKelasSaatIni.id },
                    data: { karyawanId },
                });
                return;
            }

            await tx.waliKelas.create({
                data: { kelasId: id, karyawanId, tahunAjaranId },
            });
        });

        await writeActivity({
            eventType: waliKelasSaatIni
                ? "KELAS_WALI_CHANGE"
                : "KELAS_WALI_ASSIGN",
            description: waliKelasSaatIni
                ? `Wali kelas ${kelas.kodeKelas} diganti menjadi ${karyawan.nama}`
                : `${karyawan.nama} ditetapkan sebagai wali kelas ${kelas.kodeKelas}`,
            actor: admin.username,
        });

        return NextResponse.json({
            success: true,
            message: "Wali kelas berhasil disimpan",
        });
    } catch (error) {
        console.error("PUT /api/admin/kelas/[id]/wali", error);

        return NextResponse.json(
            { success: false, message: "Gagal menyimpan wali kelas" },
            { status: 500 }
        );
    }
}
