"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Search, X } from "lucide-react";
import ClassPagination from "@/src/components/admin/masterdata/PageNationClass";
import { formatInTimezone } from "@/src/lib/format";
import {
    statusLaporanWarna,
    type LaporanSerial,
} from "@/src/lib/laporan";

const PAGE_SIZE = 10;

type StatusFilter = "all" | "Pending" | "Proses" | "Selesai";

const STATUS_API: Record<StatusFilter, string> = {
    all: "all",
    Pending: "PENDING",
    Proses: "PROSES",
    Selesai: "SELESAI",
};

function pesanDariError(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
}

type Props = {
    apiBase: string;
    refreshKeyEksternal?: number;
};

export default function RiwayatLaporan({
    apiBase,
    refreshKeyEksternal = 0,
}: Props) {
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [page, setPage] = useState(1);
    const [laporan, setLaporan] = useState<LaporanSerial[]>([]);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [errorTabel, setErrorTabel] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    const [detailId, setDetailId] = useState<string | null>(null);

    const tutupDetail = useCallback(() => setDetailId(null), []);

    useEffect(() => {
        let dibatalkan = false;

        async function ambilData() {
            setLoading(true);
            setErrorTabel("");

            try {
                const params = new URLSearchParams({
                    page: String(page),
                    pageSize: String(PAGE_SIZE),
                    search,
                    status: STATUS_API[statusFilter],
                });

                const res = await fetch(`${apiBase}?${params}`, {
                    cache: "no-store",
                });
                const json = (await res.json()) as {
                    success?: boolean;
                    message?: string;
                    data?: LaporanSerial[];
                    totalPages?: number;
                    total?: number;
                };

                if (dibatalkan) return;

                if (!res.ok || !json.success) {
                    throw new Error(
                        json.message ?? "Gagal mengambil riwayat laporan"
                    );
                }

                setLaporan(json.data ?? []);
                setTotalPages(json.totalPages ?? 1);
                setTotalItems(json.total ?? 0);
            } catch (error) {
                if (!dibatalkan) {
                    setErrorTabel(
                        pesanDariError(error, "Terjadi kesalahan jaringan")
                    );
                }
            } finally {
                if (!dibatalkan) setLoading(false);
            }
        }

        void ambilData();

        return () => {
            dibatalkan = true;
        };
    }, [apiBase, page, search, statusFilter, refreshKey, refreshKeyEksternal]);

    return (
        <section className="rounded-xl border border-slate-300 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-300 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-sm font-bold text-slate-900">
                        Riwayat Laporan Saya
                    </h2>
                    <p className="text-xs text-slate-500">
                        Hanya laporan yang Anda kirim.
                    </p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative">
                        <Search
                            size={16}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                            placeholder="Cari laporan..."
                            className="h-8 w-full rounded-xl border border-slate-300 pl-8 pr-3 text-sm outline-none focus:border-blue-500 sm:w-56"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(event) => {
                            setStatusFilter(event.target.value as StatusFilter);
                            setPage(1);
                        }}
                        aria-label="Filter status laporan"
                        className="h-8 rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-500"
                    >
                        <option value="all">Semua status</option>
                        <option value="Pending">Pending</option>
                        <option value="Proses">Proses</option>
                        <option value="Selesai">Selesai</option>
                    </select>
                </div>
            </div>

            <div className="overflow-x-auto px-2.5">
                {loading ? (
                    <p className="py-10 text-center text-sm text-slate-500">
                        Memuat riwayat laporan...
                    </p>
                ) : errorTabel ? (
                    <div className="py-10 text-center">
                        <p className="text-sm text-red-600">{errorTabel}</p>
                        <button
                            type="button"
                            onClick={() => setRefreshKey((key) => key + 1)}
                            className="mt-2 text-sm font-semibold text-blue-700"
                        >
                            Coba lagi
                        </button>
                    </div>
                ) : (
                    <table className="w-full">
                        <thead>
                            <tr className="h-9 border-b border-slate-300 text-left text-[9px] uppercase text-slate-600">
                                <th>Laporan</th>
                                <th>Kategori</th>
                                <th>Terkirim</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {laporan.map((item) => (
                                <tr
                                    key={item.id}
                                    className="h-14 border-b border-slate-300 text-xs"
                                >
                                    <td className="font-medium">{item.judul}</td>
                                    <td>
                                        <span className="rounded bg-slate-200 px-2 py-1 text-[9px] text-slate-600">
                                            {item.kategoriLabel}
                                        </span>
                                    </td>
                                    <td>
                                        {formatInTimezone(
                                            item.createdAt,
                                            "WIB"
                                        )}
                                    </td>
                                    <td>
                                        <span
                                            className={statusLaporanWarna(
                                                item.status
                                            )}
                                        >
                                            {item.statusLabel}
                                        </span>
                                    </td>
                                    <td>
                                        <button
                                            type="button"
                                            aria-label={`Lihat detail ${item.judul}`}
                                            onClick={() => setDetailId(item.id)}
                                            className="text-slate-500 hover:text-slate-700"
                                        >
                                            <Eye size={15} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {laporan.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="py-10 text-center text-sm text-slate-500"
                                    >
                                        Belum ada laporan.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            <ClassPagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
                totalItems={totalItems}
                pageSize={PAGE_SIZE}
            />

            <DetailLaporan
                apiBase={apiBase}
                id={detailId}
                onTutup={tutupDetail}
            />
        </section>
    );
}

function DetailLaporan({
    apiBase,
    id,
    onTutup,
}: {
    apiBase: string;
    id: string | null;
    onTutup: () => void;
}) {
    const [result, setResult] = useState<{
        id: string | null;
        data: LaporanSerial | null;
        error: string | null;
    }>({ id: null, data: null, error: null });

    const current = id !== null && result.id === id ? result : null;
    const data = current?.data ?? null;
    const error = current?.error ?? "";
    const loading = id !== null && current === null;

    useEffect(() => {
        if (!id) return;

        const controller = new AbortController();

        async function ambilDetail() {
            try {
                const res = await fetch(`${apiBase}/${id}`, {
                    signal: controller.signal,
                    cache: "no-store",
                });
                const json = (await res.json()) as {
                    success?: boolean;
                    message?: string;
                    data?: LaporanSerial;
                };

                if (!res.ok || !json.success) {
                    throw new Error(
                        json.message ?? "Gagal memuat detail laporan"
                    );
                }

                setResult({ id, data: json.data ?? null, error: null });
            } catch (err) {
                if (err instanceof DOMException && err.name === "AbortError") {
                    return;
                }
                setResult({
                    id,
                    data: null,
                    error: pesanDariError(err, "Gagal memuat detail laporan"),
                });
            }
        }

        void ambilDetail();

        return () => controller.abort();
    }, [apiBase, id]);

    useEffect(() => {
        if (!id) return;

        const padaTombol = (event: KeyboardEvent) => {
            if (event.key === "Escape") onTutup();
        };

        const overflowAwal = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", padaTombol);

        return () => {
            document.body.style.overflow = overflowAwal;
            window.removeEventListener("keydown", padaTombol);
        };
    }, [id, onTutup]);

    if (!id) return null;

    return (
        <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/40 p-4"
            onClick={onTutup}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Detail Laporan"
                onClick={(event) => event.stopPropagation()}
                className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl"
            >
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h2 className="text-base font-bold text-slate-900">
                            Detail Laporan
                        </h2>
                        <p className="text-xs text-slate-500">
                            Riwayat pengiriman laporan Anda.
                        </p>
                    </div>
                    <button
                        type="button"
                        aria-label="Tutup"
                        onClick={onTutup}
                        className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                        <X size={18} />
                    </button>
                </div>

                {loading && (
                    <p className="mt-6 py-8 text-center text-sm text-slate-500">
                        Memuat detail...
                    </p>
                )}

                {error && (
                    <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                    </p>
                )}

                {data && (
                    <div className="mt-5 space-y-4">
                        <div>
                            <p className="text-xs text-slate-500">Laporan</p>
                            <p className="text-sm font-semibold text-slate-900">
                                {data.judul}
                            </p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs text-slate-500">
                                    Kategori
                                </p>
                                <p className="text-sm font-medium text-slate-800">
                                    {data.kategoriLabel}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Status</p>
                                <span
                                    className={statusLaporanWarna(data.status)}
                                >
                                    {data.statusLabel}
                                </span>
                            </div>
                        </div>
                        <div>
                            <p className="text-xs text-slate-500">
                                Detail laporan
                            </p>
                            <p className="mt-1 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                                {data.isi}
                            </p>
                        </div>
                        <div className="grid grid-cols-2 gap-4 border-t border-slate-200 pt-4 text-xs text-slate-500">
                            <p>
                                Dikirim:{" "}
                                {formatInTimezone(data.createdAt, "WIB")}
                            </p>
                            <p>
                                Diubah:{" "}
                                {formatInTimezone(data.updatedAt, "WIB")}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
