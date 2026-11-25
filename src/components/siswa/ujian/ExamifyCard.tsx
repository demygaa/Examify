import React from "react";
import Link from "next/link";
import { UserRound, Timer, Calendar, ListOrdered } from "lucide-react";
import type { StatusUjianLabel } from "@/src/lib/ujian-types";

type ExamifyCardProps = {
    id: string;
    status: StatusUjianLabel;
    mapel: string;
    judul: string;
    kelas: string;
    timer: string;
    schedule: string;
    jumlahSoal: number;
};

export default function ExamifyCard({
    id,
    status,
    mapel,
    judul,
    kelas,
    timer,
    schedule,
    jumlahSoal,
}: ExamifyCardProps) {
    const isActive = status === "BERLANGSUNG";
    const isDone = status === "SELESAI";

    return (
        <div
            className={`w-full h-[351px] flex flex-col gap-2 bg-white mt-4 lg:mt-[30px] p-5 sm:p-[27px] rounded-xl ${
                isActive ? "border border-blue-400" : "border border-slate-300"
            }`}
        >
            <div className="flex flex-row justify-between">
                <div>
                    {isActive ? (
                        <span className="bg-blue-200 h-fit text-blue-700 px-[9px] py-[4.5px] font-bold text-[12px] rounded-[5px]">
                            {status}
                        </span>
                    ) : isDone ? (
                        <span className="bg-emerald-100 h-fit text-emerald-700 px-[9px] py-[4.5px] font-bold text-[12px] rounded-[5px]">
                            SELESAI
                        </span>
                    ) : (
                        <span className="bg-slate-200 h-fit text-slate-500 px-[9px] py-[4.5px] font-bold text-[12px] rounded-[5px]">
                            {status}
                        </span>
                    )}
                </div>
                <div>
                    <div className="flex flex-col justify-end items-center">
                        <span className="text-slate-700 font-semibold text-[13px]">
                            MATAPELAJARAN
                        </span>
                        <span
                            className={`self-end text-[13px] font-bold ${
                                isActive ? "text-blue-700" : "text-slate-700"
                            }`}
                        >
                            {mapel}
                        </span>
                    </div>
                </div>
            </div>
            <div>
                <p className="text-lg sm:text-[22px] font-semibold text-black line-clamp-2">
                    {judul}
                </p>
                <div className="flex flex-row gap-4 mt-[5px] items-center flex-wrap">
                    <div className="flex flex-row gap-2 items-center">
                        <UserRound size={20} className="text-slate-500" />
                        <p className="text-slate-500 text-[14px] font-medium">
                            Kelas {kelas}
                        </p>
                    </div>
                    <div className="flex flex-row gap-2 items-center">
                        <ListOrdered size={20} className="text-slate-500" />
                        <p className="text-slate-500 text-[14px] font-medium">
                            {jumlahSoal} Soal
                        </p>
                    </div>
                </div>
            </div>
            <div className="flex mt-[10px] flex-row justify-between">
                <div className="flex flex-col gap-2 w-1/2">
                    <div className="flex flex-row gap-2 mt-[12px]">
                        <Timer size={20} className="text-slate-800" />
                        <p className="text-slate-700 font-semibold">DURASI</p>
                    </div>
                    <p className="text-lg sm:text-[20px] text-black font-bold">{timer}</p>
                </div>
                <div className="flex flex-col gap-2 w-1/2">
                    <div className="flex flex-row gap-2 mt-[12px]">
                        <Calendar size={20} className="text-slate-800" />
                        <p className="text-slate-700 font-semibold">JADWAL</p>
                    </div>
                    <p className="text-lg sm:text-[20px] text-black font-bold">{schedule}</p>
                </div>
            </div>
            <div className="mt-auto">
                {isActive ? (
                    <Link
                        href={`/siswa/ujian/${id}`}
                        className="block w-full rounded-lg bg-blue-600 py-3 text-center font-semibold text-white"
                    >
                        Mulai Ujian
                    </Link>
                ) : (
                    <button
                        disabled
                        className="w-full rounded-lg bg-slate-200 py-3 text-center font-semibold text-slate-500"
                    >
                        {isDone ? "Sudah Selesai" : "Belum Dimulai"}
                    </button>
                )}
            </div>
        </div>
    );
}
