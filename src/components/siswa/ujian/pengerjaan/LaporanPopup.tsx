"use client";

import { useEffect } from "react";
import { Send, X } from "lucide-react";
import FormLaporan from "@/src/components/laporan/FormLaporan";

type Props = {
    terbuka: boolean;
    onTutup: () => void;
    judulUjian: string;
};

export default function LaporanPopup({ terbuka, onTutup, judulUjian }: Props) {
    useEffect(() => {
        if (!terbuka) return;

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
    }, [terbuka, onTutup]);

    if (!terbuka) return null;

    return (
        <div
            className="fixed inset-0 z-[58] flex items-center justify-center bg-slate-900/50 p-4"
            onClick={onTutup}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Kirim Laporan"
                onClick={(event) => event.stopPropagation()}
                className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                            <Send size={18} />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-slate-900">
                                Kirim Laporan
                            </h2>
                            <p className="max-w-sm truncate text-xs text-slate-500">
                                Saat mengerjakan: {judulUjian}
                            </p>
                        </div>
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

                <div className="mt-5">
                    <FormLaporan
                        apiBase="/api/siswa/laporan"
                        compact
                        autoFocus
                        onSukses={onTutup}
                    />
                </div>
            </div>
        </div>
    );
}
