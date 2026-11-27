import { ambilPesertaUntukJawaban, masihBerlaku } from "@/src/lib/jawaban-siswa-server";
import { prisma } from "@/src/lib/prisma";
import type { PengumumanSiswa } from "@/src/lib/pengumuman";
import { getSiswaProfile } from "@/src/lib/session";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
    try {
        const profile = await getSiswaProfile();

        if (!profile) {
            return Response.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        if (profile.status !== "AKTIF") {
            return Response.json(
                { success: false, message: "Akun siswa tidak aktif" },
                { status: 403 }
            );
        }

        const { id } = await params;
        const peserta = await ambilPesertaUntukJawaban(profile, id);

        if (!peserta) {
            return Response.json(
                { success: false, message: "Ujian tidak aktif" },
                { status: 403 }
            );
        }

        if (!masihBerlaku(peserta)) {
            return Response.json(
                { success: false, message: "Waktu pengerjaan sudah habis" },
                { status: 403 }
            );
        }

        const daftar = await prisma.pengumuman.findMany({
            where: {
                bankSoalId: id,
                createdAt: { gte: peserta.mulaiAt },
            },
            orderBy: { createdAt: "asc" },
            take: 20,
            select: {
                id: true,
                isi: true,
                createdAt: true,
                pembuat: {
                    select: { nama: true },
                },
            },
        });

        const data: PengumumanSiswa[] = daftar.map((item) => ({
            id: item.id,
            isi: item.isi,
            pembuat: item.pembuat.nama,
            createdAt: item.createdAt.toISOString(),
        }));

        return Response.json({ success: true, data });
    } catch (error) {
        console.error("GET /api/siswa/ujian/[id]/pengumuman error:", error);
        return Response.json(
            { success: false, message: "Gagal memuat pengumuman" },
            { status: 500 }
        );
    }
}
