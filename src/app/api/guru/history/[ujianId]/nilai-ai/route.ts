import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { Prisma } from "@/src/generated/prisma/client";
import {
    hasilPenilaianKeTeks,
    nilaiEsaiDenganAi,
} from "@/src/lib/grading/penilaian-esai";
import { skorDariPersentase } from "@/src/lib/grading/nilai-ujian";
import { prisma } from "@/src/lib/prisma";
import { getGuruProfile } from "@/src/lib/session";

type RouteContext = {
    params: Promise<{ ujianId: string }>;
};

type HasilGagal = {
    jawabanId: string;
    nama: string;
    pesan: string;
};

const BATAS_PER_REQUEST = 30;
const JEDA_ANTAR_KELOMPOK = 1000;

function tunggu(ms: number) {
    return new Promise<void>((resolve) => {
        setTimeout(resolve, ms);
    });
}

export async function POST(request: Request, { params }: RouteContext) {
    try {
        const profile = await getGuruProfile();
        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Sesi guru tidak ditemukan" },
                { status: 401 }
            );
        }

        const { ujianId } = await params;
        const body = (await request.json().catch(() => ({}))) as {
            jawabanIds?: unknown;
            paksa?: unknown;
        };

        let jawabanIds: string[] | undefined;
        if (body.jawabanIds !== undefined) {
            if (
                !Array.isArray(body.jawabanIds) ||
                body.jawabanIds.some((id) => typeof id !== "string")
            ) {
                return NextResponse.json(
                    { success: false, message: "Daftar jawaban tidak valid" },
                    { status: 400 }
                );
            }
            jawabanIds = body.jawabanIds as string[];
        }

        const paksa = body.paksa === true;

        const ujian = await prisma.bankSoal.findFirst({
            where: {
                id: ujianId,
                pembuatId: profile.karyawanId,
                deletedAt: null,
                status: "SELESAI",
            },
            select: { id: true, judul: true },
        });

        if (!ujian) {
            return NextResponse.json(
                { success: false, message: "Riwayat ujian tidak ditemukan" },
                { status: 404 }
            );
        }

        const where: Prisma.JawabanSiswaWhereInput = {
            pesertaUjian: { bankSoalId: ujian.id, status: "SELESAI" },
            soal: { tipe: "ESAI" },
            ...(jawabanIds ? { id: { in: jawabanIds } } : {}),
            ...(paksa ? {} : { statusKoreksi: { in: ["BELUM"] } }),
        };

        const semuaJawaban = await prisma.jawabanSiswa.findMany({
            where,
            select: {
                id: true,
                teksJawaban: true,
                soal: {
                    select: {
                        pertanyaan: true,
                        bobot: true,
                        kunciEsai: true,
                        rubrik: true,
                    },
                },
                pesertaUjian: {
                    select: { siswa: { select: { nama: true, nis: true } } },
                },
            },
            orderBy: { createdAt: "asc" },
        });

        const daftar = semuaJawaban.slice(0, BATAS_PER_REQUEST);
        const sisa = semuaJawaban.length - daftar.length;

        const berhasil: string[] = [];
        const gagal: HasilGagal[] = [];
        const jumlahPerKumpulan = 2;

        for (let indeks = 0; indeks < daftar.length; indeks += jumlahPerKumpulan) {
            const kumpulan = daftar.slice(indeks, indeks + jumlahPerKumpulan);
            const hasil = await Promise.allSettled(
                kumpulan.map(async (jawaban) => {
                    const penilaian = await nilaiEsaiDenganAi({
                        pertanyaan: jawaban.soal.pertanyaan,
                        kunciJawaban: jawaban.soal.kunciEsai ?? "",
                        jawabanSiswa: jawaban.teksJawaban ?? "",
                        rubrik: jawaban.soal.rubrik,
                    });

                    await prisma.jawabanSiswa.update({
                        where: { id: jawaban.id },
                        data: {
                            skor: skorDariPersentase(
                                penilaian.nilaiPersentase,
                                jawaban.soal.bobot
                            ),
                            skorAi: penilaian.nilaiPersentase,
                            umpanBalikAi: hasilPenilaianKeTeks(penilaian),
                            statusKoreksi: "DIKOREKSI_AI",
                        },
                    });
                })
            );

            hasil.forEach((item, posisi) => {
                const jawaban = kumpulan[posisi];
                if (item.status === "fulfilled") {
                    berhasil.push(jawaban.id);
                    return;
                }

                const pesan =
                    item.reason instanceof Error
                        ? item.reason.message
                        : "Gagal menilai jawaban";

                gagal.push({
                    jawabanId: jawaban.id,
                    nama: jawaban.pesertaUjian.siswa.nama,
                    pesan,
                });
            });

            if (indeks + jumlahPerKumpulan < daftar.length) {
                await tunggu(JEDA_ANTAR_KELOMPOK);
            }
        }

        if (berhasil.length > 0) {
            await prisma.activityLog.create({
                data: {
                    eventType: "NILAI_ESAI_AI",
                    description: `${berhasil.length} jawaban esai pada ujian "${ujian.judul}" dinilai dengan AI`,
                    status: "SUCCESS",
                    actor: profile.nama,
                },
            });
        }

        revalidatePath("/guru/history");
        revalidatePath(`/guru/history/detailhasil/${ujian.id}`);
        revalidatePath("/guru/history/detailhasil/[ujianId]", "page");
        revalidatePath("/siswa/history");

        return NextResponse.json({
            success: true,
            message: `Penilaian selesai: ${berhasil.length} berhasil, ${gagal.length} gagal${sisa > 0 ? `, ${sisa} jawaban menunggu kumpulan berikutnya` : ""}`,
            data: {
                total: daftar.length,
                berhasil: berhasil.length,
                gagal: gagal.length,
                sisa,
                detailGagal: gagal.slice(0, 20),
            },
        });
    } catch (error) {
        console.error("POST /api/guru/history/[ujianId]/nilai-ai error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal menilai jawaban esai" },
            { status: 500 }
        );
    }
}
