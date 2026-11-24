import HeaderGuru from "@/src/components/guru/HeaderGuru";
import ExamPageCard from "@/src/components/guru/ujian/StatisticCardExam";
import UjianContent from "@/src/components/guru/ujian/UjianContent";
import { prisma } from "@/src/lib/prisma";
import { getGuruProfile } from "@/src/lib/session";
import {
    bankSoalKeUjianKartu,
    jalankanTransisiUjianOtomatis,
    ujianKartuInclude,
} from "@/src/lib/status-ujian";
import { STATUS_UJIAN_TAMPIL } from "@/src/lib/ujian-types";

export default async function ExamPage() {
    const profile = await getGuruProfile();

    if (profile) {
        await jalankanTransisiUjianOtomatis(profile.karyawanId);
    }

    const data = profile
        ? await prisma.bankSoal.findMany({
              where: {
                  pembuatId: profile.karyawanId,
                  deletedAt: null,
                  status: { in: STATUS_UJIAN_TAMPIL },
              },
              include: ujianKartuInclude,
              orderBy: [{ status: "asc" }, { mulaiAt: "asc" }],
          })
        : [];

    const exams = data.map(bankSoalKeUjianKartu);
    const siapCount = exams.filter((item) => item.status === "SIAP").length;
    const berlangsungCount = exams.filter(
        (item) => item.status === "BERLANGSUNG"
    ).length;
    const tanpaJadwalCount = exams.filter((item) => !item.mulaiAt || !item.selesaiAt).length;
    const pesertaAktif = exams.reduce(
        (total, item) => total + item.pesertaAktif,
        0
    );

    return (
        <div className="flex flex-col">
            <HeaderGuru
                title="Ujian"
                description="Kelola status dan jadwal ujian yang telah Anda buat."
            />

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-[12px] sm:gap-[20px] w-full mt-[20px]">
                <ExamPageCard title="Total Ujian" value={String(exams.length)} />
                <ExamPageCard title="Siap" value={String(siapCount)} />
                <ExamPageCard title="Berlangsung" value={String(berlangsungCount)} />
                <ExamPageCard title="Peserta Aktif" value={String(pesertaAktif)} />
                <ExamPageCard title="Belum Dijadwalkan" value={String(tanpaJadwalCount)} />
            </div>

            <UjianContent initialExams={exams} />
        </div>
    );
}
