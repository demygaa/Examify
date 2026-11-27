"use client";

import NextImage from "next/image";
import { Pencil, Trash2 } from "lucide-react";
import {
    TIPE_SOAL_LABEL,
    tipeSoalKeEnum,
    type QuestionDraft,
} from "@/src/lib/bank-soal";

type QuestionCardProps = {
    nomor: number;
    soal: QuestionDraft;
    onEdit: () => void;
    onHapus: () => void;
};

export default function QuestionCard({
    nomor,
    soal,
    onEdit,
    onHapus,
}: QuestionCardProps) {
    const tipe = tipeSoalKeEnum(soal.tipe);
    const kunci = Array.isArray(soal.jawabanBenar) ? soal.jawabanBenar : [];

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold">
                        {nomor}
                    </span>

                    <span className="text-xs text-slate-500">
                        {TIPE_SOAL_LABEL[tipe]}
                    </span>

                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                        Bobot {soal.bobot}
                    </span>
                </div>

                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={onEdit}
                        aria-label={`Edit soal ${nomor}`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                    >
                        <Pencil size={16} />
                    </button>

                    <button
                        type="button"
                        onClick={onHapus}
                        aria-label={`Hapus soal ${nomor}`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            </div>

            <p className="mt-4 whitespace-pre-wrap text-sm font-medium text-slate-900">
                {soal.soal}
            </p>

            {soal.gambar && (
                <div className="mt-3 w-fit overflow-hidden rounded-xl border border-slate-200">
                    <NextImage
                        src={soal.gambar}
                        alt={`Gambar soal ${nomor}`}
                        width={320}
                        height={180}
                        unoptimized
                        className="h-auto max-h-48 w-full object-contain"
                    />
                </div>
            )}

            {(soal.tipe === "pilihan-ganda" ||
                soal.tipe === "pilihan-ganda-kompleks") && (
                <div className="mt-4 flex flex-col gap-2">
                    {soal.jawaban.map((item, index) => {
                        const isCorrect =
                            soal.tipe === "pilihan-ganda"
                                ? soal.jawabanBenar === index
                                : kunci.includes(index);

                        return (
                            <div
                                key={index}
                                className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-sm ${
                                    isCorrect
                                        ? "border-blue-500 bg-blue-50"
                                        : "border-slate-200"
                                }`}
                            >
                                <span className="flex h-6 w-6 items-center justify-center rounded-full border text-xs">
                                    {String.fromCharCode(65 + index)}
                                </span>

                                <span className="text-slate-700">{item}</span>
                            </div>
                        );
                    })}
                </div>
            )}

            {soal.tipe === "benar-salah" && (
                <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead className="bg-slate-50 text-xs text-slate-600">
                            <tr>
                                <th className="border-b border-slate-200 px-3 py-2 font-semibold">
                                    Pernyataan
                                </th>
                                <th className="w-24 border-b border-slate-200 px-3 py-2 text-center font-semibold">
                                    Kunci
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {soal.jawaban.map((item, index) => (
                                <tr key={index}>
                                    <td className="border-b border-slate-200 px-3 py-2 text-slate-700">
                                        {item}
                                    </td>
                                    <td className="border-b border-slate-200 px-3 py-2 text-center">
                                        <span
                                            className={`rounded px-2 py-1 text-xs font-semibold ${
                                                kunci[index] === 0
                                                    ? "bg-green-50 text-green-700"
                                                    : "bg-red-50 text-red-700"
                                            }`}
                                        >
                                            {kunci[index] === 0
                                                ? "Benar"
                                                : "Salah"}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {soal.tipe === "esai" && (
                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                    <p className="font-semibold text-slate-800">Kunci esai:</p>
                    <p className="mt-1 whitespace-pre-wrap">
                        {soal.contohJawaban}
                    </p>
                </div>
            )}
        </div>
    );
}
