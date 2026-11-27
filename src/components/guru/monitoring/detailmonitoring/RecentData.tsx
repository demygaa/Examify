import {
    AlertTriangle,
    EyeOff,
    MonitorOff,
} from "lucide-react";

export type AktivitasMonitor = {
    id: string;
    title: string;
    icon: "tab" | "fullscreen" | "lainnya";
    waktu?: string;
};

type Props = {
    data: AktivitasMonitor[];
};

export default function SecurityTimeline({ data }: Props) {
    if (data.length === 0) {
        return (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-center text-xs text-slate-500">
                Belum ada aktivitas mencurigakan yang tercatat.
            </div>
        );
    }

    return (
        <div className="bg-white border border-slate-300 rounded-xl shadow-sm p-5">
            <div className="relative">
                <div className="absolute left-[9px] top-2 bottom-2 w-[2px] bg-slate-300" />

                <div className="flex flex-col gap-6">
                    {data.map((activity) => {
                        const Icon =
                            activity.icon === "tab"
                                ? AlertTriangle
                                : activity.icon === "fullscreen"
                                  ? MonitorOff
                                  : EyeOff;

                        return (
                            <div
                                key={activity.id}
                                className="relative flex items-start gap-3"
                            >
                                <div className="relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-100">
                                    <Icon
                                        size={12}
                                        className="text-red-500"
                                    />
                                </div>

                                <div className="min-w-0">
                                    <p className="text-red-600 font-semibold text-[13px]">
                                        {activity.title}
                                    </p>
                                    {activity.waktu && (
                                        <p className="text-[11px] text-slate-500">
                                            {activity.waktu} WIB
                                        </p>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
