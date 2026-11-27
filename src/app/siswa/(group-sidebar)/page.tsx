import DashboardHeader from "@/src/components/siswa/dashboard/DashboardHeader";
import StatisticCard from "@/src/components/siswa/dashboard/StatisticCard";
import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import AlertCard from "@/src/components/siswa/dashboard/AlertCard";
import ActivityCard from "@/src/components/siswa/dashboard/ActivityCard";
import ExamifyCard from "@/src/components/siswa/ujian/ExamifyCard";
import {
    getAktivitasSiswa,
    getDashboardStatistikSiswa,
} from "@/src/lib/dashboard-siswa-server";
import { getSiswaProfile } from "@/src/lib/session";
import { getUjianBerlangsungSiswa } from "@/src/lib/siswa-ujian";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";

export default async function SiswaDashboard() {
    const profile = await getSiswaProfile();

    await jalankanTransisiUjianOtomatis();

    const [exams, statistik, aktivitas] = await Promise.all([
        getUjianBerlangsungSiswa(profile, {
            batas: 2,
            urutan: "mulai",
        }),
        getDashboardStatistikSiswa(profile),
        getAktivitasSiswa(profile),
    ]);

    return (
        <div className="text-black">
            <DashboardHeader
                nama={profile?.nama ?? "Siswa"}
                kelas={profile?.kelasNama ?? null}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-5">
                <StatisticCard
                    title="Ujian Tersedia"
                    value={statistik.tersedia}
                    icon={ClipboardCheck}
                    className="text-blue-700 bg-blue-50"
                />

                <StatisticCard
                    title="Dikerjakan"
                    value={statistik.dikerjakan}
                    icon={ClipboardCheck}
                />

                <StatisticCard
                    title="Belum Dikerjakan"
                    value={statistik.belumDikerjakan}
                    icon={ClipboardCheck}
                />
            </div>

            <div className="flex flex-col lg:flex-row mt-6 lg:mt-[30px] gap-6">
                <div className="flex flex-col w-full lg:w-[75%]">
                    <div className="flex w-full justify-between items-center">
                        <p className="font-bold text-lg lg:text-[20px]">
                            Daftar Ujian Berlangsung
                        </p>
                        <Link
                            href="/siswa/ujian"
                            className="text-blue-700 text-sm lg:text-[15px] font-semibold"
                        >
                            Lihat Semua
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        {exams.length === 0 ? (
                            <p className="col-span-full mt-4 text-sm text-slate-500 lg:mt-[30px]">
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
                    <AlertCard />
                </div>

                <div className="w-full lg:w-auto">
                    <ActivityCard activities={aktivitas} />
                </div>
            </div>
        </div>
    );
}