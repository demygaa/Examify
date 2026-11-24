"use client";

import { BookMarked, CalendarRange, Notebook } from "lucide-react";
import { useGuruSession } from "../GuruSessionProvider";

export default function AkunGuruCard() {
    const profile = useGuruSession();

    if (!profile) {
        return null;
    }

    const inisial = profile.nama
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((bagian) => bagian[0])
        .join("")
        .toUpperCase();

    const info = [
        {
            icon: Notebook,
            label: "Mata pelajaran",
            value: profile.prodi || "-",
        },
        {
            icon: BookMarked,
            label: "Wali kelas",
            value:
                profile.waliKelas
                    .map((kelas) => kelas.kodeKelas)
                    .join(", ") || "-",
        },
        {
            icon: CalendarRange,
            label: "Tahun ajaran",
            value: profile.tahunAjaran?.nama ?? "-",
        },
    ];

    return (
        <section className="mt-4 rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                    {inisial}
                </div>
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                        {profile.nama}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                        @{profile.username} · NIP {profile.nip ?? "-"}
                    </p>
                </div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    GURU
                </span>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {info.map((item) => (
                    <div
                        key={item.label}
                        className="flex items-start gap-2 rounded-lg bg-slate-50 p-3"
                    >
                        <item.icon
                            size={16}
                            className="mt-0.5 shrink-0 text-blue-600"
                        />
                        <div className="min-w-0">
                            <p className="text-[11px] text-slate-500">
                                {item.label}
                            </p>
                            <p className="truncate text-xs font-medium text-slate-800">
                                {item.value}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}
