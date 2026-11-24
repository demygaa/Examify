"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ExamStartCard from "@/src/components/guru/ujian/CardExam";
import UjianToolbar, {
    type StatusUjianFilter,
} from "@/src/components/guru/ujian/UjianToolbar";
import type { UjianKartuData } from "@/src/lib/ujian-types";

type UjianContentProps = {
    initialExams: UjianKartuData[];
};

type ResponsApi<T> = {
    success?: boolean;
    message?: string;
    data?: T;
};

export default function UjianContent({ initialExams }: UjianContentProps) {
    const [status, setStatus] = useState<StatusUjianFilter>("all");
    const [query, setQuery] = useState("");
    const [exams, setExams] = useState(initialExams);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const controllerRef = useRef<AbortController | null>(null);
    const requestIdRef = useRef(0);
    const pertamaRef = useRef(true);

    const muatUjian = useCallback(
        async (statusParam: StatusUjianFilter, queryParam: string) => {
            controllerRef.current?.abort();

            const controller = new AbortController();
            controllerRef.current = controller;
            const requestId = requestIdRef.current + 1;
            requestIdRef.current = requestId;

            setLoading(true);
            setError("");

            try {
                const params = new URLSearchParams({ status: statusParam });
                const q = queryParam.trim();

                if (q) params.set("q", q);

                const response = await fetch(`/api/guru/ujian?${params}`, {
                    cache: "no-store",
                    signal: controller.signal,
                });
                const result = (await response.json()) as ResponsApi<
                    UjianKartuData[]
                >;

                if (!response.ok || result.success === false) {
                    throw new Error(result.message ?? "Gagal memuat ujian");
                }

                if (requestId === requestIdRef.current) {
                    setExams(result.data ?? []);
                }
            } catch (err) {
                if (controller.signal.aborted) return;

                setError(
                    err instanceof Error ? err.message : "Gagal memuat ujian"
                );
            } finally {
                if (requestId === requestIdRef.current) {
                    setLoading(false);
                }
            }
        },
        []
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
            if (status === "all" && !query.trim()) {
                setExams(initialExams);
                setError("");
                setLoading(false);
                return;
            }

            void muatUjian(status, query);
        }, 250);

        return () => clearTimeout(timer);
    }, [status, query, initialExams, muatUjian]);

    return (
        <>
            <div className="mt-[20px]">
                <UjianToolbar
                    query={query}
                    onQueryChange={setQuery}
                    selectedStatus={status}
                    onStatusChange={setStatus}
                />
            </div>

            {loading && (
                <p className="mt-3 text-sm text-slate-500">Memuat ujian...</p>
            )}

            {error && (
                <p className="mt-3 text-sm text-red-600" role="alert">
                    {error}
                </p>
            )}

            <div
                className={`grid grid-cols-1 md:grid-cols-2 gap-[20px] mt-[20px] transition-opacity ${
                    loading ? "opacity-60" : "opacity-100"
                }`}
            >
                {exams.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        Tidak ada ujian yang cocok dengan filter ini.
                    </p>
                ) : (
                    exams.map((exam) => (
                        <ExamStartCard
                            key={`${exam.id}-${exam.status}-${exam.token ?? "-"}-${exam.mulaiAt ?? "-"}-${exam.selesaiAt ?? "-"}`}
                            id={exam.id}
                            status={exam.status}
                            judul={exam.judul}
                            kelas={exam.kelas}
                            mapel={exam.mapel}
                            soal={String(exam.jumlahSoal)}
                            time={String(exam.durasiMenit)}
                            mulaiAt={exam.mulaiAt ?? undefined}
                            selesaiAt={exam.selesaiAt ?? undefined}
                            token={exam.token}
                            pesertaAktif={exam.pesertaAktif}
                            onUpdated={() => void muatUjian(status, query)}
                        />
                    ))
                )}
            </div>
        </>
    );
}
