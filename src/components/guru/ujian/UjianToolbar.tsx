"use client";

import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import {
    STATUS_UJIAN_LABEL,
    type StatusUjianTampil,
} from "@/src/lib/ujian-types";

export type StatusUjianFilter = "all" | StatusUjianTampil;

type UjianToolbarProps = {
    query: string;
    onQueryChange: (value: string) => void;
    selectedStatus: StatusUjianFilter;
    onStatusChange: (value: StatusUjianFilter) => void;
};

export default function UjianToolbar({
    query,
    onQueryChange,
    selectedStatus,
    onStatusChange,
}: UjianToolbarProps) {
    const [statusOpen, setStatusOpen] = useState(false);

    const statusOptions: StatusUjianFilter[] = [
        "all",
        ...(["SIAP", "BERLANGSUNG"] as StatusUjianTampil[]),
    ];
    const statusLabel =
        selectedStatus === "all"
            ? "Semua Status"
            : STATUS_UJIAN_LABEL[selectedStatus];

    return (
        <div className="flex w-full flex-col items-stretch gap-3 rounded-xl bg-white p-2.5 shadow-sm sm:p-3 lg:flex-row lg:items-center">
            <div className="relative w-full flex-1">
                <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 sm:h-5 sm:w-5"
                />

                <input
                    type="text"
                    value={query}
                    onChange={(event) => onQueryChange(event.target.value)}
                    placeholder="Cari judul, mapel, atau kelas..."
                    className="w-full rounded-lg border border-slate-300 py-1.5 pl-10 pr-3 text-sm text-black outline-none placeholder:text-slate-400 focus:border-blue-500 sm:py-2"
                />
            </div>

            <div className="relative min-w-[170px]">
                <button
                    type="button"
                    onClick={() => setStatusOpen((open) => !open)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-black sm:px-4 sm:py-2 sm:text-sm"
                >
                    <span className="truncate">{statusLabel}</span>

                    <ChevronDown
                        size={14}
                        className={`shrink-0 transition-transform ${
                            statusOpen ? "rotate-180" : ""
                        }`}
                    />
                </button>

                {statusOpen && (
                    <div className="absolute left-0 top-full z-20 mt-1 min-w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg sm:mt-2">
                        {statusOptions.map((value) => (
                            <button
                                type="button"
                                key={value}
                                onClick={() => {
                                    onStatusChange(value);
                                    setStatusOpen(false);
                                }}
                                className={`w-full whitespace-nowrap px-3 py-1.5 text-left text-sm hover:bg-slate-100 sm:px-4 sm:py-2 ${
                                    selectedStatus === value
                                        ? "font-semibold text-blue-600"
                                        : "text-black"
                                }`}
                            >
                                {value === "all"
                                    ? "Semua Status"
                                    : STATUS_UJIAN_LABEL[value]}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
