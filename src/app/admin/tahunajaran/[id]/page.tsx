import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarRange } from "lucide-react";
import HeaderAdmmin from "@/src/components/admin/HeaderAdmin";
import TahunAjaranDetailTable, {
    DetailGuru,
    DetailSiswa,
} from "@/src/components/admin/tahunajaran/TahunAjaranDetailTable";
import { prisma } from "@/src/lib/prisma";

type PageProps = { params: Promise<{ id: string }> };

export default async function TahunAjaranDetailPage({ params }: PageProps) {
    const { id } = await params;

    const tahunAjaran = await prisma.tahunAjaran.findUnique({ where: { id } });
    if (!tahunAjaran) notFound();

    const [penempatan, guruMapel, waliKelas] = await Promise.all([
        prisma.siswaKelas.findMany({
            where: { tahunAjaranId: id },
            include: { siswa: { include: { user: true } }, kelas: true },
        }),
        prisma.guruMapel.findMany({
            where: { tahunAjaranId: id },
            include: {
                karyawan: { include: { user: true } },
                mapel: true,
            },
        }),
        prisma.waliKelas.findMany({
            where: { tahunAjaranId: id },
            include: { kelas: true },
        }),
    ]);

    const siswaMap = new Map<string, DetailSiswa>();
    for (const p of penempatan) {
        siswaMap.set(p.siswaId, {
            siswaId: p.siswaId,
            username: p.siswa.user?.username ?? p.siswa.nis,
            nis: p.siswa.nis,
            nama: p.siswa.nama,
            kodeKelas: p.kelas.kodeKelas,
            status: p.siswa.status,
        });
    }

    const guruMap = new Map<string, DetailGuru>();
    for (const m of guruMapel) {
        const guru =
            guruMap.get(m.karyawanId) ??
            ({
                karyawanId: m.karyawanId,
                username: m.karyawan.user?.username ?? m.karyawan.nip ?? "",
                nip: m.karyawan.nip,
                nama: m.karyawan.nama,
                mapel: [],
                waliKelas: [],
            } satisfies DetailGuru);

        guru.mapel.push({ kode: m.mapel.kode, nama: m.mapel.nama });
        guruMap.set(m.karyawanId, guru);
    }

    for (const w of waliKelas) {
        const guru =
            guruMap.get(w.karyawanId) ??
            ({
                karyawanId: w.karyawanId,
                username: w.karyawanId,
                nip: null,
                nama: "-",
                mapel: [],
                waliKelas: [],
            } satisfies DetailGuru);

        guru.waliKelas.push(w.kelas.kodeKelas);
        guruMap.set(w.karyawanId, guru);
    }

    return (
        <div className="w-full min-w-0">
            <Link
                href="/admin/tahunajaran"
                className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700"
            >
                <ArrowLeft size={16} />
                Kembali ke Kelola Tahun Ajaran
            </Link>

            <HeaderAdmmin
                title={`Detail ${tahunAjaran.nama}`}
                sec="Riwayat akun siswa dan guru pada tahun ajaran ini"
            />

            <div className="mt-[20px] grid grid-cols-1 gap-[12px] sm:grid-cols-3">
                <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-slate-500">
                        <CalendarRange size={18} />
                        <p className="text-xs font-semibold">STATUS</p>
                    </div>
                    <p className="mt-2 text-xl font-semibold">
                        {tahunAjaran.isActive ? "AKTIF" : "NONAKTIF"}
                    </p>
                </div>
                <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
                    <p className="text-xs font-semibold text-slate-500">
                        TOTAL SISWA
                    </p>
                    <p className="mt-2 text-xl font-semibold">
                        {siswaMap.size}
                    </p>
                </div>
                <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
                    <p className="text-xs font-semibold text-slate-500">
                        TOTAL GURU
                    </p>
                    <p className="mt-2 text-xl font-semibold">
                        {guruMap.size}
                    </p>
                </div>
            </div>

            <div className="mt-[20px]">
                <TahunAjaranDetailTable
                    siswa={Array.from(siswaMap.values())}
                    guru={Array.from(guruMap.values())}
                />
            </div>
        </div>
    );
}
