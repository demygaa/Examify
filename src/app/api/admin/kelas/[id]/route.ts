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
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const admin = await getAdminUser();

    if (!admin) {
        return unauthorized();
    }

    try {
        const { id } = await params;

        const kelas = await prisma.kelas.findUnique({
            where: { id },
            include: { jurusan: true },
        });

        if (!kelas) {
            return NextResponse.json(
                { success: false, message: "Kelas tidak ditemukan" },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: {
                id: kelas.id,
                tingkat: kelas.tingkat,
                jurusanId: kelas.jurusanId,
                jurusan: kelas.jurusan.nama,
                jurusanKode: kelas.jurusan.kode,
                kodeKelas: kelas.kodeKelas,
            },
        });
    } catch (error) {
        console.error("GET /api/admin/kelas/[id]", error);
        return NextResponse.json(
            { success: false, message: "Terjadi kesalahan server" },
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

        const tingkat = String(body.tingkat ?? "").trim();
        const kodeKelas = String(body.kodeKelas ?? "").trim().toUpperCase();
        const jurusanId = body.jurusanId;

        if (!["X", "XI", "XII"].includes(tingkat) || !kodeKelas || !jurusanId) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Tingkat, jurusan, dan kode kelas wajib diisi",
                },
                { status: 400 }
            );
        }

        const jurusan = await prisma.jurusan.findUnique({
            where: { id: String(jurusanId) },
        });

        if (!jurusan) {
            return NextResponse.json(
                { success: false, message: "Jurusan tidak ditemukan" },
                { status: 400 }
            );
        }

        const kelas = await prisma.kelas.update({
            where: { id },
            data: {
                tingkat,
                kodeKelas,
                jurusanId: jurusan.id,
            },
        });

        await writeActivity({
            eventType: "KELAS_UPDATE",
            description: `Kelas ${kodeKelas} diperbarui`,
            actor: admin.username,
        });

        return NextResponse.json({
            success: true,
            message: "Data kelas berhasil diperbarui",
            data: kelas,
        });
    } catch (error) {
        const code = getErrorCode(error);

        if (code === "P2002") {
            return NextResponse.json(
                { success: false, message: "Kode kelas sudah terdaftar" },
                { status: 409 }
            );
        }

        if (code === "P2025") {
            return NextResponse.json(
                { success: false, message: "Kelas tidak ditemukan" },
                { status: 404 }
            );
        }

        console.error("PATCH /api/admin/kelas/[id]", error);
        return NextResponse.json(
            { success: false, message: "Gagal memperbarui data kelas" },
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

        const kelas = await prisma.kelas.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        siswa: true,
                        waliKelas: true,
                        bankSoal: true,
                        bankSoalTarget: true,
                    },
                },
            },
        });

        if (!kelas) {
            return NextResponse.json(
                { success: false, message: "Kelas tidak ditemukan" },
                { status: 404 }
            );
        }

        const blockers: string[] = [];

        if (kelas._count.siswa > 0) blockers.push("siswa");
        if (kelas._count.waliKelas > 0) blockers.push("wali kelas");
        if (kelas._count.bankSoal > 0 || kelas._count.bankSoalTarget > 0) {
            blockers.push("bank soal");
        }

        if (blockers.length > 0) {
            return NextResponse.json(
                {
                    success: false,
                    message: `Kelas masih memiliki ${blockers.join(", ")}`,
                },
                { status: 409 }
            );
        }

        await prisma.kelas.delete({ where: { id } });

        await writeActivity({
            eventType: "KELAS_DELETE",
            description: `Kelas ${kelas.kodeKelas} dihapus`,
            actor: admin.username,
        });

        return NextResponse.json({
            success: true,
            message: "Data kelas berhasil dihapus",
        });
    } catch (error) {
        const code = getErrorCode(error);

        if (code === "P2025") {
            return NextResponse.json(
                { success: false, message: "Kelas tidak ditemukan" },
                { status: 404 }
            );
        }

        if (code === "P2003") {
            return NextResponse.json(
                { success: false, message: "Kelas masih memiliki data terkait" },
                { status: 409 }
            );
        }

        console.error("DELETE /api/admin/kelas/[id]", error);
        return NextResponse.json(
            { success: false, message: "Gagal menghapus data kelas" },
            { status: 500 }
        );
    }
}
