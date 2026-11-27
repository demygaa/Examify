import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminUser } from "@/src/lib/session";

export const runtime = "nodejs";

export async function GET(request: Request) {
    const admin = await getAdminUser();

    if (!admin) {
        return NextResponse.json(
            { success: false, message: "Tidak memiliki akses" },
            { status: 401 }
        );
    }

    try {
        const url = new URL(request.url);
        const tahunAjaranId = url.searchParams.get("tahunAjaranId") ?? "";
        const excludeKelasId = url.searchParams.get("kelasId") ?? "";
        const q = url.searchParams.get("q")?.trim().toLowerCase() ?? "";

        if (!tahunAjaranId) {
            return NextResponse.json(
                { success: false, message: "Tahun ajaran wajib dipilih" },
                { status: 400 }
            );
        }

        const tahunAjaran = await prisma.tahunAjaran.findUnique({
            where: { id: tahunAjaranId },
            select: { isActive: true },
        });

        if (!tahunAjaran) {
            return NextResponse.json(
                { success: false, message: "Tahun ajaran tidak ditemukan" },
                { status: 404 }
            );
        }

        if (!tahunAjaran.isActive) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Data siswa hanya tersedia pada tahun ajaran aktif",
                },
                { status: 400 }
            );
        }

        const siswa = await prisma.siswa.findMany({
            where: {
                status: "AKTIF",
                user: { status: "ACTIVE" },
                ...(q
                    ? {
                          OR: [
                              { nama: { contains: q } },
                              { nis: { contains: q } },
                          ],
                      }
                    : {}),
            },
            include: {
                riwayatKelas: {
                    where: { tahunAjaranId },
                    include: { kelas: true },
                },
            },
            orderBy: { nama: "asc" },
            take: 100,
        });

        const data = siswa
            .filter((item) => item.riwayatKelas[0]?.kelasId !== excludeKelasId)
            .map((item) => ({
                id: item.id,
                nisn: item.nis,
                nama: item.nama,
                kelasSaatIni: item.riwayatKelas[0]?.kelas.kodeKelas ?? null,
                kelasSaatIniId: item.riwayatKelas[0]?.kelasId ?? null,
            }));

        return NextResponse.json({ success: true, data });
    } catch (error) {
        console.error("GET /api/admin/siswa/tersedia", error);

        return NextResponse.json(
            { success: false, message: "Gagal mengambil daftar siswa" },
            { status: 500 }
        );
    }
}
