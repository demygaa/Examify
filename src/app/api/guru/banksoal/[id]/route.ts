import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
    bankSoalDetailInclude,
    bankSoalDetailKePreview,
    normalisasiKelasPayload,
    soalPayloadKeCreate,
    validasiPayloadBankSoal,
    type BankSoalPayload,
} from "@/src/lib/bank-soal";
import { prisma } from "@/src/lib/prisma";
import { getGuruProfile } from "@/src/lib/session";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        await jalankanTransisiUjianOtomatis(profile.karyawanId);

        const { id } = await params;
        const bankSoal = await prisma.bankSoal.findFirst({
            where: {
                id,
                pembuatId: profile.karyawanId,
                deletedAt: null,
            },
            include: bankSoalDetailInclude,
        });

        if (!bankSoal) {
            return NextResponse.json(
                { success: false, message: "Bank soal tidak ditemukan" },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: bankSoalDetailKePreview(bankSoal),
        });
    } catch (error) {
        console.error("GET /api/guru/banksoal/[id] error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal memuat bank soal" },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request, { params }: RouteContext) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        const { id } = await params;
        const existing = await prisma.bankSoal.findFirst({
            where: {
                id,
                pembuatId: profile.karyawanId,
                deletedAt: null,
            },
            select: { id: true },
        });

        if (!existing) {
            return NextResponse.json(
                { success: false, message: "Bank soal tidak ditemukan" },
                { status: 404 }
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

        await prisma.$transaction(async (tx) => {
            await tx.soal.deleteMany({ where: { bankSoalId: id } });
            await tx.bankSoalKelas.deleteMany({ where: { bankSoalId: id } });
            await tx.bankSoal.update({
                where: { id },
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
                    status: body.status,
                    soal: { create: soalPayloadKeCreate(body.soal) },
                },
            });

            await tx.aktivitasLog.create({
                data: {
                    userId: profile.karyawanId,
                    aktivitas: `Perbarui bank soal: ${body.judul.trim()}`,
                },
            });
        });

        const bankSoal = await prisma.bankSoal.findUniqueOrThrow({
            where: { id },
            include: bankSoalDetailInclude,
        });

        revalidatePath("/guru/banksoal");
        revalidatePath("/guru");
        revalidatePath(`/guru/banksoal/${id}`);
        revalidatePath(`/guru/banksoal/${id}/edit`);

        return NextResponse.json({
            success: true,
            message: "Bank soal berhasil diperbarui",
            data: bankSoalDetailKePreview(bankSoal),
        });
    } catch (error) {
        console.error("PATCH /api/guru/banksoal/[id] error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal memperbarui bank soal" },
            { status: 500 }
        );
    }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        const { id } = await params;
        const bankSoal = await prisma.bankSoal.findFirst({
            where: {
                id,
                pembuatId: profile.karyawanId,
                deletedAt: null,
            },
            select: { id: true, judul: true },
        });

        if (!bankSoal) {
            return NextResponse.json(
                { success: false, message: "Bank soal tidak ditemukan" },
                { status: 404 }
            );
        }

        await prisma.$transaction(async (tx) => {
            await tx.bankSoal.update({
                where: { id },
                data: { deletedAt: new Date() },
            });

            await tx.aktivitasLog.create({
                data: {
                    userId: profile.karyawanId,
                    aktivitas: `Hapus bank soal: ${bankSoal.judul}`,
                },
            });
        });

        revalidatePath("/guru/banksoal");
        revalidatePath("/guru");

        return NextResponse.json({
            success: true,
            message: "Bank soal berhasil dihapus",
        });
    } catch (error) {
        console.error("DELETE /api/guru/banksoal/[id] error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal menghapus bank soal" },
            { status: 500 }
        );
    }
}
