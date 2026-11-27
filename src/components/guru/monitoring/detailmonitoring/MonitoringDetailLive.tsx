"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import CardDetaiTitle from "@/src/components/guru/monitoring/detailmonitoring/CardDetailTitle";
import FastActionMon from "@/src/components/guru/monitoring/detailmonitoring/FastActionMon";
import HeaderTableMon from "@/src/components/guru/monitoring/detailmonitoring/HeadertableMon";
import PengumumanModal from "@/src/components/guru/monitoring/detailmonitoring/PengumumanModal";
import RecentReports from "@/src/components/guru/monitoring/detailmonitoring/RecentReports";
import CardStatisticMonitoring from "@/src/components/guru/monitoring/detailmonitoring/StatisticCard";
import TableMon from "@/src/components/guru/monitoring/detailmonitoring/TableMon";
import {
    MONITORING_POLL_MS,
    formatJam,
    type MonitoringDetailData,
} from "@/src/lib/monitoring";
import { PENGUMUMAN_MAKSIMAL } from "@/src/lib/pengumuman";

type Props = {
    ujianId: string;
    initialData: MonitoringDetailData;
};

export default function MonitoringDetailLive({ ujianId, initialData }: Props) {
    const [data, setData] = useState(initialData);
    const [sedangMuat, setSedangMuat] = useState(false);
    const [sedangMenyetop, setSedangMenyetop] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [bukaPengumuman, setBukaPengumuman] = useState(false);
    const [isiPengumuman, setIsiPengumuman] = useState("");
    const [sedangMengirimPengumuman, setSedangMengirimPengumuman] =
        useState(false);
    const [pesanPengumuman, setPesanPengumuman] = useState<string | null>(null);
    const [sedangMengunduh, setSedangMengunduh] = useState(false);
    const requestIdRef = useRef(0);

    const muat = useCallback(async () => {
        const idPermintaan = ++requestIdRef.current;
        setSedangMuat(true);

        try {
            const response = await fetch(
                `/api/guru/monitoring/${ujianId}`,
                { cache: "no-store" }
            );
            const hasil = (await response.json()) as {
                success?: boolean;
                message?: string;
                data?: MonitoringDetailData;
            };

            if (!response.ok || !hasil.success || !hasil.data) {
                throw new Error(hasil.message ?? "Gagal memuat data peserta");
            }

            if (idPermintaan !== requestIdRef.current) return;
            setData(hasil.data);
            setError(null);
        } catch (err) {
            if (idPermintaan !== requestIdRef.current) return;
            setError(err instanceof Error ? err.message : "Gagal memuat data");
        } finally {
            if (idPermintaan === requestIdRef.current) setSedangMuat(false);
        }
    }, [ujianId]);

    useEffect(() => {
        const interval = window.setInterval(() => {
            void muat();
        }, MONITORING_POLL_MS);

        return () => window.clearInterval(interval);
    }, [muat]);

    const hentikanUjian = useCallback(async () => {
        const setuju = window.confirm(
            "Hentikan ujian ini? Peserta yang masih mengerjakan akan ditutup."
        );
        if (!setuju) return;

        setSedangMenyetop(true);
        setError(null);

        try {
            const response = await fetch(
                `/api/guru/ujian/${ujianId}/hentikan`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ alasan: "DITUTUP_GURU" }),
                }
            );
            const hasil = (await response.json()) as {
                success?: boolean;
                message?: string;
            };

            if (!response.ok || !hasil.success) {
                throw new Error(hasil.message ?? "Gagal menghentikan ujian");
            }

            await muat();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Gagal menghentikan ujian"
            );
        } finally {
            setSedangMenyetop(false);
        }
    }, [muat, ujianId]);

    const bukaModalPengumuman = useCallback(() => {
        setIsiPengumuman("");
        setPesanPengumuman(null);
        setBukaPengumuman(true);
    }, []);

    const tutupModalPengumuman = useCallback(() => {
        setBukaPengumuman(false);
    }, []);

    const kirimPengumuman = useCallback(async () => {
        const isi = isiPengumuman.trim();

        if (!isi) {
            setPesanPengumuman("Isi pengumuman wajib diisi");
            return;
        }

        if (isi.length > PENGUMUMAN_MAKSIMAL) {
            setPesanPengumuman(
                `Pengumuman maksimal ${PENGUMUMAN_MAKSIMAL} karakter`
            );
            return;
        }

        setSedangMengirimPengumuman(true);
        setPesanPengumuman(null);

        try {
            const response = await fetch(
                `/api/guru/ujian/${ujianId}/pengumuman`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ isi }),
                }
            );
            const hasil = (await response.json().catch(() => ({}))) as {
                success?: boolean;
                message?: string;
            };

            if (!response.ok || !hasil.success) {
                throw new Error(
                    hasil.message ?? "Gagal mengirim pengumuman"
                );
            }

            setBukaPengumuman(false);
            setIsiPengumuman("");
            await muat();
        } catch (err) {
            setPesanPengumuman(
                err instanceof Error
                    ? err.message
                    : "Gagal mengirim pengumuman"
            );
        } finally {
            setSedangMengirimPengumuman(false);
        }
    }, [isiPengumuman, muat, ujianId]);

    const unduhLaporan = useCallback(async () => {
        setSedangMengunduh(true);
        setError(null);

        try {
            const response = await fetch(
                `/api/guru/ujian/${ujianId}/laporan-pelanggaran`,
                { cache: "no-store" }
            );

            if (!response.ok) {
                const hasil = (await response.json().catch(() => ({}))) as {
                    message?: string;
                };
                throw new Error(hasil.message ?? "Gagal mengunduh laporan");
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const namaFile =
                response.headers
                    .get("content-disposition")
                    ?.match(/filename="([^"]+)"/)?.[1] ??
                `laporan-pelanggaran-${ujianId}.pdf`;
            const tautan = document.createElement("a");

            tautan.href = url;
            tautan.download = namaFile;
            document.body.appendChild(tautan);
            tautan.click();
            tautan.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 0);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Gagal mengunduh laporan"
            );
        } finally {
            setSedangMengunduh(false);
        }
    }, [ujianId]);

    return (
        <div>
            <CardDetaiTitle
                title={data.ujian.judul}
                kelas={data.ujian.kelas}
                soal={String(data.ujian.jumlahSoal)}
                status={data.ujian.status}
            />

            <div className="flex flex-col lg:flex-row gap-[20px] mt-[20px]">
                <div className="w-full min-w-0 flex flex-col gap-[20px]">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-[12px] sm:gap-[20px] w-full">
                        <CardStatisticMonitoring
                            judul="Total Peserta"
                            value={String(data.statistik.totalPeserta)}
                        />
                        <CardStatisticMonitoring
                            judul="Sedang Mengerjakan"
                            value={String(data.statistik.sedangMengerjakan)}
                        />
                        <CardStatisticMonitoring
                            judul="Total Selesai"
                            value={String(data.statistik.totalSelesai)}
                        />
                        <CardStatisticMonitoring
                            judul="Belum Masuk"
                            value={String(data.statistik.belumMasuk)}
                        />
                    </div>

                    <FastActionMon
                        status={data.ujian.status}
                        sedangMuat={sedangMuat}
                        sedangMenyetop={sedangMenyetop}
                        sedangMengirim={sedangMengirimPengumuman}
                        sedangMengunduh={sedangMengunduh}
                        onRefresh={() => void muat()}
                        onKirimPengumuman={bukaModalPengumuman}
                        onUnduhLaporan={() => void unduhLaporan()}
                        onHentikan={() => void hentikanUjian()}
                    />

                    {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    <div className="bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden">
                        <HeaderTableMon
                            onRefresh={() => void muat()}
                            diperbarui={formatJam(data.serverTime)}
                            sedangMuat={sedangMuat}
                        />
                        <div className="overflow-x-auto">
                            <TableMon data={data.peserta} />
                        </div>
                    </div>
                </div>

                <div className="w-full lg:w-[300px] lg:shrink-0">
                    <RecentReports data={data.aktivitas} />
                </div>
            </div>

            <PengumumanModal
                terbuka={bukaPengumuman}
                isi={isiPengumuman}
                sedangMengirim={sedangMengirimPengumuman}
                pesanError={pesanPengumuman}
                onIsiChange={setIsiPengumuman}
                onTutup={tutupModalPengumuman}
                onKirim={() => void kirimPengumuman()}
            />
        </div>
    );
}
