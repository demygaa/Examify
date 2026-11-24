import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { getActiveTahunAjaran, getKelasAksi } from "@/src/lib/tahun-ajaran";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
    try {
        const { id } = await params;
        const from = new URL(request.url).searchParams.get("from");

        const target = await prisma.tahunAjaran.findUnique({ where: { id } });
        const source = from
            ? await prisma.tahunAjaran.findUnique({ where: { id: from } })
            : await getActiveTahunAjaran();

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

        const [penempatan, semuaKelas, targetPenempatan, guruMapel, targetGuruMapel, waliKelas, targetWaliKelas] =
            await Promise.all([
                prisma.siswaKelas.findMany({
                    where: { tahunAjaranId: source.id },
                    include: { siswa: { include: { user: true } }, kelas: true },
                }),
                prisma.kelas.findMany({ orderBy: { kodeKelas: "asc" } }),
                prisma.siswaKelas.findMany({
                    where: { tahunAjaranId: target.id },
                    select: { siswaId: true },
                }),
                prisma.guruMapel.findMany({
                    where: { tahunAjaranId: source.id },
                    include: {
                        karyawan: { include: { user: true } },
                        mapel: true,
                    },
                }),
                prisma.guruMapel.findMany({
                    where: { tahunAjaranId: target.id },
                    select: { karyawanId: true, mapelId: true },
                }),
                prisma.waliKelas.findMany({
                    where: { tahunAjaranId: source.id },
                    include: { karyawan: { include: { user: true } }, kelas: true },
                }),
                prisma.waliKelas.findMany({
                    where: { tahunAjaranId: target.id },
                    select: { kelasId: true, karyawanId: true },
                }),
            ]);

        const kelasByKode = new Map(semuaKelas.map((k) => [k.kodeKelas, k]));
        const penempatanTarget = new Set(targetPenempatan.map((p) => p.siswaId));
        const mapelTarget = new Set(
            targetGuruMapel.map((m) => `${m.karyawanId}:${m.mapelId}`)
        );
        const waliTarget = new Set(
            targetWaliKelas.map((w) => `${w.kelasId}:${w.karyawanId}`)
        );

        const jumlahSiswaPerKelas = new Map<string, number>();
        for (const p of penempatan) {
            jumlahSiswaPerKelas.set(
                p.kelasId,
                (jumlahSiswaPerKelas.get(p.kelasId) ?? 0) + 1
            );
        }

        const warnings: string[] = [];
        const info: string[] = [];

        const kelasMapping = semuaKelas.map((kelas) => {
            const { targetKodeKelas, aksi } = getKelasAksi(kelas.kodeKelas);
            const kelasTujuan = targetKodeKelas
                ? kelasByKode.get(targetKodeKelas)
                : null;

            return {
                sourceKelasId: kelas.id,
                sourceKodeKelas: kelas.kodeKelas,
                targetKelasId: kelasTujuan?.id ?? null,
                targetKodeKelas: kelasTujuan?.kodeKelas ?? null,
                tersedia: Boolean(kelasTujuan),
                jumlahSiswa: jumlahSiswaPerKelas.get(kelas.id) ?? 0,
                aksi,
            };
        });

        for (const kelas of kelasMapping) {
            if (kelas.aksi === "LULUS") continue;

            if (!kelas.targetKelasId) {
                const pesan = `Kelas tujuan belum tersedia untuk ${kelas.sourceKodeKelas}`;
                if (!warnings.includes(pesan)) warnings.push(pesan);
            }
        }

        const siswa = penempatan.map((p) => {
            const { targetKodeKelas, aksi } = getKelasAksi(p.kelas.kodeKelas);
            const kelasTujuan = targetKodeKelas
                ? kelasByKode.get(targetKodeKelas)
                : null;

            const sudahAda = penempatanTarget.has(p.siswaId);
            if (sudahAda && aksi === "PROMOSI") {
                const pesan = `${p.siswa.user?.username ?? p.siswa.nis} sudah memiliki penempatan di ${target.nama}`;
                if (!warnings.includes(pesan)) warnings.push(pesan);
            }

            return {
                siswaId: p.siswaId,
                username: p.siswa.user?.username ?? p.siswa.nis,
                nis: p.siswa.nis,
                nama: p.siswa.nama,
                sourceKodeKelas: p.kelas.kodeKelas,
                targetKodeKelas: kelasTujuan?.kodeKelas ?? null,
                aksi,
                sudahAda,
            };
        });

        const jumlahLulus = siswa.filter((s) => s.aksi === "LULUS").length;
        if (jumlahLulus > 0) {
            info.push(
                `${jumlahLulus} siswa kelas XII akan lulus dan akunnya dinonaktifkan`
            );
        }

        const daftarMapel = guruMapel.map((m) => {
            const sudahAda = mapelTarget.has(`${m.karyawanId}:${m.mapelId}`);

            return {
                karyawanId: m.karyawanId,
                mapelId: m.mapelId,
                username: m.karyawan.user?.username ?? m.karyawan.nip ?? "",
                nip: m.karyawan.nip,
                nama: m.karyawan.nama,
                kodeMapel: m.mapel.kode,
                namaMapel: m.mapel.nama,
                sudahAda,
            };
        });

        const daftarWali = waliKelas.map((w) => {
            const { targetKodeKelas, aksi } = getKelasAksi(w.kelas.kodeKelas);
            const kelasTujuan = targetKodeKelas
                ? kelasByKode.get(targetKodeKelas)
                : null;
            const sudahAda = waliTarget.has(
                `${kelasTujuan?.id ?? ""}:${w.karyawanId}`
            );

            return {
                kelasId: w.kelasId,
                kodeKelas: w.kelas.kodeKelas,
                targetKelasId: kelasTujuan?.id ?? null,
                targetKodeKelas: kelasTujuan?.kodeKelas ?? null,
                aksi,
                karyawanId: w.karyawanId,
                username: w.karyawan.user?.username ?? w.karyawan.nip ?? "",
                nip: w.karyawan.nip,
                nama: w.karyawan.nama,
                sudahAda,
            };
        });

        for (const item of daftarWali) {
            if (item.aksi !== "LULUS" && !item.targetKelasId) {
                const pesan = `Wali kelas ${item.nama} tidak dipindahkan karena kelas ${item.kodeKelas} tidak memiliki kelas lanjutan`;
                if (!warnings.includes(pesan)) warnings.push(pesan);
            }
        }

        return NextResponse.json({
            success: true,
            data: {
                source: { id: source.id, nama: source.nama },
                target: { id: target.id, nama: target.nama },
                kelasMapping,
                siswa,
                guruMapel: daftarMapel,
                waliKelas: daftarWali,
                totalKelasTersedia: kelasMapping.filter(
                    (k) => k.aksi === "PROMOSI" && k.tersedia
                ).length,
                totalLulus: jumlahLulus,
                warnings,
                info,
                daftarKelas: semuaKelas.map((k) => ({
                    id: k.id,
                    kodeKelas: k.kodeKelas,
                })),
                totalKelas: semuaKelas.length,
            },
        });
    } catch (error) {
        console.error("GET /api/admin/tahunajaran/[id]/preview", error);
        return NextResponse.json(
            { success: false, message: "Gagal menyusun preview promosi" },
            { status: 500 }
        );
    }
}
