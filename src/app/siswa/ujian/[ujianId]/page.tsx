import { redirect } from "next/navigation";
import JoinHeader from "@/src/components/siswa/ujian/joinexam/HeaderJoin";
import JoinExamForm from "@/src/components/siswa/ujian/joinexam/JoinExamForm";
import { prisma } from "@/src/lib/prisma";
import { getSiswaProfile } from "@/src/lib/session";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";

type RouteContext = {
    params: Promise<{ ujianId: string }>;
};

function formatJadwal(mulai: Date | null, selesai: Date | null) {
    if (!mulai || !selesai) return "-";

    const options: Intl.DateTimeFormatOptions = {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    };

    return `${mulai.toLocaleString("id-ID", options)} - ${selesai.toLocaleString("id-ID", options)}`;
}

export default async function JoinExam({ params }: RouteContext) {
    const profile = await getSiswaProfile();

    if (!profile) {
        redirect("/");
    }

    await jalankanTransisiUjianOtomatis();

    const { ujianId } = await params;
    const ujian = await prisma.bankSoal.findFirst({
        where: {
            id: ujianId,
            deletedAt: null,
            status: "BERLANGSUNG",
            selesaiAt: { gt: new Date() },
            OR: [
                { semuaKelas: true },
                {
                    targetKelas: {
                        some: { kelasId: { in: profile.kelasIds } },
                    },
                },
            ],
        },
        include: {
            mapel: true,
            tahunAjaran: true,
            targetKelas: { include: { kelas: true } },
            _count: { select: { soal: true } },
        },
    });

    if (!ujian) {
        redirect("/siswa/ujian?error=ujian-tidak-aktif");
    }

    const peserta = await prisma.pesertaUjian.findUnique({
        where: {
            bankSoalId_siswaId: {
                bankSoalId: ujian.id,
                siswaId: profile.siswaId,
            },
        },
        select: { status: true },
    });

    if (peserta?.status === "SELESAI") {
        redirect("/siswa/ujian?error=ujian-selesai");
    }

    const kelasTarget = ujian.semuaKelas
        ? "Semua Kelas"
        : ujian.targetKelas.map((item) => item.kelas.kodeKelas).join(", ");

    const keterangan = [
        ujian.tahunAjaran.nama,
        ujian.semester === "GANJIL" ? "Semester Ganjil" : "Semester Genap",
    ].join(" · ");

    return (
        <div className="bg-[#F0F1FD] min-h-screen w-full pb-8">
            <JoinHeader
                nama={profile.nama}
                kelas={profile.kelasNama}
            />

            <div className="flex flex-col items-center px-4">
                <div className="text-black">
                    <p className="text-center text-lg sm:text-[20px] font-bold">
                        Konfirmasi Pelaksanaan Ujian
                    </p>
                    <p className="text-slate-600 text-sm sm:text-base text-center mt-1">
                        Harap periksa kembali detail ujian dan baca peraturan dengan
                        seksama sebelum memulai.
                    </p>
                </div>
                <JoinExamForm
                    ujianId={ujian.id}
                    judul={ujian.judul}
                    deskripsi={ujian.deskripsi}
                    mapel={ujian.mapel.nama}
                    jadwal={formatJadwal(ujian.mulaiAt, ujian.selesaiAt)}
                    jumlahSoal={ujian._count.soal}
                    durasiMenit={ujian.durasiMenit}
                    kelas={kelasTarget}
                    keterangan={keterangan}
                />
            </div>
        </div>
    );
}
