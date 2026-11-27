import HeaderUjian from "@/src/components/siswa/ujian/HeaderUjian";
import FilterTimeNav from "@/src/components/siswa/ujian/FilterTimeNav";
import ExamPresent from "@/src/components/siswa/ujian/ExamPresent";
import ExamToday from "@/src/components/siswa/ujian/ExamToday";
import ExamifyCard from "@/src/components/siswa/ujian/ExamifyCard";
import FinishBook from "@/src/components/siswa/ujian/FinishBook";
import { getDashboardStatistikSiswa } from "@/src/lib/dashboard-siswa-server";
import { persentase } from "@/src/lib/monitoring";
import { getSiswaProfile } from "@/src/lib/session";
import {
    getUjianSiswa,
    type StatusFilterUjianSiswa,
} from "@/src/lib/siswa-ujian";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";

type RouteProps = {
    searchParams: Promise<{
        error?: string;
        selesai?: string;
        status?: string;
    }>;
};

export default async function UjianPage({ searchParams }: RouteProps) {
    const profile = await getSiswaProfile();
    const { error, selesai, status } = await searchParams;

    await jalankanTransisiUjianOtomatis();

    const statusFilter: StatusFilterUjianSiswa =
        status === "ongoing" || status === "upcoming" ? status : "all";

    const [exams, statistik] = await Promise.all([
        getUjianSiswa(profile, { status: statusFilter }),
        getDashboardStatistikSiswa(profile),
    ]);
    const kehadiran = `${persentase(statistik.dikerjakan, statistik.tersedia)}%`;

    return (
        <div>
            <HeaderUjian
                nama={profile?.nama ?? "Siswa"}
                kelas={profile?.kelasNama ?? null}
            />
            {error === "ujian-tidak-aktif" && (
                <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                    Ujian tidak aktif atau waktu pengerjaan sudah habis.
                </p>
            )}
            {error === "ujian-selesai" && (
                <p className="mb-4 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-700">
                    Anda telah menyelesaikan ujian ini.
                </p>
            )}
            {selesai === "1" && (
                <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    Ujian selesai. Terima kasih telah mengerjakan dengan jujur.
                </p>
            )}
            <div className="flex justify-start sm:justify-end mb-4">
                <FilterTimeNav
                    error={error}
                    selesai={selesai}
                    value={statusFilter}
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
                        time={exams[0]?.schedule ?? "-"}
                    />
                </div>
                <div className="flex w-full lg:w-1/2">
                    <ExamPresent present={kehadiran} />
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
                            jumlahSoal={exam.jumlahSoal}
                        />
                    ))
                )}
            </div>
            {exams.length === 0 && <FinishBook />}
        </div>
    );
}
