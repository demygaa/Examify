import Link from "next/link";
import { notFound } from "next/navigation";
import CardExamLive from "@/src/components/guru/dashboard/CardExamLive";
import TabelDraft from "@/src/components/guru/dashboard/TabelDraft";
import FastAction from "@/src/components/guru/dashboard/FastAction";
import StatisticCardGuru from "@/src/components/guru/dashboard/StatisticCardGuru";
import HeaderGuru from "@/src/components/guru/HeaderGuru";
import AkunGuruCard from "@/src/components/guru/dashboard/AkunGuruCard";
import { Calendar, Notebook, User } from "lucide-react";
import TabelUjian from "@/src/components/guru/dashboard/TabelUjian";
import {
    getDashboardDraft,
    getDashboardJadwal,
    getDashboardStatistik,
    getDashboardUjianBerlangsung,
} from "@/src/lib/dashboard-guru-server";
import { getGuruProfile } from "@/src/lib/session";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";

export default async function GuruDashboard() {
    const profile = await getGuruProfile();

    if (!profile) notFound();

    await jalankanTransisiUjianOtomatis(profile.karyawanId);

    const [jadwal, draft, statistik, ujianBerlangsung] = await Promise.all([
        getDashboardJadwal(profile),
        getDashboardDraft(profile),
        getDashboardStatistik(profile),
        getDashboardUjianBerlangsung(profile),
    ]);



    return (
        <div>
            <HeaderGuru
                title="Selamat datang"
                description="Kelola data ujian dan soal anda"
                showProfile={false}
            />
            <AkunGuruCard />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mt-4 lg:mt-[20px]">
                <StatisticCardGuru
                    icon={Notebook}
                    status={`${statistik.ujianAktif} sedang aktif`}
                    title="Ujian Saya"
                    value={String(statistik.totalUjian)}
                    style={{
                        backgroundColor: "#FFF7ED",
                        color: "#EA580C"
                    }}
                />
                <StatisticCardGuru
                    icon={User}
                    status={`${statistik.pesertaAktifHariIni} aktif hari ini`}
                    title="Total Peserta Ujian Saya"
                    value={String(statistik.totalPeserta)}
                    style={{
                        backgroundColor: "#ECFDF5",
                        color: "#059669"
                    }}
                />
                <StatisticCardGuru
                    icon={Calendar}
                    status={`${statistik.ujianAkanDimulai} akan dimulai`}
                    title="Ujian Saya Hari Ini"
                    value={String(statistik.ujianHariIni)}
                    style={{
                        backgroundColor: "#EEF2FF",
                        color: "#4F46E5"
                    }}
                />
            </div>
            
            <div className="flex flex-col lg:flex-row w-full gap-4 lg:gap-[20px] mt-4 lg:mt-[20px]">
                <div className="w-full lg:flex-1">
                    {ujianBerlangsung.length > 0 ? (
                        ujianBerlangsung.map((ujian) => (
                            <CardExamLive
                                key={ujian.id}
                                status="BERLANGSUNG"
                                judul={ujian.judul}
                                kelas={ujian.kelas}
                                progres={ujian.progres}
                                timer={ujian.timer}
                                peserta={ujian.peserta}
                            />
                        ))
                    ) : (
                        <p className="mb-[20px] text-sm text-slate-500">
                            Belum ada ujian yang sedang berlangsung.{" "}
                            <Link
                                className="font-semibold text-blue-700 hover:underline"
                                href="/guru/ujian"
                            >
                                Kelola ujian
                            </Link>
                        </p>
                    )}
                    <div className="mb-[20px]">
                        <TabelDraft draft={draft} />
                    </div>

                    <TabelUjian ujian={jadwal} />

                </div>
                <div className="w-full lg:w-[400px] shrink-0">
                    <p className="text-black font-semibold text-sm sm:text-base">Aksi cepat</p>
                    <FastAction />
                </div>
            </div>
        </div>
    );
}