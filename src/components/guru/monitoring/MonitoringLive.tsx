"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
    CheckCircle2,
    FileEdit,
    PlayCircle,
    Users,
} from "lucide-react";
import SearchCard from "@/src/components/guru/banksoal/Search";
import CardMonitor from "@/src/components/guru/monitoring/CardMonitoring";
import MonitoringStatisticCard from "@/src/components/guru/monitoring/StatisticCardMonitoring";
import {
    MONITORING_POLL_MS,
    formatDurasi,
    formatJam,
    type MonitoringListData,
} from "@/src/lib/monitoring";

type Props = {
    initialData: MonitoringListData;
};

export default function MonitoringLive({ initialData }: Props) {
    const [data, setData] = useState(initialData);
    const [q, setQ] = useState("");
    const [filter, setFilter] = useState("");
    const [error, setError] = useState<string | null>(null);
    const requestIdRef = useRef(0);
    const filterRef = useRef(filter);

    const muat = useCallback(async (kataKunci: string) => {
        const idPermintaan = ++requestIdRef.current;

        try {
            const response = await fetch(
                `/api/guru/monitoring?q=${encodeURIComponent(kataKunci)}`,
                { cache: "no-store" }
            );
            const hasil = (await response.json()) as {
                success?: boolean;
                message?: string;
                data?: MonitoringListData;
            };

            if (!response.ok || !hasil.success || !hasil.data) {
                throw new Error(hasil.message ?? "Gagal memuat data monitoring");
            }

            if (idPermintaan !== requestIdRef.current) return;
            setData(hasil.data);
            setError(null);
        } catch (err) {
            if (idPermintaan !== requestIdRef.current) return;
            setError(err instanceof Error ? err.message : "Gagal memuat data");
        }
    }, []);

    useEffect(() => {
        const penunda = window.setTimeout(() => setFilter(q), 300);
        return () => window.clearTimeout(penunda);
    }, [q]);

    useEffect(() => {
        if (filterRef.current === filter) return;

        filterRef.current = filter;
        const penunda = window.setTimeout(() => void muat(filter), 0);
        return () => window.clearTimeout(penunda);
    }, [filter, muat]);

    useEffect(() => {
        const interval = window.setInterval(() => {
            void muat(filterRef.current);
        }, MONITORING_POLL_MS);

        return () => window.clearInterval(interval);
    }, [muat]);

    return (
        <div>
            <div className="mt-4 sm:mt-[20px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-[20px] w-full">
                <MonitoringStatisticCard
                    title="Ujian Aktif"
                    icon={PlayCircle}
                    value={String(data.ringkasan.ujianAktif)}
                    className="bg-green-100 text-green-700 p-2 rounded-full"
                />
                <MonitoringStatisticCard
                    title="Total Peserta Ujian"
                    icon={Users}
                    value={String(data.ringkasan.totalPeserta)}
                    className="bg-blue-100 text-blue-700 p-2 rounded-full"
                />
                <MonitoringStatisticCard
                    title="Sedang Mengerjakan"
                    icon={FileEdit}
                    value={String(data.ringkasan.sedangMengerjakan)}
                    className="bg-orange-100 text-orange-700 p-2 rounded-full"
                />
                <MonitoringStatisticCard
                    title="Siswa Selesai"
                    icon={CheckCircle2}
                    value={String(data.ringkasan.siswaSelesai)}
                    className="bg-blue-100 text-blue-700 p-2 rounded-full"
                />
            </div>

            <div className="mt-4 sm:mt-[20px]">
                <SearchCard q={q} onQChange={setQ} />
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                    Data diperbarui otomatis setiap {MONITORING_POLL_MS / 1000} detik
                    · {formatJam(data.serverTime)} WIB
                </span>
                {error && <span className="text-red-600">{error}</span>}
            </div>

            <div className="mt-4 sm:mt-[20px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-[20px]">
                {data.ujian.map((ujian) => (
                    <CardMonitor
                        key={ujian.id}
                        id={ujian.id}
                        mapel={ujian.mapel}
                        judul={ujian.judul}
                        kelas={ujian.kelas}
                        soal={String(ujian.jumlahSoal)}
                        durasi={formatDurasi(ujian.durasiMenit)}
                        tanggal={ujian.tanggal}
                        progress={ujian.progress}
                        mengerjakan={ujian.mengerjakan}
                        selesai={ujian.selesai}
                        belumMasuk={ujian.belumMasuk}
                    />
                ))}
            </div>

            {data.ujian.length === 0 && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    {filter
                        ? "Tidak ada ujian berlangsung yang cocok dengan pencarian."
                        : "Belum ada ujian yang sedang berlangsung."}
                </div>
            )}
        </div>
    );
}
