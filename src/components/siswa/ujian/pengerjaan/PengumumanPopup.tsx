"use client";

import { Megaphone, X } from "lucide-react";
import { formatJam } from "@/src/lib/monitoring";
import type { PengumumanSiswa } from "@/src/lib/pengumuman";

type PengumumanPopupProps = {
    pengumuman: PengumumanSiswa | null;
    onTutup: () => void;
};

export default function PengumumanPopup({
    pengumuman,
    onTutup,
}: PengumumanPopupProps) {
    if (!pengumuman) return null;

    return (
        <div
            role="status"
            aria-live="polite"
            className="fixed right-3 top-3 z-[55] w-[calc(100%-1.5rem)] max-w-sm rounded-2xl border border-blue-200 bg-white p-4 shadow-xl sm:right-5 sm:top-5"
        >
            <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100">
                    <Megaphone size={18} className="text-blue-700" />
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-slate-800">
                            Pengumuman Guru
                        </p>
                        <button
                            type="button"
                            aria-label="Tutup pengumuman"
                            onClick={onTutup}
                            className="text-slate-500 hover:text-slate-700"
                        >
                            <X size={16} />
                        </button>
                    </div>
                    <p className="mt-1 max-h-32 overflow-y-auto whitespace-pre-wrap break-words text-sm text-slate-700">
                        {pengumuman.isi}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                        {pengumuman.pembuat} · {formatJam(pengumuman.createdAt)}{" "}
                        WIB
                    </p>
                </div>
            </div>
        </div>
    );
}
