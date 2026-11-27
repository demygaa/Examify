"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Award, BarChart3, CheckCircle, Users } from "lucide-react";
import HeaderGuru from "@/src/components/guru/HeaderGuru";
import CardExamResult from "@/src/components/guru/riwayatujian/CardResult";
import CardStatisticResult from "@/src/components/guru/riwayatujian/CardStatistikResukt";
import RiwayatPagination from "@/src/components/guru/riwayatujian/RiwayatPagination";
import RiwayatToolbar, {
    type RiwayatFilterState,
} from "@/src/components/guru/riwayatujian/RiwayatToolbar";
import { formatAngka } from "@/src/lib/riwayat-ujian";
import type {
    RiwayatFilterOptions,
    RiwayatUjianList,
} from "@/src/lib/ujian-types";

type ResponsApi<T> = {
    success?: boolean;
    message?: string;
    data?: T;
};

type RiwayatUjianGuruProps = {
    initialData: RiwayatUjianList;
    options: RiwayatFilterOptions;
};

const filterAwal: RiwayatFilterState = {
    q: "",
    tahun: "",
    mapelId: "",
    kelasId: "",
    dari: "",
    sampai: "",
    page: 1,
};

export default function RiwayatUjianGuru({
    initialData,
    options,
}: RiwayatUjianGuruProps) {
    const [filter, setFilter] = useState<RiwayatFilterState>(filterAwal);
    const [data, setData] = useState(initialData);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const controllerRef = useRef<AbortController | null>(null);
    const requestIdRef = useRef(0);
    const pertamaRef = useRef(true);

    const muatData = useCallback(
        async (filterParam: RiwayatFilterState) => {
            controllerRef.current?.abort();

            const controller = new AbortController();
            controllerRef.current = controller;
            const requestId = requestIdRef.current + 1;
            requestIdRef.current = requestId;

            setLoading(true);
            setError("");

            try {
                const params = new URLSearchParams({
                    page: String(filterParam.page),
                    pageSize: String(initialData.pageSize),
                });

                const pasangan: [keyof RiwayatFilterState, string | number][] = [
                    ["q", filterParam.q.trim()],
                    ["tahun", filterParam.tahun],
                    ["mapelId", filterParam.mapelId],
                    ["kelasId", filterParam.kelasId],
                    ["dari", filterParam.dari],
                    ["sampai", filterParam.sampai],
                ];

                for (const [kunci, nilai] of pasangan) {
                    if (nilai) params.set(kunci, String(nilai));
                }

                const response = await fetch(`/api/guru/history?${params}`, {
                    cache: "no-store",
                    signal: controller.signal,
                });
                const result = (await response.json()) as ResponsApi<RiwayatUjianList>;

                if (!response.ok || result.success === false) {
                    throw new Error(result.message ?? "Gagal memuat riwayat ujian");
                }

                if (requestId === requestIdRef.current && result.data) {
                    setData(result.data);
                }
            } catch (err) {
                if (controller.signal.aborted) return;
                setError(
                    err instanceof Error ? err.message : "Gagal memuat riwayat ujian"
                );
            } finally {
                if (requestId === requestIdRef.current) setLoading(false);
            }
        },
        [initialData.pageSize]
    );

    useEffect(() => {
        return () => controllerRef.current?.abort();
    }, []);

    useEffect(() => {
        if (pertamaRef.current) {
            pertamaRef.current = false;
            return;
        }

        const timer = setTimeout(() => {
            void muatData(filter);
        }, 250);

        return () => clearTimeout(timer);
    }, [filter, muatData]);

    const ubahFilter = (perubahan: Partial<RiwayatFilterState>) => {
        setFilter((nilaiSaatIni) => ({ ...nilaiSaatIni, ...perubahan }));
    };

    const statistik = data.statistik;

    return (
        <div>
            <HeaderGuru
                title="Riwayat Ujian"
                description="Lihat seluruh ujian yang telah selesai beserta hasilnya."
            />

            <div className="mt-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:mt-[20px] lg:grid-cols-4 lg:gap-[20px]">
                <CardStatisticResult
                    title="TOTAL UJIAN SELESAI"
                    icon={CheckCircle}
                    value={formatAngka(data.total)}
                />
                <CardStatisticResult
                    title="TOTAL PESERTA UJIAN"
                    icon={Users}
                    value={formatAngka(statistik.jumlahPeserta)}
                />
                <CardStatisticResult
                    title="RATA-RATA NILAI"
                    icon={BarChart3}
                    value={formatAngka(statistik.rataRata)}
                    progres={statistik.rataRata}
                />
                <CardStatisticResult
                    title="NILAI TERTINGGI"
                    icon={Award}
                    value={formatAngka(statistik.tertinggi)}
                />
            </div>

            <div className="mt-4 lg:mt-[20px]">
                <RiwayatToolbar
                    filter={filter}
                    options={options}
                    onFilterChange={ubahFilter}
                    onReset={() => setFilter(filterAwal)}
                />
            </div>

            {loading && (
                <p className="mt-3 text-xs text-blue-600" role="status">
                    Memuat riwayat ujian...
                </p>
            )}

            {error && (
                <div className="mt-3 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <span>{error}</span>
                    <button
                        className="font-semibold underline"
                        onClick={() => void muatData(filter)}
                        type="button"
                    >
                        Coba lagi
                    </button>
                </div>
            )}

            {data.data.length > 0 ? (
                <div className="mt-4 grid w-full grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-4 lg:mt-[20px] lg:grid-cols-3 xl:grid-cols-4">
                    {data.data.map((ujian) => (
                        <CardExamResult key={ujian.id} ujian={ujian} />
                    ))}
                </div>
            ) : (
                !loading && (
                    <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
                        <p className="text-sm font-medium text-slate-700">
                            Belum ada ujian selesai
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Coba ubah filter atau selesaikan ujian terlebih dahulu.
                        </p>
                    </div>
                )
            )}

            <RiwayatPagination
                page={data.page}
                pageSize={data.pageSize}
                total={data.total}
                totalPages={data.totalPages}
                onPageChange={(page) => ubahFilter({ page })}
            />
        </div>
    );
}
