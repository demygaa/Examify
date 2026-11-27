import { prisma } from "@/src/lib/prisma";
import { NextResponse } from "next/server";
import { getAdminUser } from "@/src/lib/session";
import { writeActivity } from "@/src/lib/activity";

export const runtime = "nodejs";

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
        const kelas = await prisma.kelas.findMany({
            include: {
                jurusan: true,
                waliKelas: {
                    where: { tahunAjaran: { isActive: true } },
                    include: { karyawan: true },
                },
                _count: {
                    select: {
                        siswa: { where: { tahunAjaran: { isActive: true } } },
                    },
                },
            },
            orderBy: { kodeKelas: "asc" },
        });

        const data = kelas.map((k) => ({
            id: k.id,
            kelas: k.kodeKelas,
            jurusan: k.jurusan.nama,
            jurusanId: k.jurusanId,
            tingkat: k.tingkat,
            kodeKelas: k.kodeKelas,
            kodeJurusan: k.jurusan.kode,
            jumlahSiswa: k._count.siswa,
            waliKelasId: k.waliKelas[0]?.karyawanId ?? null,
            waliKelasNama: k.waliKelas[0]?.karyawan.nama ?? null,
            waliKelasNip: k.waliKelas[0]?.karyawan.nip ?? null,
        }));

        return NextResponse.json({ success: true, data });
    } catch (error) {
        console.error("ERROR GET KELAS:", error);

        return NextResponse.json(
            { success: false, message: "Gagal mengambil data kelas" },
            { status: 500 }
        );
    }
}

export async function POST(request) {
    const admin = await getAdminUser();

    if (!admin) {
        return unauthorized();
    }

    try {
        const body = await request.json();

        const tingkat = String(body.tingkat ?? body.kelas ?? "").trim();
        const kodeKelas = String(body.kodeKelas ?? body.kode_kelas ?? "")
            .trim()
            .toUpperCase();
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

        const kelas = await prisma.kelas.create({
            data: {
                tingkat,
                kodeKelas,
                jurusanId: jurusan.id,
            },
        });

        await writeActivity({
            eventType: "KELAS_CREATE",
            description: `Kelas ${kodeKelas} ditambahkan`,
            actor: admin.username,
        });

        return NextResponse.json(
            {
                success: true,
                message: "Data kelas berhasil ditambahkan",
                data: kelas,
            },
            { status: 201 }
        );
    } catch (error) {
        if (error.code === "P2002") {
            return NextResponse.json(
                { success: false, message: "Kode kelas sudah terdaftar" },
                { status: 409 }
            );
        }

        console.error("ERROR POST KELAS:", error);

        return NextResponse.json(
            { success: false, message: "Gagal menambahkan data kelas" },
            { status: 500 }
        );
    }
}
