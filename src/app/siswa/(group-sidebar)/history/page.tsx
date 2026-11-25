import HeaderHistory from "@/src/components/siswa/history/HeaderHistory";
import StatisticHistory from "@/src/components/siswa/history/StatisticHistory";
import React from "react";
import { CheckCircle, ChartBar } from "lucide-react";
import ExamHistoryFilter from "@/src/components/siswa/history/ExamHistoryFilter";
import Link from "next/link";
import ExamHistoryTable from "@/src/components/siswa/history/TabelResult";
import { getSiswaProfile } from "@/src/lib/session";

export default async function HistoryPage() {
    const profile = await getSiswaProfile();

    const exams = [
        {
            id: 1,
            judul: "Kuis Teks Eksposisi",
            mapel: "Bahasa Indonesia",
            tanggal: "12 Okt 2023",
            status: "Sudah",
        },
        {
            id: 2,
            judul: "UTS Matematika Dasar",
            mapel: "Matematika",
            tanggal: "08 Okt 2023",
            status: "Sudah",
        },
        {
            id: 3,
            judul: "Latihan Biologi Sel",
            mapel: "Sains",
            tanggal: "25 Sep 2023",
            status: "Sudah",
        },
        {
            id: 4,
            judul: "Latihan Biologi Sel",
            mapel: "Sains",
            tanggal: "25 Sep 2023",
            status: "Sudah",
        },
        {
            id: 5,
            judul: "Latihan Biologi Sel",
            mapel: "Sains",
            tanggal: "25 Sep 2023",
            status: "Sudah",
        },
        {
            id: 6,
            judul: "Latihan Biologi Sel",
            mapel: "Sains",
            tanggal: "25 Sep 2023",
            status: "Sudah",
        },
    ];
    return (
        <div>
            <HeaderHistory
                nama={profile?.nama ?? "Siswa"}
                kelas={profile?.kelasNama ?? null}
            />
            <div className="flex flex-col sm:flex-row w-full gap-4 sm:gap-5 lg:gap-[30px]">
                <StatisticHistory
                    title="Total Ujian Selesai"
                    value="12"
                    icon={CheckCircle}
                />

                <Link href={"/siswa/history/notdone"} className="w-full sm:w-auto">
                    <StatisticHistory
                        title="Belum Dikerjakan"
                        value="12"
                        icon={ChartBar}
                        className="border-blue-700"
                    />
                </Link>
            </div>
            <ExamHistoryTable exams={exams} />
        </div>
    );
}