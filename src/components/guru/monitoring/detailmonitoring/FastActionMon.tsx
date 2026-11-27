"use client";

import { RefreshCcw, Send, Download, Octagon } from "lucide-react";

type FastActionMonProps = {
    status: "BERLANGSUNG" | "SELESAI";
    sedangMuat: boolean;
    sedangMenyetop: boolean;
    sedangMengirim: boolean;
    sedangMengunduh: boolean;
    onRefresh: () => void;
    onKirimPengumuman: () => void;
    onUnduhLaporan: () => void;
    onHentikan: () => void;
};

export default function FastActionMon({
    status,
    sedangMuat,
    sedangMenyetop,
    sedangMengirim,
    sedangMengunduh,
    onRefresh,
    onKirimPengumuman,
    onUnduhLaporan,
    onHentikan,
}: FastActionMonProps) {
    return (
        <div className="p-4 bg-white rounded-xl border border-slate-300 shadow-sm">
            <p className="font-bold text-slate-800 mb-3">Aksi Cepat</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={sedangMuat}
                    className="flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 transition disabled:opacity-60"
                >
                    <p className="text-sm font-medium text-slate-700">
                        Refresh Data
                    </p>
                    <RefreshCcw className="w-5 h-5 text-slate-600" />
                </button>

                <button
                    type="button"
                    onClick={onKirimPengumuman}
                    disabled={status !== "BERLANGSUNG" || sedangMengirim}
                    className="flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <p className="text-sm font-medium text-slate-700">
                        {sedangMengirim ? "Mengirim..." : "Kirim Pengumuman"}
                    </p>
                    <Send className="w-5 h-5 text-slate-600" />
                </button>

                <button
                    type="button"
                    onClick={onUnduhLaporan}
                    disabled={sedangMengunduh}
                    className="flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    <p className="text-sm font-medium text-slate-700">
                        {sedangMengunduh ? "Menyiapkan..." : "Download Laporan"}
                    </p>
                    <Download className="w-5 h-5 text-slate-600" />
                </button>

                <button
                    type="button"
                    onClick={onHentikan}
                    disabled={status !== "BERLANGSUNG" || sedangMenyetop}
                    className="flex items-center justify-between p-3 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <p className="text-sm font-medium text-red-600">
                        {sedangMenyetop ? "Menghentikan..." : "Hentikan Proses"}
                    </p>
                    <Octagon className="w-5 h-5 text-red-600 fill-red-600" />
                </button>
            </div>
        </div>
    );
}
