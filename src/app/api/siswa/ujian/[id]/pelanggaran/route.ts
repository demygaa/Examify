import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { catatAktivitasSiswa } from "@/src/lib/aktivitas-siswa";
import { denganRetryP2034 } from "@/src/lib/prisma-retry";
import { getSiswaProfile } from "@/src/lib/session";
import {
    ambilPesertaUntukJawaban,
    masihBerlaku,
} from "@/src/lib/jawaban-siswa-server";

type RouteContext = {
    params: Promise<{ id: string }>;
};

const JENIS_VALID = new Set(["PINDAH_TAB", "KELUAR_FULLSCREEN", "LAINNYA"]);

export async function POST(request: Request, { params }: RouteContext) {
    try {
        const profile = await getSiswaProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        if (profile.status !== "AKTIF") {
            return NextResponse.json(
                { success: false, message: "Akun siswa tidak aktif" },
                { status: 403 }
            );
        }

        const body = (await request.json()) as {
            jenis?: string;
            keterangan?: string;
        };
        const jenis = body.jenis;
        const keterangan =
            typeof body.keterangan === "string" ? body.keterangan.trim() : "";

        if (!jenis || !JENIS_VALID.has(jenis)) {
            return NextResponse.json(
                { success: false, message: "Jenis pelanggaran tidak valid" },
                { status: 400 }
            );
        }

        if (keterangan.length > 255) {
            return NextResponse.json(
                { success: false, message: "Keterangan terlalu panjang" },
                { status: 400 }
            );
        }

        const { id } = await params;
        const peserta = await ambilPesertaUntukJawaban(profile, id);

        if (!peserta) {
            return NextResponse.json(
                { success: false, message: "Ujian tidak aktif" },
                { status: 403 }
            );
        }

        if (!masihBerlaku(peserta)) {
            return NextResponse.json(
                { success: false, message: "Waktu pengerjaan sudah habis" },
                { status: 403 }
            );
        }

        const sekarang = new Date();

        await denganRetryP2034(() =>
            prisma.$transaction([
                prisma.logPelanggaran.create({
                    data: {
                        pesertaUjianId: peserta.id,
                        jenis: jenis as "PINDAH_TAB" | "KELUAR_FULLSCREEN" | "LAINNYA",
                        keterangan: keterangan || null,
                        createdAt: sekarang,
                    },
                }),
                prisma.pesertaUjian.update({
                    where: { id: peserta.id },
                    data: { terakhirAktifAt: sekarang },
                }),
            ])
        );

        await catatAktivitasSiswa({
            userId: profile.userId,
            aktivitas: `Pelanggaran ujian: ${peserta.bankSoal.judul}`,
            tanggal: sekarang,
        });

        return NextResponse.json({
            success: true,
            message: "Pelanggaran tercatat",
        });
    } catch (error) {
        console.error("POST /api/siswa/ujian/[id]/pelanggaran error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal mencatat pelanggaran" },
            { status: 500 }
        );
    }
}
