import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { catatAktivitasSiswa } from "@/src/lib/aktivitas-siswa";
import { denganRetryP2034 } from "@/src/lib/prisma-retry";
import { getSiswaProfile } from "@/src/lib/session";
import { ambilPesertaUntukJawaban } from "@/src/lib/jawaban-siswa-server";
import {
    adaJawaban,
    JawabanTidakValid,
    simpanJawaban,
} from "@/src/lib/jawaban-siswa";
import type { JawabanPeta } from "@/src/lib/ujian-types";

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
            jawaban?: JawabanPeta;
            ragu?: Record<string, boolean>;
            alasan?: "SUBMIT_SISWA" | "WAKTU_HABIS";
        };

        if (
            body.jawaban !== undefined &&
            (!body.jawaban || typeof body.jawaban !== "object" || Array.isArray(body.jawaban))
        ) {
            return NextResponse.json(
                { success: false, message: "Data jawaban tidak valid" },
                { status: 400 }
            );
        }

        if (
            body.ragu !== undefined &&
            (!body.ragu || typeof body.ragu !== "object" || Array.isArray(body.ragu))
        ) {
            return NextResponse.json(
                { success: false, message: "Data tanda ragu tidak valid" },
                { status: 400 }
            );
        }

        if (
            body.alasan !== undefined &&
            body.alasan !== "SUBMIT_SISWA" &&
            body.alasan !== "WAKTU_HABIS"
        ) {
            return NextResponse.json(
                { success: false, message: "Alasan selesai tidak valid" },
                { status: 400 }
            );
        }

        const peserta = await ambilPesertaUntukJawaban(profile, id, {
            termasukSelesai: true,
            abaikanJadwal: true,
        });

        if (!peserta) {
            return NextResponse.json(
                { success: false, message: "Ujian tidak ditemukan" },
                { status: 404 }
            );
        }

        if (peserta.status === "SELESAI") {
            return NextResponse.json({
                success: true,
                message: "Ujian sudah selesai",
            });
        }

        const daftarSoal = await prisma.soal.findMany({
            where: { bankSoalId: id },
            select: {
                id: true,
                tipe: true,
                bobot: true,
                skorParsial: true,
                opsi: { select: { id: true, isBenar: true } },
                pernyataan: { select: { id: true, isBenar: true } },
            },
            orderBy: { urutan: "asc" },
        });

        const idSoal = new Set(daftarSoal.map((soal) => soal.id));
        const jawaban = body.jawaban ?? {};
        const ragu = body.ragu ?? {};

        if (
            Object.keys(jawaban).some((soalId) => !idSoal.has(soalId)) ||
            Object.keys(ragu).some((soalId) => !idSoal.has(soalId))
        ) {
            return NextResponse.json(
                { success: false, message: "Ada jawaban untuk soal yang tidak valid" },
                { status: 400 }
            );
        }

        const selesaiAt = new Date();

        await denganRetryP2034(() =>
            prisma.$transaction(
                async (tx) => {
                    for (const soal of daftarSoal) {
                        const nilai = jawaban[soal.id] ?? null;
                        const ditandai = ragu[soal.id] === true;

                        if (!adaJawaban(nilai) && !ditandai) {
                            await tx.jawabanSiswa.deleteMany({
                                where: {
                                    pesertaUjianId: peserta.id,
                                    soalId: soal.id,
                                },
                            });
                            continue;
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
                            ragu: ditandai,
                        });
                    }

                    await tx.pesertaUjian.update({
                        where: { id: peserta.id },
                        data: {
                            status: "SELESAI",
                            selesaiAt,
                            alasanSelesai: body.alasan ?? "SUBMIT_SISWA",
                        },
                    });
                },
                { timeout: 20000 }
            )
        );

        await catatAktivitasSiswa({
            userId: profile.userId,
            aktivitas: `Selesai ujian: ${peserta.bankSoal.judul}`,
            tanggal: selesaiAt,
        });

        revalidatePath("/siswa");
        revalidatePath("/siswa/ujian");
        revalidatePath("/siswa/history");
        revalidatePath("/siswa/history/notdone");
        revalidatePath("/guru");
        revalidatePath("/guru/history");
        revalidatePath("/guru/history/detailhasil/[ujianId]", "page");

        return NextResponse.json({
            success: true,
            message: "Ujian selesai",
            data: { selesaiAt: selesaiAt.toISOString() },
        });
    } catch (error) {
        if (error instanceof JawabanTidakValid) {
            return NextResponse.json(
                { success: false, message: error.message },
                { status: 400 }
            );
        }

        console.error("POST /api/siswa/ujian/[id]/selesai error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal menyelesaikan ujian" },
            { status: 500 }
        );
    }
}
