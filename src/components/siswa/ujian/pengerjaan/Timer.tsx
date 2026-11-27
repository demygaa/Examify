"use client";

import { useEffect, useState } from "react";
import { Timer as TimerIcon } from "lucide-react";

type TimerExamProps = {
    deadline: string;
    onHabis: () => void;
};

export default function TimerExam({ deadline, onHabis }: TimerExamProps) {
    const [sisaDetik, setSisaDetik] = useState<number | null>(null);

    useEffect(() => {
        let interval: number | undefined;

        const hitung = () => {
            const sisa = Math.max(
                0,
                Math.floor((new Date(deadline).getTime() - Date.now()) / 1000)
            );
            setSisaDetik(sisa);
            return sisa;
        };

        const penunda = window.setTimeout(() => {
            if (hitung() === 0) {
                onHabis();
                return;
            }

            interval = window.setInterval(() => {
                if (hitung() === 0) {
                    if (interval !== undefined) window.clearInterval(interval);
                    onHabis();
                }
            }, 1000);
        }, 0);

        return () => {
            window.clearTimeout(penunda);
            if (interval !== undefined) window.clearInterval(interval);
        };
    }, [deadline, onHabis]);

    const format = (nilai: number) => String(nilai).padStart(2, "0");
    const jam = sisaDetik === null ? null : Math.floor(sisaDetik / 3600);
    const menit = sisaDetik === null ? null : Math.floor((sisaDetik % 3600) / 60);
    const detik = sisaDetik === null ? null : sisaDetik % 60;

    return (
        <div
            className={`flex flex-row items-center gap-2 rounded-xl p-[10px] ${
                sisaDetik === 0 ? "bg-red-700" : "bg-slate-800"
            }`}
        >
            <TimerIcon size={30} color="white" />
            <p className="font-semibold text-white">
                {jam === null || menit === null || detik === null
                    ? "--:--:--"
                    : `${format(jam)}:${format(menit)}:${format(detik)}`}
            </p>
        </div>
    );
}
