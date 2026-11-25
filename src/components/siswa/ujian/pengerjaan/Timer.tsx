"use client";

import { useEffect, useState } from "react";
import { Timer as TimerIcon } from "lucide-react";

type TimerExamProps = {
    deadline: string;
    onHabis: () => void;
};

export default function TimerExam({ deadline, onHabis }: TimerExamProps) {
    const [sisaDetik, setSisaDetik] = useState(() =>
        Math.max(0, Math.floor((new Date(deadline).getTime() - Date.now()) / 1000))
    );

    useEffect(() => {
        const hitung = () => {
            const sisa = Math.max(
                0,
                Math.floor((new Date(deadline).getTime() - Date.now()) / 1000)
            );
            setSisaDetik(sisa);
            return sisa;
        };

        if (hitung() === 0) {
            onHabis();
            return;
        }

        const interval = window.setInterval(() => {
            if (hitung() === 0) {
                window.clearInterval(interval);
                onHabis();
            }
        }, 1000);

        return () => window.clearInterval(interval);
    }, [deadline, onHabis]);

    const format = (nilai: number) => String(nilai).padStart(2, "0");
    const jam = Math.floor(sisaDetik / 3600);
    const menit = Math.floor((sisaDetik % 3600) / 60);
    const detik = sisaDetik % 60;

    return (
        <div
            className={`flex flex-row items-center gap-2 rounded-xl p-[10px] ${
                sisaDetik === 0 ? "bg-red-700" : "bg-slate-800"
            }`}
        >
            <TimerIcon size={30} color="white" />
            <p className="font-semibold text-white">
                {format(jam)}:{format(menit)}:{format(detik)}
            </p>
        </div>
    );
}
