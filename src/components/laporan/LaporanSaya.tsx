"use client";

import { useState, type ReactNode } from "react";
import { Send } from "lucide-react";
import FormLaporan from "@/src/components/laporan/FormLaporan";
import RiwayatLaporan from "@/src/components/laporan/RiwayatLaporan";

type Props = {
    apiBase: string;
    header: ReactNode;
};

export default function LaporanSaya({ apiBase, header }: Props) {
    const [refreshKey, setRefreshKey] = useState(0);

    return (
        <div className="flex flex-col gap-5">
            {header}

            <section className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                        <Send size={18} />
                    </div>
                    <div>
                        <h2 className="text-sm font-bold text-slate-900">
                            Kirim Laporan
                        </h2>
                        <p className="text-xs text-slate-500">
                            Laporan akan masuk ke admin dan berstatus Pending.
                        </p>
                    </div>
                </div>

                <FormLaporan
                    apiBase={apiBase}
                    onSukses={() => setRefreshKey((key) => key + 1)}
                />
            </section>

            <RiwayatLaporan
                apiBase={apiBase}
                refreshKeyEksternal={refreshKey}
            />
        </div>
    );
}
