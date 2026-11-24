import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { writeActivity } from "@/src/lib/activity";
import { isValidTahunAjaranNama } from "@/src/lib/tahun-ajaran";

export async function GET() {
    try {
        const daftar = await prisma.tahunAjaran.findMany({
            orderBy: { nama: "desc" },
        });

        const data = await Promise.all(
            daftar.map(async (ta) => {
                const [siswa, guru, waliKelas] = await Promise.all([
                    prisma.siswaKelas.findMany({
                        where: { tahunAjaranId: ta.id },
                        distinct: ["siswaId"],
                        select: { siswaId: true },
                    }),
                    prisma.guruMapel.findMany({
                        where: { tahunAjaranId: ta.id },
                        distinct: ["karyawanId"],
                        select: { karyawanId: true },
                    }),
                    prisma.waliKelas.count({
                        where: { tahunAjaranId: ta.id },
                    }),
                ]);

                return {
                    id: ta.id,
                    nama: ta.nama,
                    isActive: ta.isActive,
                    createdAt: ta.createdAt.toISOString(),
                    jumlahSiswa: siswa.length,
                    jumlahGuru: guru.length,
                    jumlahWaliKelas: waliKelas,
                };
            })
        );

        return NextResponse.json({ success: true, data });
    } catch (error) {
        console.error("GET /api/admin/tahunajaran", error);
        return NextResponse.json(
            { success: false, message: "Gagal mengambil data tahun ajaran" },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const nama = typeof body?.nama === "string" ? body.nama.trim() : "";

        if (!isValidTahunAjaranNama(nama)) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Format tahun ajaran tidak valid, contoh: 2026/2027",
                },
                { status: 400 }
            );
        }

        const sudahAda = await prisma.tahunAjaran.findUnique({
            where: { nama },
        });

        if (sudahAda) {
            return NextResponse.json(
                { success: false, message: "Tahun ajaran sudah terdaftar" },
                { status: 409 }
            );
        }

        const adaYangAktif = await prisma.tahunAjaran.findFirst({
            where: { isActive: true },
            select: { id: true },
        });

        const result = await prisma.tahunAjaran.create({
            data: { nama, isActive: !adaYangAktif },
        });

        await writeActivity({
            eventType: "Tahun Ajaran",
            description: `Menambahkan tahun ajaran ${nama}`,
        });

        return NextResponse.json(
            {
                success: true,
                message: "Tahun ajaran berhasil ditambahkan",
                data: { id: result.id, nama: result.nama, isActive: result.isActive },
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("POST /api/admin/tahunajaran", error);
        return NextResponse.json(
            { success: false, message: "Gagal menambahkan tahun ajaran" },
            { status: 500 }
        );
    }
}
