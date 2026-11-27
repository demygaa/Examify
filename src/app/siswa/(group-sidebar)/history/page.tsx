import HeaderHistory from "@/src/components/siswa/history/HeaderHistory";
import StatisticHistory from "@/src/components/siswa/history/StatisticHistory";
import React from "react";
import { CheckCircle, ChartBar } from "lucide-react";
import Link from "next/link";
import ExamHistoryTable from "@/src/components/siswa/history/TabelResult";
import { getDashboardStatistikSiswa } from "@/src/lib/dashboard-siswa-server";
import {
    getMapelRiwayatSiswa,
    getRiwayatUjianSiswa,
} from "@/src/lib/riwayat-siswa-server";
import { getSiswaProfile } from "@/src/lib/session";

export default async function HistoryPage() {
    const profile = await getSiswaProfile();

    const [exams, statistik, mapelOptions] = await Promise.all([
        getRiwayatUjianSiswa(profile),
        getDashboardStatistikSiswa(profile),
        getMapelRiwayatSiswa(profile),
    ]);
    return (
        <div>
            <HeaderHistory
                nama={profile?.nama ?? "Siswa"}
                kelas={profile?.kelasNama ?? null}
            />
            <div className="flex flex-col sm:flex-row w-full gap-4 sm:gap-5 lg:gap-[30px]">
                <StatisticHistory
                    title="Total Ujian Selesai"
                    value={statistik.dikerjakan}
                    icon={CheckCircle}
                />

                <Link href={"/siswa/history/notdone"} className="w-full sm:w-auto">
                    <StatisticHistory
                        title="Belum Dikerjakan"
                        value={statistik.belumDikerjakan}
                        icon={ChartBar}
                        className="border-blue-700"
                    />
                </Link>
            </div>
            <ExamHistoryTable exams={exams} mapelOptions={mapelOptions} />
        </div>
    );
}