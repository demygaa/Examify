"use client";

import { ChevronDown, Search } from "lucide-react";
import { useState } from "react";
import { useGuruSession } from "../GuruSessionProvider";

type SearchCardPropsFilter = {
    selectedYear?: string;
    onYearChange?: (value: string) => void;
    q?: string;
    onQChange?: (value: string) => void;
};

export default function SearchCard({
    selectedYear,
    onYearChange,
    q,
    onQChange,
}: SearchCardPropsFilter) {
    const profile = useGuruSession();
    const tahunAktif = profile?.tahunAjaran?.nama ?? "";
    const yearOption = tahunAktif ? [tahunAktif] : [];

    const [yearOpen, setYearOpen] = useState(false);
    const [internalYear, setInternalYear] = useState(tahunAktif);
    const [internalQ, setInternalQ] = useState("");
    const displayedYear = selectedYear ?? internalYear;
    const displayedQ = q ?? internalQ;

    return (
        <div className="bg-white rounded-xl p-2.5 sm:p-3 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 shadow-sm w-full">

            {/* Search */}
            <div className="relative flex-1 w-full">
                <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 sm:w-5 sm:h-5"
                />

                <input
                    type="text"
                    placeholder="Cari..."
                    value={displayedQ}
                    onChange={(event) => {
                        setInternalQ(event.target.value);
                        onQChange?.(event.target.value);
                    }}
                    className="w-full border border-slate-300 rounded-lg py-1.5 sm:py-2 pl-10 pr-3 outline-none text-black placeholder:text-slate-400 text-sm focus:border-blue-500"
                />
            </div>

            {/* Dropdown Tahun */}
            <div className="relative min-w-[200px] sm:w-[300px]">
                <button
                    type="button"
                    onClick={() => setYearOpen(!yearOpen)}
                    className="flex items-center gap-1 sm:gap-2 border border-slate-300 rounded-lg px-3 sm:px-4 py-1.5 sm:py-2 text-black text-right text-xs sm:text-sm"
                >
                    {displayedYear || "Tahun ajaran belum diatur"}
                    <ChevronDown
                        size={14}
                        className={`transition-transform ${
                            yearOpen ? "rotate-180" : ""
                        }`}
                    />
                </button>

                {yearOpen && (
                    <div className="absolute right-0 top-full mt-1 sm:mt-2 z-10 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden min-w-[140px]">
                        {yearOption.map((year) => (
                            <button
                                type="button"
                                key={year}
                                onClick={() => {
                                    onYearChange?.(year);
                                    setInternalYear(year);
                                    setYearOpen(false);
                                }}
                                className="w-full text-left px-3 sm:px-4 py-1.5 sm:py-2 text-black hover:bg-slate-100 text-sm"
                            >
                                {year}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}