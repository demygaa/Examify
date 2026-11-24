import type { LucideIcon } from "lucide-react";
import { ListPlus, Pencil, Trash2 } from "lucide-react";

type ActivityLogItem = {
    id: string;
    aktivitas: string;
    createdAt: Date | string;
};

type LastActivityProps = {
    items: ActivityLogItem[];
};

function getIcon(aktivitas: string): LucideIcon {
    const lower = aktivitas.toLowerCase();

    if (lower.includes("buat")) return ListPlus;
    if (lower.includes("perbarui") || lower.includes("edit")) return Pencil;
    if (lower.includes("hapus")) return Trash2;

    return ListPlus;
}

export default function LastActivity({
    items,
}: LastActivityProps) {
    return (
        <div className="bg-white border border-slate-200 shadow-sm text-black rounded-xl p-3 sm:p-[27px] flex flex-col gap-3 mt-[20px]">
            <p className="font-semibold text-xs sm:text-sm">Aktivitas Terakhir</p>

            {items.length === 0 ? (
                <p className="text-xs sm:text-[12px] text-slate-500">
                    Belum ada aktivitas bank soal.
                </p>
            ) : (
                items.map((activity) => {
                    const ActivityIcon = getIcon(activity.aktivitas);

                    return (
                        <div
                            key={activity.id}
                            className="flex items-center gap-2"
                        >
                            <ActivityIcon
                                size={24}
                                className="p-1.5 rounded-full shrink-0"
                                style={{
                                    backgroundColor: "#EDEDF9",
                                    color: "blue",
                                }}
                            />

                            <div className="flex-1 min-w-0">
                                <p className="font-semibold truncate line-clamp-1">
                                    {activity.aktivitas}
                                </p>
                                <p className="text-xs sm:text-[12px] text-slate-500 line-clamp-1">
                                    {new Date(activity.createdAt).toLocaleString(
                                        "id-ID"
                                    )}
                                </p>
                            </div>
                        </div>
                    );
                })
            )}
        </div>
    );
}
