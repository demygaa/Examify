import { prisma } from "@/src/lib/prisma";
import {
    buatPdfLaporanPelanggaran,
    type DataLaporanPelanggaran,
} from "@/src/lib/laporan-pelanggaran-pdf";
import { getGuruProfile } from "@/src/lib/session";

type RouteContext = {
    params: Promise<{ id: string }>;
};

function namaFile(judul: string) {
    const slug = judul
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60);

    return `laporan-pelanggaran-${slug || "ujian"}.pdf`;
}

export async function GET(_request: Request, { params }: RouteContext) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return Response.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        const { id } = await params;
        const ujian = await prisma.bankSoal.findFirst({
            where: {
                id,
                pembuatId: profile.karyawanId,
                deletedAt: null,
            },
            select: {
                judul: true,
                mulaiAt: true,
                selesaiAt: true,
                pembuat: { select: { nama: true } },
            },
        });

        if (!ujian) {
            return Response.json(
                { success: false, message: "Ujian tidak ditemukan" },
                { status: 404 }
            );
        }

        const pelanggaran = await prisma.logPelanggaran.findMany({
            where: { pesertaUjian: { bankSoalId: id } },
            select: {
                jenis: true,
                keterangan: true,
                createdAt: true,
                pesertaUjian: {
                    select: {
                        siswa: { select: { nama: true, nis: true } },
                    },
                },
            },
            orderBy: { createdAt: "asc" },
        });

        const data: DataLaporanPelanggaran = {
            header: {
                judulUjian: ujian.judul,
                mulaiAt: ujian.mulaiAt,
                selesaiAt: ujian.selesaiAt,
                pembuat: ujian.pembuat.nama,
            },
            baris: pelanggaran.map((item) => ({
                nama: item.pesertaUjian.siswa.nama,
                nis: item.pesertaUjian.siswa.nis,
                jenis: item.jenis,
                keterangan: item.keterangan,
                createdAt: item.createdAt,
            })),
        };

        const pdf = await buatPdfLaporanPelanggaran(data);

        return new Response(new Uint8Array(pdf), {
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `attachment; filename="${namaFile(ujian.judul)}"`,
                "Cache-Control": "no-store",
            },
        });
    } catch (error) {
        console.error("GET /api/guru/ujian/[id]/laporan-pelanggaran error:", error);
        return Response.json(
            { success: false, message: "Gagal membuat laporan PDF" },
            { status: 500 }
        );
    }
}
