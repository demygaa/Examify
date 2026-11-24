import HeaderUjian from "@/src/components/siswa/ujian/HeaderUjian";
import FilterTime from "@/src/components/siswa/ujian/FilterTime";
import ExamPresent from "@/src/components/siswa/ujian/ExamPresent";
import ExamToday from "@/src/components/siswa/ujian/ExamToday";
import ExamifyCard from "@/src/components/siswa/ujian/ExamifyCard";
import FinishBook from "@/src/components/siswa/ujian/FinishBook";
import { prisma } from "@/src/lib/prisma";
import { getSiswaProfile } from "@/src/lib/session";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";

type RouteProps = {
    searchParams: Promise<{ error?: string }>;
};

function formatJam(value: Date) {
    return value.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default async function UjianPage({ searchParams }: RouteProps) {
    const profile = await getSiswaProfile();
    const { error } = await searchParams;

    await jalankanTransisiUjianOtomatis();

    const data = profile
        ? await prisma.bankSoal.findMany({
              where: {
                  deletedAt: null,
                  status: "BERLANGSUNG",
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
                  targetKelas: { include: { kelas: true } },
                  _count: { select: { soal: true } },
              },
              orderBy: { selesaiAt: "asc" },
          })
        : [];

    const exams = data.map((item) => ({
        id: item.id,
        status: "BERLANGSUNG" as const,
        mapel: item.mapel.nama,
        judul: item.judul,
        kelas: item.semuaKelas
            ? "Semua Kelas"
            : item.targetKelas.map((target) => target.kelas.kodeKelas).join(", "),
        timer: `${item.durasiMenit} Menit`,
        schedule:
            item.mulaiAt && item.selesaiAt
                ? `${formatJam(item.mulaiAt)} - ${formatJam(item.selesaiAt)}`
                : "-",
        jumlahSoal: item._count.soal,
    }));

    return (
        <div>
            <HeaderUjian />
            {error === "ujian-tidak-aktif" && (
                <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                    Ujian tidak aktif atau waktu pengerjaan sudah habis.
                </p>
            )}
            <div className="flex justify-start sm:justify-end mb-4">
                <FilterTime
                    options={[
                        {
                            label: "Semua",
                            value: "all",
                        },
                        {
                            label: "Berlangsung",
                            value: "ongoing",
                        },
                        {
                            label: "Mendatang",
                            value: "upcoming",
                        },
                    ]}
                />
            </div>
            <div className="flex flex-col lg:flex-row gap-4 lg:gap-[20px] w-full">
                <div className="flex w-full lg:w-1/2">
                    <ExamToday
                        title="UJIAN HARI INI"
                        jumlah={exams.length}
                        nextMapel={exams[0]?.mapel ?? "-"}
                        time="Hari ini"
                    />
                </div>
                <div className="flex w-full lg:w-1/2">
                    <ExamPresent present="100%" />
                </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4 mt-4">
                {exams.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        Belum ada ujian yang sedang berlangsung.
                    </p>
                ) : (
                    exams.map((exam) => (
                        <ExamifyCard
                            key={exam.id}
                            id={exam.id}
                            status={exam.status}
                            mapel={exam.mapel}
                            judul={exam.judul}
                            kelas={exam.kelas}
                            timer={exam.timer}
                            schedule={exam.schedule}
                        />
                    ))
                )}
            </div>
            <FinishBook />
        </div>
    );
}
