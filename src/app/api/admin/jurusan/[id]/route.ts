import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminUser } from "@/src/lib/session";
import { writeActivity } from "@/src/lib/activity";

export const runtime = "nodejs";

function getErrorCode(error: unknown): string | undefined {
    if (typeof error === "object" && error !== null && "code" in error) {
        const code = (error as { code?: unknown }).code;
        return typeof code === "string" ? code : undefined;
    }

    return undefined;
}

function unauthorized() {
    return NextResponse.json(
        { success: false, message: "Tidak memiliki akses" },
        { status: 401 }
    );
}

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const admin = await getAdminUser();

    if (!admin) {
        return unauthorized();
    }

    try {
        const { id } = await params;
        const jurusan = await prisma.jurusan.findUnique({
            where: { id },
            include: {
                kelas: {
                    orderBy: { kodeKelas: "asc" },
                    select: { id: true, kodeKelas: true, tingkat: true },
                },
            },
        });

        if (!jurusan) {
            return NextResponse.json(
                { success: false, message: "Jurusan tidak ditemukan" },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: {
                id: jurusan.id,
                kode: jurusan.kode,
                nama: jurusan.nama,
                jumlahKelas: jurusan.kelas.length,
                kelas: jurusan.kelas.map((item) => ({
                    id: item.id,
                    kodeKelas: item.kodeKelas,
                    tingkat: item.tingkat,
                })),
            },
        });
    } catch (error) {
        console.error("GET /api/admin/jurusan/[id]", error);

        return NextResponse.json(
            { success: false, message: "Gagal mengambil data jurusan" },
            { status: 500 }
        );
    }
}

export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const admin = await getAdminUser();

    if (!admin) {
        return unauthorized();
    }

    try {
        const { id } = await params;
        const body = await request.json();
        const data: { kode?: string; nama?: string } = {};

        if (body.kode !== undefined || body.kode_jurusan !== undefined) {
            const kode = String(body.kode ?? body.kode_jurusan ?? "")
                .trim()
                .toUpperCase();

            if (!kode) {
                return NextResponse.json(
                    { success: false, message: "Kode jurusan wajib diisi" },
                    { status: 400 }
                );
            }

            data.kode = kode;
        }

        if (body.nama !== undefined || body.nama_jurusan !== undefined) {
            const nama = String(body.nama ?? body.nama_jurusan ?? "").trim();

            if (!nama) {
                return NextResponse.json(
                    { success: false, message: "Nama jurusan wajib diisi" },
                    { status: 400 }
                );
            }

            data.nama = nama;
        }

        if (Object.keys(data).length === 0) {
            return NextResponse.json(
                { success: false, message: "Tidak ada data yang diubah" },
                { status: 400 }
            );
        }

        const jurusan = await prisma.jurusan.update({
            where: { id },
            data,
        });

        await writeActivity({
            eventType: "JURUSAN_UPDATE",
            description: `Jurusan ${jurusan.kode} diperbarui`,
            actor: admin.username,
        });

        return NextResponse.json({
            success: true,
            message: "Data jurusan berhasil diperbarui",
            data: jurusan,
        });
    } catch (error) {
        const code = getErrorCode(error);

        if (code === "P2002") {
            return NextResponse.json(
                { success: false, message: "Kode jurusan sudah terdaftar" },
                { status: 409 }
            );
        }

        if (code === "P2025") {
            return NextResponse.json(
                { success: false, message: "Jurusan tidak ditemukan" },
                { status: 404 }
            );
        }

        console.error("PATCH /api/admin/jurusan/[id]", error);

        return NextResponse.json(
            { success: false, message: "Gagal memperbarui data jurusan" },
            { status: 500 }
        );
    }
}

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const admin = await getAdminUser();

    if (!admin) {
        return unauthorized();
    }

    try {
        const { id } = await params;
        const jurusan = await prisma.jurusan.findUnique({
            where: { id },
            include: { _count: { select: { kelas: true } } },
        });

        if (!jurusan) {
            return NextResponse.json(
                { success: false, message: "Jurusan tidak ditemukan" },
                { status: 404 }
            );
        }

        if (jurusan._count.kelas > 0) {
            return NextResponse.json(
                {
                    success: false,
                    message: `Jurusan ${jurusan.kode} masih digunakan ${jurusan._count.kelas} kelas`,
                },
                { status: 409 }
            );
        }

        await prisma.jurusan.delete({ where: { id } });

        await writeActivity({
            eventType: "JURUSAN_DELETE",
            description: `Jurusan ${jurusan.kode} dihapus`,
            actor: admin.username,
        });

        return NextResponse.json({
            success: true,
            message: "Data jurusan berhasil dihapus",
        });
    } catch (error) {
        const code = getErrorCode(error);

        if (code === "P2025") {
            return NextResponse.json(
                { success: false, message: "Jurusan tidak ditemukan" },
                { status: 404 }
            );
        }

        if (code === "P2003") {
            return NextResponse.json(
                { success: false, message: "Jurusan masih memiliki data terkait" },
                { status: 409 }
            );
        }

        console.error("DELETE /api/admin/jurusan/[id]", error);

        return NextResponse.json(
            { success: false, message: "Gagal menghapus data jurusan" },
            { status: 500 }
        );
    }
}
