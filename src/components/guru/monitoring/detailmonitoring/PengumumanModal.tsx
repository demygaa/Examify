"use client";

import { useEffect } from "react";
import { Megaphone, Send, X } from "lucide-react";
import { PENGUMUMAN_MAKSIMAL } from "@/src/lib/pengumuman";

type PengumumanModalProps = {
    terbuka: boolean;
    isi: string;
    sedangMengirim: boolean;
    pesanError: string | null;
    onIsiChange: (isi: string) => void;
    onTutup: () => void;
    onKirim: () => void;
};

export default function PengumumanModal({
    terbuka,
    isi,
    sedangMengirim,
    pesanError,
    onIsiChange,
    onTutup,
    onKirim,
}: PengumumanModalProps) {
    useEffect(() => {
        if (!terbuka) return;

        const tanganiTombol = (event: KeyboardEvent) => {
            if (event.key === "Escape") onTutup();
        };

        const overflowAwal = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", tanganiTombol);

        return () => {
            document.body.style.overflow = overflowAwal;
            document.removeEventListener("keydown", tanganiTombol);
        };
    }, [terbuka, onTutup]);

    if (!terbuka) return null;

    const isiBersih = isi.trim();
    const bisaKirim = isiBersih.length > 0 && !sedangMengirim;

    return (
        <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4"
            onClick={onTutup}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="judul-pengumuman"
                onClick={(event) => event.stopPropagation()}
                className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100">
                            <Megaphone size={20} className="text-blue-700" />
                        </div>
                        <div>
                            <h2
                                id="judul-pengumuman"
                                className="text-lg font-bold text-slate-800"
                            >
                                Kirim Pengumuman
                            </h2>
                            <p className="text-xs text-slate-500">
                                Muncul di semua siswa yang sedang mengerjakan
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        aria-label="Tutup"
                        onClick={onTutup}
                        className="text-slate-500 hover:text-slate-700"
                    >
                        <X size={18} />
                    </button>
                </div>

                <label
                    htmlFor="isi-pengumuman"
                    className="mt-5 block text-sm font-semibold text-slate-700"
                >
                    Isi pengumuman
                </label>
                <textarea
                    id="isi-pengumuman"
                    autoFocus
                    rows={5}
                    maxLength={PENGUMUMAN_MAKSIMAL}
                    value={isi}
                    onChange={(event) => onIsiChange(event.target.value)}
                    placeholder="Contoh: Siswa dimohon tetap tenang dan tidak berpindah tab."
                    className="mt-2 w-full resize-none rounded-xl border border-slate-300 p-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                    <span>Wajib diisi</span>
                    <span>
                        {isi.length}/{PENGUMUMAN_MAKSIMAL}
                    </span>
                </div>

                {pesanError && (
                    <p className="mt-3 text-sm text-red-600">{pesanError}</p>
                )}

                <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onTutup}
                        disabled={sedangMengirim}
                        className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={onKirim}
                        disabled={!bisaKirim}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <Send size={16} />
                        {sedangMengirim ? "Mengirim..." : "Kirim"}
                    </button>
                </div>
            </div>
        </div>
    );
}
