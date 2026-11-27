import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getAdminUser } from "@/src/lib/session";
import { writeActivity } from "@/src/lib/activity";

export const runtime = "nodejs";

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const admin = await getAdminUser();

    if (!admin) {
        return NextResponse.json(
            { success: false, message: "Tidak memiliki akses" },
            { status: 401 }
        );
    }

    try {
        const { id } = await params;
        const body = await request.json();
        const tahunAjaranId = String(body.tahunAjaranId ?? "");
        const pindah = Boolean(body.pindah);
        const rawSiswaIds: unknown[] = Array.isArray(body.siswaIds)
            ? body.siswaIds
            : [];
        const siswaIds: string[] = Array.from(
            new Set(
                rawSiswaIds
                    .map((value) => String(value))
                    .filter((value): value is string => Boolean(value))
            )
        );

        if (!tahunAjaranId || siswaIds.length === 0) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Tahun ajaran dan minimal satu siswa wajib dipilih",
                },
                { status: 400 }
            );
        }

        const [kelas, tahunAjaran] = await Promise.all([
            prisma.kelas.findUnique({ where: { id } }),
            prisma.tahunAjaran.findUnique({ where: { id: tahunAjaranId } }),
        ]);

        if (!kelas || !tahunAjaran) {
            return NextResponse.json(
                { success: false, message: "Kelas atau tahun ajaran tidak ditemukan" },
                { status: 404 }
            );
        }

        if (!tahunAjaran.isActive) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Data siswa hanya bisa diubah pada tahun ajaran aktif",
                },
                { status: 400 }
            );
        }

        const siswa = await prisma.siswa.findMany({
            where: {
                id: { in: siswaIds },
                status: "AKTIF",
                user: { status: "ACTIVE" },
            },
            select: { id: true, nama: true, nis: true },
        });

        if (siswa.length !== siswaIds.length) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Sebagian siswa tidak aktif atau tidak ditemukan",
                },
                { status: 400 }
            );
        }

        const penempatanLama = await prisma.siswaKelas.findMany({
            where: {
                tahunAjaranId,
                siswaId: { in: siswaIds },
            },
            include: { kelas: true },
        });

        if (!pindah && penempatanLama.length > 0) {
            const nama = penempatanLama
                .map((item) => `${item.siswaId} (${item.kelas.kodeKelas})`)
                .join(", ");

            return NextResponse.json(
                {
                    success: false,
                    message: `Sebagian siswa sudah memiliki kelas: ${nama}`,
                },
                { status: 409 }
            );
        }

        await prisma.$transaction(async (tx) => {
            if (pindah && penempatanLama.length > 0) {
                await tx.siswaKelas.deleteMany({
                    where: {
                        tahunAjaranId,
                        siswaId: { in: penempatanLama.map((item) => item.siswaId) },
                    },
                });
            }

            await tx.siswaKelas.createMany({
                data: siswaIds.map((siswaId) => ({
                    siswaId,
                    kelasId: id,
                    tahunAjaranId,
                })),
            });
        });

        const daftarNama = siswa.map((item) => item.nama).join(", ");

        await writeActivity({
            eventType: pindah
                ? "KELAS_SISWA_MOVE"
                : "KELAS_SISWA_ADD",
            description: pindah
                ? `${daftarNama} dipindahkan ke kelas ${kelas.kodeKelas}`
                : `${daftarNama} ditambahkan ke kelas ${kelas.kodeKelas}`,
            actor: admin.username,
        });

        return NextResponse.json({
            success: true,
            message: pindah
                ? `${siswa.length} siswa berhasil dipindahkan`
                : `${siswa.length} siswa berhasil ditambahkan`,
        });
    } catch (error) {
        console.error("POST /api/admin/kelas/[id]/siswa", error);

        return NextResponse.json(
            { success: false, message: "Gagal menyimpan siswa kelas" },
            { status: 500 }
        );
    }
}
