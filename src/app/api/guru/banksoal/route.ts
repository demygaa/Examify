import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
    bankSoalDetailInclude,
    bankSoalDetailKePreview,
    normalisasiKelasPayload,
    STATUS_BANK_SOAL_LABEL,
    soalPayloadKeCreate,
    validasiPayloadBankSoal,
    type BankSoalPayload,
} from "@/src/lib/bank-soal";
import { prisma } from "@/src/lib/prisma";
import { getGuruProfile } from "@/src/lib/session";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";
import type { StatusBankSoal } from "@/src/generated/prisma/client";

export async function GET(request: Request) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        await jalankanTransisiUjianOtomatis(profile.karyawanId);

        const status = new URL(request.url).searchParams.get("status");
        const statusValid =
            status === "DRAFT" ||
            status === "SIAP" ||
            status === "TERJADWAL" ||
            status === "BERLANGSUNG" ||
            status === "SELESAI";

        const data = await prisma.bankSoal.findMany({
            where: {
                pembuatId: profile.karyawanId,
                deletedAt: null,
                ...(statusValid ? { status: status as StatusBankSoal } : {}),
            },
            include: {
                mapel: true,
                _count: { select: { soal: true } },
            },
            orderBy: { updatedAt: "desc" },
        });

        return NextResponse.json({
            success: true,
            data: data.map((item) => ({
                id: item.id,
                judul: item.judul,
                deskripsi: item.deskripsi,
                mapelId: item.mapelId,
                mapel: item.mapel.nama,
                status: item.status,
                statusLabel: STATUS_BANK_SOAL_LABEL[item.status],
                jumlahSoal: item._count.soal,
                updatedAt: item.updatedAt.toISOString(),
                createdAt: item.createdAt.toISOString(),
            })),
        });
    } catch (error) {
        console.error("GET /api/guru/banksoal error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal memuat bank soal" },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        const body = (await request.json()) as BankSoalPayload;
        const mapelDikuasai = profile.mapel.some(
            (item) => item.id === body.mapelId
        );

        if (!mapelDikuasai) {
            return NextResponse.json(
                { success: false, message: "Mata pelajaran tidak valid" },
                { status: 403 }
            );
        }

        const validationError = validasiPayloadBankSoal(body);

        if (validationError) {
            return NextResponse.json(
                { success: false, message: validationError },
                { status: 400 }
            );
        }

        const { kelasIds, semuaKelas } = normalisasiKelasPayload(body);
        const [jumlahKelas, tahunAjaran] = await Promise.all([
            semuaKelas
                ? prisma.kelas.count()
                : prisma.kelas.count({ where: { id: { in: kelasIds } } }),
            prisma.tahunAjaran.count({ where: { id: body.tahunAjaranId } }),
        ]);

        if (
            !jumlahKelas ||
            (!semuaKelas && jumlahKelas !== kelasIds.length)
        ) {
            return NextResponse.json(
                { success: false, message: "Kelas tidak valid" },
                { status: 400 }
            );
        }

        if (!tahunAjaran) {
            return NextResponse.json(
                { success: false, message: "Tahun ajaran tidak valid" },
                { status: 400 }
            );
        }

        const bankSoal = await prisma.$transaction(async (tx) => {
            const created = await tx.bankSoal.create({
                data: {
                    judul: body.judul.trim(),
                    deskripsi: body.deskripsi?.trim() || null,
                    mapelId: body.mapelId,
                    kelasId: semuaKelas ? null : (kelasIds[0] ?? null),
                    semuaKelas,
                    targetKelas: {
                        create: semuaKelas
                            ? []
                            : kelasIds.map((kelasId) => ({ kelasId })),
                    },
                    tahunAjaranId: body.tahunAjaranId,
                    semester: body.semester,
                    durasiMenit: body.durasiMenit,
                    pembuatId: profile.karyawanId,
                    status: body.status,
                    soal: { create: soalPayloadKeCreate(body.soal) },
                },
                include: bankSoalDetailInclude,
            });

            await tx.aktivitasLog.create({
                data: {
                    userId: profile.karyawanId,
                    aktivitas: `Buat bank soal: ${body.judul.trim()}`,
                },
            });

            return created;
        });

        revalidatePath("/guru/banksoal");
        revalidatePath("/guru");

        return NextResponse.json(
            {
                success: true,
                message: "Bank soal berhasil disimpan",
                data: bankSoalDetailKePreview(bankSoal),
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("POST /api/guru/banksoal error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal menyimpan bank soal" },
            { status: 500 }
        );
    }
}
