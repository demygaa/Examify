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

export async function GET() {
    const admin = await getAdminUser();

    if (!admin) {
        return unauthorized();
    }

    try {
        const jurusan = await prisma.jurusan.findMany({
            include: { _count: { select: { kelas: true } } },
            orderBy: { kode: "asc" },
        });

        const data = jurusan.map((item) => ({
            id: item.id,
            kode: item.kode,
            nama: item.nama,
            jumlahKelas: item._count.kelas,
        }));

        return NextResponse.json({ success: true, data });
    } catch (error) {
        console.error("GET /api/admin/jurusan", error);

        return NextResponse.json(
            { success: false, message: "Gagal mengambil data jurusan" },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    const admin = await getAdminUser();

    if (!admin) {
        return unauthorized();
    }

    try {
        const body = await request.json();
        const kode = String(body.kode ?? body.kode_jurusan ?? "")
            .trim()
            .toUpperCase();
        const nama = String(body.nama ?? body.nama_jurusan ?? "").trim();

        if (!kode || !nama) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Kode dan nama jurusan wajib diisi",
                },
                { status: 400 }
            );
        }

        const jurusan = await prisma.jurusan.create({
            data: { kode, nama },
        });

        await writeActivity({
            eventType: "JURUSAN_CREATE",
            description: `Jurusan ${kode} ditambahkan`,
            actor: admin.username,
        });

        return NextResponse.json(
            {
                success: true,
                message: "Data jurusan berhasil ditambahkan",
                data: jurusan,
            },
            { status: 201 }
        );
    } catch (error) {
        if (getErrorCode(error) === "P2002") {
            return NextResponse.json(
                { success: false, message: "Kode jurusan sudah terdaftar" },
                { status: 409 }
            );
        }

        console.error("POST /api/admin/jurusan", error);

        return NextResponse.json(
            { success: false, message: "Gagal menambahkan data jurusan" },
            { status: 500 }
        );
    }
}
