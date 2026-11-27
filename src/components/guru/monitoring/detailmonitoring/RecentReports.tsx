import SecurityTimeline, { type AktivitasMonitor } from "./RecentData";

type RecentReportsProps = {
    data: AktivitasMonitor[];
};

export default function RecentReports({ data }: RecentReportsProps) {
    return (
        <div className="bg-white w-full border border-slate-300 shadow-sm rounded-xl">
            <div className="flex justify-between items-center border-b border-slate-300 p-[10px]">
                <p className="text-[20px] font-semibold">Aktivitas</p>
                <div className="text-right">
                    <span className="text-slate-500 text-sm block">
                        {data.length} terbaru
                    </span>
                    <p className="text-[11px] text-slate-400">
                        Selengkapnya di unduhan laporan
                    </p>
                </div>
            </div>
            <div className="p-[10px]">
                <SecurityTimeline data={data} />
            </div>
        </div>
    );
}
