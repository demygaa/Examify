import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { denganRetryP2034 } from "@/src/lib/prisma-retry";
import { getSiswaProfile } from "@/src/lib/session";
import {
    ambilPesertaUntukJawaban,
    masihBerlaku,
} from "@/src/lib/jawaban-siswa-server";
import {
    adaJawaban,
    JawabanTidakValid,
    simpanJawaban,
} from "@/src/lib/jawaban-siswa";
import type { NilaiJawaban } from "@/src/lib/ujian-types";

type RouteContext = {
    params: Promise<{ id: string }>;
};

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

        const { id } = await params;
        const body = (await request.json()) as {
            soalId?: string;
            jawaban?: NilaiJawaban | null;
            ragu?: boolean;
        };

        if (!body.soalId || typeof body.soalId !== "string") {
            return NextResponse.json(
                { success: false, message: "Soal wajib diisi" },
                { status: 400 }
            );
        }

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

        const soal = await prisma.soal.findFirst({
            where: { id: body.soalId, bankSoalId: id },
            select: {
                id: true,
                tipe: true,
                bobot: true,
                skorParsial: true,
                opsi: { select: { id: true, isBenar: true } },
                pernyataan: { select: { id: true, isBenar: true } },
            },
        });

        if (!soal) {
            return NextResponse.json(
                { success: false, message: "Soal tidak ditemukan" },
                { status: 404 }
            );
        }

        const nilai = body.jawaban ?? null;
        const ragu = body.ragu === true;
        const tersimpanAt = new Date().toISOString();

        await denganRetryP2034(() =>
            prisma.$transaction(async (tx) => {
                if (!adaJawaban(nilai) && !ragu) {
                    await tx.jawabanSiswa.deleteMany({
                        where: {
                            pesertaUjianId: peserta.id,
                            soalId: soal.id,
                        },
                    });
                    return;
                }

                await simpanJawaban(tx, {
                    pesertaUjianId: peserta.id,
                    soal: {
                        id: soal.id,
                        tipe: soal.tipe,
                        bobot: Number(soal.bobot),
                        skorParsial: soal.skorParsial,
                        opsi: soal.opsi,
                        pernyataan: soal.pernyataan,
                    },
                    nilai,
                    ragu,
                });
            })
        );

        return NextResponse.json({
            success: true,
            message: "Jawaban tersimpan",
            data: { tersimpanAt },
        });
    } catch (error) {
        if (error instanceof JawabanTidakValid) {
            return NextResponse.json(
                { success: false, message: error.message },
                { status: 400 }
            );
        }

        console.error("POST /api/siswa/ujian/[id]/jawaban error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal menyimpan jawaban" },
            { status: 500 }
        );
    }
}
