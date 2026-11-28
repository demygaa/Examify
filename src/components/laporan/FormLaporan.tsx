"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Send } from "lucide-react";
import {
    ISI_LAPORAN_MAKSIMAL,
    JUDUL_LAPORAN_MAKSIMAL,
    KATEGORI_LAPORAN,
    type KategoriLaporanForm,
} from "@/src/lib/laporan";

type Props = {
    apiBase: string;
    onSukses?: () => void;
    compact?: boolean;
    autoFocus?: boolean;
};

function pesanDariError(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
}

export default function FormLaporan({
    apiBase,
    onSukses,
    compact = false,
    autoFocus = false,
}: Props) {
    const [judul, setJudul] = useState("");
    const [isi, setIsi] = useState("");
    const [kategori, setKategori] = useState<KategoriLaporanForm>("SOAL");
    const [sedangKirim, setSedangKirim] = useState(false);
    const [pesanError, setPesanError] = useState("");
    const [pesanSukses, setPesanSukses] = useState("");

    async function handleKirim(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setSedangKirim(true);
        setPesanError("");
        setPesanSukses("");

        try {
            const res = await fetch(apiBase, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ judul, isi, kategori }),
            });
            const json = (await res.json()) as {
                success?: boolean;
                message?: string;
            };

            if (!res.ok || !json.success) {
                throw new Error(json.message ?? "Gagal mengirim laporan");
            }

            setJudul("");
            setIsi("");
            setKategori("SOAL");
            setPesanSukses(json.message ?? "Laporan berhasil dikirim");
            onSukses?.();
        } catch (error) {
            setPesanError(pesanDariError(error, "Gagal mengirim laporan"));
        } finally {
            setSedangKirim(false);
        }
    }

    return (
        <>
            <form
                onSubmit={handleKirim}
                className={
                    compact
                        ? "grid grid-cols-1 gap-4"
                        : "grid grid-cols-1 gap-4 lg:grid-cols-[1fr_220px]"
                }
            >
                <div className="space-y-4">
                    <div>
                        <label
                            htmlFor={`judul-laporan-${apiBase.replace(/\W/g, "")}`}
                            className="block text-sm font-semibold text-slate-700"
                        >
                            Laporan tentang apa
                        </label>
                        <input
                            id={`judul-laporan-${apiBase.replace(/\W/g, "")}`}
                            type="text"
                            required
                            autoFocus={autoFocus}
                            maxLength={JUDUL_LAPORAN_MAKSIMAL}
                            value={judul}
                            onChange={(event) => setJudul(event.target.value)}
                            placeholder="Contoh: Soal nomor 5 tidak bisa dibuka"
                            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                        <p className="mt-1 text-right text-[11px] text-slate-500">
                            {judul.length}/{JUDUL_LAPORAN_MAKSIMAL}
                        </p>
                    </div>

                    <div>
                        <label
                            htmlFor={`isi-laporan-${apiBase.replace(/\W/g, "")}`}
                            className="block text-sm font-semibold text-slate-700"
                        >
                            Detail laporan
                        </label>
                        <textarea
                            id={`isi-laporan-${apiBase.replace(/\W/g, "")}`}
                            required
                            rows={compact ? 3 : 4}
                            maxLength={ISI_LAPORAN_MAKSIMAL}
                            value={isi}
                            onChange={(event) => setIsi(event.target.value)}
                            placeholder="Jelaskan masalah yang terjadi agar mudah ditindaklanjuti."
                            className="mt-2 w-full resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                        <p className="mt-1 text-right text-[11px] text-slate-500">
                            {isi.length}/{ISI_LAPORAN_MAKSIMAL}
                        </p>
                    </div>
                </div>

                <div className="flex flex-col justify-between gap-4">
                    <div>
                        <label
                            htmlFor={`kategori-laporan-${apiBase.replace(/\W/g, "")}`}
                            className="block text-sm font-semibold text-slate-700"
                        >
                            Kategori
                        </label>
                        <select
                            id={`kategori-laporan-${apiBase.replace(/\W/g, "")}`}
                            value={kategori}
                            onChange={(event) =>
                                setKategori(
                                    event.target.value as KategoriLaporanForm
                                )
                            }
                            className="mt-2 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                            {KATEGORI_LAPORAN.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="submit"
                        disabled={sedangKirim}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {sedangKirim ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <Send size={16} />
                        )}
                        {sedangKirim ? "Mengirim..." : "Kirim Laporan"}
                    </button>
                </div>
            </form>

            {pesanError && (
                <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                    {pesanError}
                </p>
            )}
            {pesanSukses && (
                <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                    {pesanSukses}
                </p>
            )}
        </>
    );
}
