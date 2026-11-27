"use client";

import { RotateCcw, Search } from "lucide-react";
import type { RiwayatFilterOptions } from "@/src/lib/ujian-types";

export type RiwayatFilterState = {
    q: string;
    tahun: string;
    mapelId: string;
    kelasId: string;
    dari: string;
    sampai: string;
    page: number;
};

type RiwayatToolbarProps = {
    filter: RiwayatFilterState;
    options: RiwayatFilterOptions;
    onFilterChange: (perubahan: Partial<RiwayatFilterState>) => void;
    onReset: () => void;
};

const inputClass =
    "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:text-sm";

export default function RiwayatToolbar({
    filter,
    options,
    onFilterChange,
    onReset,
}: RiwayatToolbarProps) {
    const ubah = (kunci: keyof RiwayatFilterState, nilai: string) => {
        onFilterChange({ [kunci]: nilai, page: 1 });
    };

    return (
        <div className="rounded-xl border border-slate-300 bg-white p-3 sm:p-4">
            <div className="relative">
                <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                    aria-label="Cari riwayat ujian"
                    className={`${inputClass} pl-9`}
                    onChange={(event) => ubah("q", event.target.value)}
                    placeholder="Cari judul, mapel, atau kelas..."
                    type="search"
                    value={filter.q}
                />
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                <select
                    aria-label="Filter tahun ajaran"
                    className={inputClass}
                    onChange={(event) => ubah("tahun", event.target.value)}
                    value={filter.tahun}
                >
                    <option value="">Semua tahun</option>
                    {options.tahun.map((item) => (
                        <option key={item.id} value={item.nama}>
                            {item.nama}
                        </option>
                    ))}
                </select>

                <select
                    aria-label="Filter mata pelajaran"
                    className={inputClass}
                    onChange={(event) => ubah("mapelId", event.target.value)}
                    value={filter.mapelId}
                >
                    <option value="">Semua mapel</option>
                    {options.mapel.map((item) => (
                        <option key={item.id} value={item.id}>
                            {item.nama}
                        </option>
                    ))}
                </select>

                <select
                    aria-label="Filter kelas"
                    className={inputClass}
                    onChange={(event) => ubah("kelasId", event.target.value)}
                    value={filter.kelasId}
                >
                    <option value="">Semua kelas</option>
                    {options.kelas.map((item) => (
                        <option key={item.id} value={item.id}>
                            {item.kodeKelas}
                        </option>
                    ))}
                </select>

                <input
                    aria-label="Tanggal mulai"
                    className={inputClass}
                    onChange={(event) => ubah("dari", event.target.value)}
                    type="date"
                    value={filter.dari}
                />

                <input
                    aria-label="Tanggal akhir"
                    className={inputClass}
                    onChange={(event) => ubah("sampai", event.target.value)}
                    type="date"
                    value={filter.sampai}
                />
            </div>

            <div className="mt-3 flex justify-end">
                <button
                    className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    onClick={onReset}
                    type="button"
                >
                    <RotateCcw size={14} />
                    Reset filter
                </button>
            </div>
        </div>
    );
}
