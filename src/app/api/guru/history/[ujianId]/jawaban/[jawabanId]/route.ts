import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { skorDariPersentase } from "@/src/lib/grading/nilai-ujian";
import { prisma } from "@/src/lib/prisma";
import { getGuruProfile } from "@/src/lib/session";

type RouteContext = {
    params: Promise<{ ujianId: string; jawabanId: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
    try {
        const profile = await getGuruProfile();
        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Sesi guru tidak ditemukan" },
                { status: 401 }
            );
        }

        const { ujianId, jawabanId } = await params;
        const body = (await request.json().catch(() => ({}))) as {
            skorPersentase?: unknown;
            skor?: unknown;
        };

        const adaPersentase = body.skorPersentase !== undefined;
        const adaSkorLangsung = body.skor !== undefined;

        if (adaPersentase === adaSkorLangsung) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Kirim salah satu: skorPersentase atau skor",
                },
                { status: 400 }
            );
        }

        let skorAkhir: number;
        let eventType: string;
        let deskripsi: string;
        let pesan: string;

        if (adaPersentase) {
            const persentase = body.skorPersentase;
            if (
                typeof persentase !== "number" ||
                !Number.isFinite(persentase) ||
                persentase < 0 ||
                persentase > 100 ||
                Math.round(persentase * 100) / 100 !== persentase
            ) {
                return NextResponse.json(
                    {
                        success: false,
                        message:
                            "Skor persentase harus berupa angka 0 sampai 100 dengan maksimal 2 angka desimal",
                    },
                    { status: 400 }
                );
            }

            const jawaban = await prisma.jawabanSiswa.findFirst({
                where: {
                    id: jawabanId,
                    soal: {
                        tipe: "ESAI",
                        bankSoal: {
                            id: ujianId,
                            pembuatId: profile.karyawanId,
                            deletedAt: null,
                            status: "SELESAI",
                        },
                    },
                },
                select: { id: true, soal: { select: { bobot: true } } },
            });

            if (!jawaban) {
                return NextResponse.json(
                    { success: false, message: "Jawaban esai tidak ditemukan" },
                    { status: 404 }
                );
            }

            skorAkhir = skorDariPersentase(persentase, jawaban.soal.bobot);
            eventType = "OVERRIDE_SKOR_ESAI";
            deskripsi = `Guru mengubah skor esai menjadi ${persentase}%`;
            pesan = "Skor esai berhasil diperbarui";
        } else {
            const skor = body.skor;
            if (
                typeof skor !== "number" ||
                !Number.isFinite(skor) ||
                skor < 0 ||
                Math.round(skor * 100) / 100 !== skor
            ) {
                return NextResponse.json(
                    {
                        success: false,
                        message:
                            "Skor harus berupa angka dengan maksimal 2 angka desimal",
                    },
                    { status: 400 }
                );
            }

            const jawaban = await prisma.jawabanSiswa.findFirst({
                where: {
                    id: jawabanId,
                    soal: {
                        bankSoal: {
                            id: ujianId,
                            pembuatId: profile.karyawanId,
                            deletedAt: null,
                            status: "SELESAI",
                        },
                    },
                },
                select: {
                    id: true,
                    soal: {
                        select: {
                            bobot: true,
                            urutan: true,
                        },
                    },
                },
            });

            if (!jawaban) {
                return NextResponse.json(
                    { success: false, message: "Jawaban siswa tidak ditemukan" },
                    { status: 404 }
                );
            }

            const bobot = Number(jawaban.soal.bobot);
            if (skor > bobot) {
                return NextResponse.json(
                    {
                        success: false,
                        message: `Skor tidak boleh melebihi bobot soal (${bobot})`,
                    },
                    { status: 400 }
                );
            }

            skorAkhir = skor;
            eventType = "OVERRIDE_SKOR";
            deskripsi = `Guru mengubah skor soal ${jawaban.soal.urutan} menjadi ${skor} dari ${bobot}`;
            pesan = "Skor jawaban berhasil diperbarui";
        }

        await prisma.jawabanSiswa.update({
            where: { id: jawabanId },
            data: {
                skor: skorAkhir,
                statusKoreksi: "DIVERIFIKASI_GURU",
            },
        });

        await prisma.activityLog.create({
            data: {
                eventType,
                description: deskripsi,
                status: "SUCCESS",
                actor: profile.nama,
            },
        });

        revalidatePath("/guru/history");
        revalidatePath(`/guru/history/detailhasil/${ujianId}`);
        revalidatePath("/guru/history/detailhasil/[ujianId]", "page");
        revalidatePath("/siswa/history");

        return NextResponse.json({
            success: true,
            message: pesan,
            data: { skor: skorAkhir },
        });
    } catch (error) {
        console.error(
            "PATCH /api/guru/history/[ujianId]/jawaban/[jawabanId] error:",
            error
        );
        return NextResponse.json(
            { success: false, message: "Gagal menyimpan skor jawaban" },
            { status: 500 }
        );
    }
}
