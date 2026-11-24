"use client";

import { User } from "lucide-react";
import { useGuruSession } from "./GuruSessionProvider";

type HeaderProps = {
    title: string;
    description: string;
    showProfile?: boolean;
};

export default function HeaderGuru({
    title,
    description,
    showProfile = true,
}: HeaderProps) {
    const profile = useGuruSession();
    const nama = profile?.nama ?? "Guru";
    const prodi = profile?.prodi || "Mata pelajaran belum diatur";
    const nip = profile?.nip || "-";

    return (
        <header className="mb-4 flex w-full flex-col gap-3 text-black sm:mb-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
                <p className="text-xl font-bold text-slate-900 sm:text-2xl">{title}</p>
                <p className="mt-1 text-xs text-slate-500 sm:text-[15px]">{description}</p>
            </div>
            {showProfile && (
                <div className="flex shrink-0 flex-row items-center gap-2 sm:gap-3">
                    <div className="text-right">
                        <p className="text-sm font-semibold text-slate-900 sm:text-[18px]">{nama}</p>
                        <p className="text-[10px] text-slate-500 sm:text-[13px]">{prodi}</p>
                        <p className="text-[10px] text-slate-400 sm:text-[12px]">NIP {nip}</p>
                    </div>
                    <User
                        size={35}
                        className="shrink-0 rounded-full border border-slate-300 bg-white p-2 text-blue-700"
                    />
                </div>
            )}
        </header>
    );
}
