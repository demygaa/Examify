"use client";

import { useEffect, useState } from "react";

export interface JurusanDetail {
    id: string;
    kode: string;
    nama: string;
    jumlahKelas: number;
    kelas: { id: string; kodeKelas: string; tingkat: string }[];
}

type FetchResult = {
    id: string | null;
    data: JurusanDetail | null;
    error: string | null;
};

type Props = {
    id: string | null;
    onClose: () => void;
};

export default function JurusanDetailDrawer({ id, onClose }: Props) {
    const open = id !== null;

    const [result, setResult] = useState<FetchResult>({
        id: null,
        data: null,
        error: null,
    });

    const current: FetchResult | null = !open
        ? result
        : result.id === id
          ? result
          : null;
    const loading = open && current === null;
    const jurusan = current?.data ?? null;
    const error = current?.error ?? null;

    useEffect(() => {
        if (id === null) return;

        const jurusanId = id;
        const controller = new AbortController();

        async function ambilData() {
            try {
                const response = await fetch(
                    `/api/admin/jurusan/${jurusanId}`,
                    { signal: controller.signal }
                );
                const json = await response.json();

                if (!response.ok || !json.success) {
                    throw new Error(
                        json.message ?? "Gagal memuat detail jurusan"
                    );
                }

                setResult({ id: jurusanId, data: json.data, error: null });
            } catch (err) {
                const e = err as Error;

                if (e.name === "AbortError") return;

                setResult({ id: jurusanId, data: null, error: e.message });
            }
        }

        void ambilData();

        return () => controller.abort();
    }, [id]);

    useEffect(() => {
        if (!open) return;

        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };

        window.addEventListener("keydown", onKey);
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            window.removeEventListener("keydown", onKey);
            document.body.style.overflow = previous;
        };
    }, [open, onClose]);

    return (
        <>
            <div
                onClick={onClose}
                aria-hidden="true"
                className={`fixed inset-0 z-40 bg-slate-900/40 transition-opacity duration-300 ${
                    open
                        ? "opacity-100"
                        : "pointer-events-none opacity-0"
                }`}
            />

            <aside
                role="dialog"
                aria-modal="true"
                aria-label="Detail Jurusan"
                aria-hidden={!open}
                className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-[420px] flex-col border-l border-slate-200 bg-slate-50 shadow-2xl transition-[transform,visibility] duration-300 ease-out ${
                    open
                        ? "visible translate-x-0"
                        : "invisible translate-x-full"
                }`}
            >
                <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
                    <h2 className="text-sm font-bold text-slate-900">
                        Detail Jurusan
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup"
                        className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                        >
                            <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                    </button>
                </header>

                <div className="flex-1 overflow-y-auto">
                    {loading && (
                        <div className="animate-pulse px-6 py-8">
                            <div className="mx-auto h-24 w-24 rounded-full bg-slate-200" />
                            <div className="mx-auto mt-4 h-5 w-32 rounded bg-slate-200" />
                            <div className="mx-auto mt-2 h-3 w-48 rounded bg-slate-200" />
                        </div>
                    )}

                    {error && (
                        <p className="m-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                            {error}
                        </p>
                    )}

                    {jurusan && (
                        <div className="px-6 py-8">
                            <div className="flex flex-col items-center text-center">
                                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-700">
                                    {jurusan.kode}
                                </div>
                                <h3 className="mt-4 text-lg font-bold text-slate-900">
                                    {jurusan.nama}
                                </h3>
                                <p className="text-sm text-slate-500">
                                    Kode {jurusan.kode}
                                </p>
                            </div>

                            <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-b border-slate-200 pb-6">
                                <Info label="Kode Jurusan" value={jurusan.kode} />
                                <Info label="Nama Jurusan" value={jurusan.nama} />
                                <Info
                                    label="Total Kelas"
                                    value={`${jurusan.jumlahKelas} kelas`}
                                />
                            </dl>

                            <div className="mt-6">
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                    Daftar Kelas
                                </p>
                                {jurusan.kelas.length === 0 ? (
                                    <p className="mt-3 text-sm text-slate-500">
                                        Belum ada kelas pada jurusan ini
                                    </p>
                                ) : (
                                    <div className="mt-3 flex flex-col gap-2">
                                        {jurusan.kelas.map((kelas) => (
                                            <div
                                                key={kelas.id}
                                                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                                            >
                                                {kelas.kodeKelas}
                                                <span className="ml-2 text-xs text-slate-500">
                                                    Tingkat {kelas.tingkat}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </aside>
        </>
    );
}

function Info({ label, value }: { label: string; value?: string | null }) {
    return (
        <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                {label}
            </dt>
            <dd className="mt-1 text-sm text-slate-900">{value || "-"}</dd>
        </div>
    );
}
