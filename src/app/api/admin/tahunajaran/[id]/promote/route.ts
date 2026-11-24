import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { writeActivity } from "@/src/lib/activity";
import { getKelasAksi } from "@/src/lib/tahun-ajaran";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
    try {
        const { id } = await params;
        const body = await request.json();

        const from = typeof body?.from === "string" ? body.from : "";
        const copyMapel = body?.copyMapel === true;
        const copyWaliKelas = body?.copyWaliKelas === true;

        const mappingInput: Record<string, string> = {};
        if (body?.mapping && typeof body.mapping === "object") {
            for (const [sourceId, targetId] of Object.entries(body.mapping)) {
                if (typeof targetId === "string" && targetId.trim()) {
                    mappingInput[sourceId] = targetId;
                }
            }
        }

        if (!from) {
            return NextResponse.json(
                { success: false, message: "Tahun ajaran sumber wajib dipilih" },
                { status: 400 }
            );
        }

        const [target, source] = await Promise.all([
            prisma.tahunAjaran.findUnique({ where: { id } }),
            prisma.tahunAjaran.findUnique({ where: { id: from } }),
        ]);

        if (!target || !source) {
            return NextResponse.json(
                { success: false, message: "Tahun ajaran tidak ditemukan" },
                { status: 404 }
            );
        }

        if (target.id === source.id) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Tahun ajaran sumber dan tujuan harus berbeda",
                },
                { status: 400 }
            );
        }

        const targetKelasIds = Object.values(mappingInput);
        const kelasTujuan = targetKelasIds.length
            ? await prisma.kelas.findMany({
                  where: { id: { in: targetKelasIds } },
                  select: { id: true },
              })
            : [];

        if (kelasTujuan.length !== targetKelasIds.length) {
            return NextResponse.json(
                { success: false, message: "Sebagian kelas tujuan tidak ditemukan" },
                { status: 400 }
            );
        }

        const [semuaKelas, penempatan, daftarMapel, daftarWali, waliTarget] = await Promise.all([
            prisma.kelas.findMany({ select: { id: true, kodeKelas: true } }),
            prisma.siswaKelas.findMany({
                where: { tahunAjaranId: source.id },
                select: {
                    siswaId: true,
                    kelasId: true,
                    siswa: { select: { userId: true } },
                },
            }),
            copyMapel
                ? prisma.guruMapel.findMany({
                      where: { tahunAjaranId: source.id },
                      select: { karyawanId: true, mapelId: true },
                  })
                : Promise.resolve([]),
            copyWaliKelas
                ? prisma.waliKelas.findMany({
                      where: { tahunAjaranId: source.id },
                      select: { karyawanId: true, kelasId: true },
                  })
                : Promise.resolve([]),
            prisma.waliKelas.findMany({
                where: { tahunAjaranId: target.id },
                select: { karyawanId: true, kelasId: true },
            }),
        ]);

        const kelasById = new Map(semuaKelas.map((k) => [k.id, k]));
        const penempatanDenganAksi = penempatan.map((p) => ({
            ...p,
            aksi: getKelasAksi(kelasById.get(p.kelasId)?.kodeKelas ?? "")
                .aksi,
        }));

        const waliTargetByGuru = new Map(
            waliTarget.map((w) => [w.karyawanId, w.kelasId])
        );

        for (const wali of daftarWali) {
            const kelasBaru = mappingInput[wali.kelasId];
            if (!kelasBaru) continue;

            const kelasLama = waliTargetByGuru.get(wali.karyawanId);
            if (kelasLama && kelasLama !== kelasBaru) {
                return NextResponse.json(
                    {
                        success: false,
                        message:
                            "Sebagian guru sudah menjadi wali kelas lain di tahun ajaran tujuan",
                    },
                    { status: 409 }
                );
            }
        }

        const ringkasan = await prisma.$transaction(async (tx) => {
            let siswaDipindahkan = 0;
            let siswaLulus = 0;

            for (const p of penempatanDenganAksi) {
                if (p.aksi === "LULUS") {
                    await tx.siswa.update({
                        where: { id: p.siswaId },
                        data: { status: "LULUS" },
                    });

                    if (p.siswa.userId) {
                        await tx.user.update({
                            where: { id: p.siswa.userId },
                            data: { status: "INACTIVE" },
                        });
                    }

                    siswaLulus += 1;
                    continue;
                }

                const kelasBaru = mappingInput[p.kelasId];
                if (!kelasBaru) continue;

                await tx.siswaKelas.upsert({
                    where: {
                        siswaId_tahunAjaranId: {
                            siswaId: p.siswaId,
                            tahunAjaranId: target.id,
                        },
                    },
                    update: { kelasId: kelasBaru },
                    create: {
                        siswaId: p.siswaId,
                        kelasId: kelasBaru,
                        tahunAjaranId: target.id,
                    },
                });
                siswaDipindahkan += 1;
            }

            for (const m of daftarMapel) {
                await tx.guruMapel.upsert({
                    where: {
                        karyawanId_mapelId_tahunAjaranId: {
                            karyawanId: m.karyawanId,
                            mapelId: m.mapelId,
                            tahunAjaranId: target.id,
                        },
                    },
                    update: {},
                    create: {
                        karyawanId: m.karyawanId,
                        mapelId: m.mapelId,
                        tahunAjaranId: target.id,
                    },
                });
            }

            let waliDipindahkan = 0;

            for (const w of daftarWali) {
                const kelasBaru = mappingInput[w.kelasId];
                if (!kelasBaru) continue;

                await tx.waliKelas.upsert({
                    where: {
                        kelasId_tahunAjaranId: {
                            kelasId: kelasBaru,
                            tahunAjaranId: target.id,
                        },
                    },
                    update: { karyawanId: w.karyawanId },
                    create: {
                        kelasId: kelasBaru,
                        karyawanId: w.karyawanId,
                        tahunAjaranId: target.id,
                    },
                });
                waliDipindahkan += 1;
            }

            await tx.tahunAjaran.updateMany({
                where: { id: { not: target.id } },
                data: { isActive: false },
            });
            await tx.tahunAjaran.update({
                where: { id: target.id },
                data: { isActive: true },
            });

            return {
                siswaDipindahkan,
                siswaLulus,
                mapelDisalin: daftarMapel.length,
                waliDipindahkan,
            };
        });

        await writeActivity({
            eventType: "Tahun Ajaran",
            description: `Promosi ${source.nama} ke ${target.nama}: ${ringkasan.siswaDipindahkan} siswa dipromosikan, ${ringkasan.siswaLulus} lulus, ${ringkasan.mapelDisalin} mapel, ${ringkasan.waliDipindahkan} wali kelas`,
        });

        return NextResponse.json({
            success: true,
            message: `Berhasil mempromosikan ke ${target.nama}`,
            data: ringkasan,
        });
    } catch (error) {
        console.error("POST /api/admin/tahunajaran/[id]/promote", error);
        return NextResponse.json(
            { success: false, message: "Gagal mempromosikan tahun ajaran" },
            { status: 500 }
        );
    }
}
