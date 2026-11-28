import type { AktivitasSiswaItem } from "@/src/lib/ujian-types";

type RecentActivityProps = {
    activities: AktivitasSiswaItem[];
};

export default function RecentActivity({ activities }: RecentActivityProps) {
    if (activities.length === 0) {
        return (
            <div className="w-full p-4">
                <p className="text-sm text-slate-500">
                    Belum ada aktivitas.
                </p>
            </div>
        );
    }

    return (
        <div className="w-full p-4">
            {activities.map((activity, index) => (
                <div key={activity.id} className="relative flex gap-5">
                    <div className="relative flex w-6 shrink-0 justify-center">
                        {index !== activities.length - 1 && (
                            <div className="absolute top-6 bottom-[-8px] w-[2px] bg-slate-300" />
                        )}

                        <div className="relative z-10 h-6 w-6 rounded-full border-[3px] border-white bg-blue-600 ring-1 ring-slate-300" />
                    </div>

                    <div className="pb-8">
                        <p className="text-[15px] font-medium text-slate-800">
                            {activity.aktivitas}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                            {activity.tanggal} WIB
                        </p>
                    </div>
                </div>
            ))}
        </div>
    );
}
