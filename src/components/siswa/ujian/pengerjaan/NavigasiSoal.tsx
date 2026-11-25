"use client";

import type { SoalTampil, StatusNavigasi } from "@/src/lib/ujian-types";

type QuestionNavigationProps = {
    soal: SoalTampil[];
    status: StatusNavigasi[];
    index: number;
    onPilih: (index: number) => void;
};

export default function QuestionNavigation({
    soal,
    status,
    index,
    onPilih,
}: QuestionNavigationProps) {
    return (
        <div className="w-full rounded-xl border border-slate-300 bg-white p-4 lg:w-[275px]">
            <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-semibold text-slate-800">
                    Navigasi Soal
                </h2>
                <span className="text-xs text-slate-400">{soal.length} soal</span>
            </div>

            <div className="mt-5 flex items-center gap-3 text-[10px] text-slate-700">
                <div className="flex items-center gap-1">
                    <span className="h-2 w-2 bg-blue-600" />
                    <span>Terjawab</span>
                </div>
                <div className="flex items-center gap-1">
                    <span className="h-2 w-2 border border-slate-300 bg-white" />
                    <span>Belum</span>
                </div>
                <div className="flex items-center gap-1">
                    <span className="h-2 w-2 bg-amber-700" />
                    <span>Ragu-ragu</span>
                </div>
            </div>

            <hr className="my-4 border-slate-300" />

            <div className="grid max-h-[60vh] grid-cols-5 gap-2 overflow-y-auto sm:gap-3 lg:max-h-none">
                {soal.map((item, posisi) => {
                    const isCurrent = index === posisi;
                    const statusSoal = status[posisi];

                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => onPilih(posisi)}
                            aria-current={isCurrent ? "step" : undefined}
                            className={`relative flex h-[38px] w-[38px] items-center justify-center rounded-md border text-[12px] transition
                                ${
                                    isCurrent
                                        ? "border-blue-500 bg-blue-100 text-blue-700 ring-1 ring-blue-400"
                                        : statusSoal === "answered"
                                        ? "border-blue-600 bg-blue-600 text-white"
                                        : statusSoal === "review"
                                        ? "border-amber-700 bg-amber-700 text-white"
                                        : "border-slate-300 bg-white text-slate-600"
                                }
                            `}
                        >
                            {item.urutan}
                            {statusSoal === "review" && (
                                <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-white" />
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
