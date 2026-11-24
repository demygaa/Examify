import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { writeActivity } from "@/src/lib/activity";
import { isValidTahunAjaranNama } from "@/src/lib/tahun-ajaran";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
    try {
        const { id } = await params;

        const ta = await prisma.tahunAjaran.findUnique({ where: { id } });

        if (!ta) {
            return NextResponse.json(
                { success: false, message: "Tahun ajaran tidak ditemukan" },
                { status: 404 }
            );
        }

        const [jumlahSiswa, jumlahGuru, jumlahWaliKelas] = await Promise.all([
            prisma.siswaKelas.count({ where: { tahunAjaranId: id } }),
            prisma.guruMapel.count({ where: { tahunAjaranId: id } }),
            prisma.waliKelas.count({ where: { tahunAjaranId: id } }),
        ]);

        return NextResponse.json({
            success: true,
            data: {
                id: ta.id,
                nama: ta.nama,
                isActive: ta.isActive,
                jumlahSiswa,
                jumlahGuru,
                jumlahWaliKelas,
            },
        });
    } catch (error) {
        console.error("GET /api/admin/tahunajaran/[id]", error);
        return NextResponse.json(
            { success: false, message: "Gagal mengambil detail tahun ajaran" },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request, { params }: Context) {
    try {
        const { id } = await params;
        const body = await request.json();

        const ta = await prisma.tahunAjaran.findUnique({ where: { id } });

        if (!ta) {
            return NextResponse.json(
                { success: false, message: "Tahun ajaran tidak ditemukan" },
                { status: 404 }
            );
        }

        let nama = ta.nama;

        if (body?.nama !== undefined) {
            if (!isValidTahunAjaranNama(body.nama)) {
                return NextResponse.json(
                    {
                        success: false,
                        message: "Format tahun ajaran tidak valid, contoh: 2026/2027",
                    },
                    { status: 400 }
                );
            }

            nama = body.nama.trim();

            const bentrok = await prisma.tahunAjaran.findFirst({
                where: { nama, id: { not: id } },
                select: { id: true },
            });

            if (bentrok) {
                return NextResponse.json(
                    { success: false, message: "Tahun ajaran sudah terdaftar" },
                    { status: 409 }
                );
            }
        }

        const akanAktif = body?.isActive === true;
        const akanNonaktif = body?.isActive === false;

        const result = await prisma.$transaction(async (tx) => {
            if (akanAktif) {
                await tx.tahunAjaran.updateMany({
                    where: { id: { not: id } },
                    data: { isActive: false },
                });
            }

            return tx.tahunAjaran.update({
                where: { id },
                data: {
                    nama,
                    ...(akanAktif || akanNonaktif
                        ? { isActive: akanAktif }
                        : {}),
                },
            });
        });

        await writeActivity({
            eventType: "Tahun Ajaran",
            description: `Memperbarui tahun ajaran ${result.nama}${
                akanAktif ? " dan menjadikannya aktif" : ""
            }`,
        });

        return NextResponse.json({
            success: true,
            message: "Tahun ajaran berhasil diperbarui",
            data: { id: result.id, nama: result.nama, isActive: result.isActive },
        });
    } catch (error) {
        console.error("PATCH /api/admin/tahunajaran/[id]", error);
        return NextResponse.json(
            { success: false, message: "Gagal memperbarui tahun ajaran" },
            { status: 500 }
        );
    }
}

export async function DELETE(_request: Request, { params }: Context) {
    try {
        const { id } = await params;

        const ta = await prisma.tahunAjaran.findUnique({ where: { id } });

        if (!ta) {
            return NextResponse.json(
                { success: false, message: "Tahun ajaran tidak ditemukan" },
                { status: 404 }
            );
        }

        if (ta.isActive) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Nonaktifkan tahun ajaran sebelum menghapusnya",
                },
                { status: 409 }
            );
        }

        const [siswa, guru, wali] = await Promise.all([
            prisma.siswaKelas.count({ where: { tahunAjaranId: id } }),
            prisma.guruMapel.count({ where: { tahunAjaranId: id } }),
            prisma.waliKelas.count({ where: { tahunAjaranId: id } }),
        ]);

        if (siswa + guru + wali > 0) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Tahun ajaran masih memiliki data riwayat akun",
                },
                { status: 409 }
            );
        }

        await prisma.tahunAjaran.delete({ where: { id } });

        await writeActivity({
            eventType: "Tahun Ajaran",
            description: `Menghapus tahun ajaran ${ta.nama}`,
        });

        return NextResponse.json({
            success: true,
            message: "Tahun ajaran berhasil dihapus",
        });
    } catch (error) {
        console.error("DELETE /api/admin/tahunajaran/[id]", error);
        return NextResponse.json(
            { success: false, message: "Gagal menghapus tahun ajaran" },
            { status: 500 }
        );
    }
}
