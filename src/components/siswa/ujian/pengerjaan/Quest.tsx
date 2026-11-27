"use client";

import Image from "next/image";
import { Info } from "lucide-react";
import AnswerOption from "./Answer";
import { TIPE_SOAL_LABEL } from "@/src/lib/bank-soal";
import type { NilaiJawaban, SoalTampil } from "@/src/lib/ujian-types";

type QuestProps = {
    soal: SoalTampil;
    nomor: number;
    total: number;
    jawaban: NilaiJawaban | undefined;
    onJawaban: (nilai: NilaiJawaban) => void;
    onBlurJawaban?: () => void;
    disabled?: boolean;
};

function pilihanTunggal(nilai: NilaiJawaban | undefined) {
    return typeof nilai === "string" ? nilai : "";
}

function pilihanGanda(nilai: NilaiJawaban | undefined) {
    return Array.isArray(nilai) ? nilai : [];
}

function nilaiBenarSalah(nilai: NilaiJawaban | undefined): Record<string, boolean> {
    return nilai && typeof nilai === "object" && !Array.isArray(nilai) ? nilai : {};
}

function teksEsai(nilai: NilaiJawaban | undefined) {
    return typeof nilai === "string" ? nilai : "";
}

export default function Quest({
    soal,
    nomor,
    total,
    jawaban,
    onJawaban,
    onBlurJawaban,
    disabled = false,
}: QuestProps) {
    const tunggal = pilihanTunggal(jawaban);
    const ganda = pilihanGanda(jawaban);
    const benarSalah = nilaiBenarSalah(jawaban);

    return (
        <div className="bg-white p-4 sm:p-[20px] mt-4 sm:mt-[20px] rounded-xl">
            <div className="flex flex-row justify-between items-center gap-2">
                <p className="bg-blue-200 text-blue-700 font-semibold px-2.5 sm:px-3 py-1 w-fit rounded-xl border border-slate-300 text-sm sm:text-base">
                    Pertanyaan {nomor}
                </p>
                <p className="text-xs text-slate-400 sm:text-sm">Dari {total} soal</p>
            </div>

            <div className="w-full mt-4 sm:mt-[20px]">
                <p className="min-w-0 whitespace-pre-line text-black text-base sm:text-[18px] lg:text-[20px]">
                    {soal.pertanyaan}
                </p>
                {soal.gambarUrl && (
                    <div className="mt-4 w-fit overflow-hidden rounded-lg border border-slate-200">
                        <Image
                            src={soal.gambarUrl}
                            alt={`Gambar soal ${nomor}`}
                            width={480}
                            height={280}
                            unoptimized
                            className="h-auto max-h-72 w-full object-contain"
                        />
                    </div>
                )}
                <p className="mt-2 text-xs text-slate-400">
                    {TIPE_SOAL_LABEL[soal.tipe]} · Bobot {soal.bobot}
                </p>
            </div>

            {(soal.tipe === "PILIHAN_GANDA" ||
                soal.tipe === "PILIHAN_GANDA_KOMPLEKS") && (
                <div className="flex flex-col gap-2 sm:gap-3 mt-4 sm:mt-[20px]">
                    {soal.tipe === "PILIHAN_GANDA_KOMPLEKS" && (
                        <p className="text-xs text-slate-500 sm:text-sm">
                            Pilih semua jawaban yang benar.
                        </p>
                    )}
                    {soal.opsi.map((opsi) => {
                        const dipilih =
                            soal.tipe === "PILIHAN_GANDA"
                                ? tunggal === opsi.id
                                : ganda.includes(opsi.id);

                        return (
                            <AnswerOption
                                key={opsi.id}
                                label={opsi.label}
                                answer={opsi.teks}
                                gambarUrl={opsi.gambarUrl}
                                selected={dipilih}
                                disabled={disabled}
                                onClick={() => {
                                    if (soal.tipe === "PILIHAN_GANDA") {
                                        onJawaban(opsi.id);
                                        return;
                                    }
                                    onJawaban(
                                        dipilih
                                            ? ganda.filter((id) => id !== opsi.id)
                                            : [...ganda, opsi.id]
                                    );
                                }}
                            />
                        );
                    })}
                </div>
            )}

            {soal.tipe === "BENAR_SALAH" && (
                <div className="flex flex-col gap-3 mt-4 sm:mt-[20px]">
                    {soal.pernyataan.map((pernyataan, index) => {
                        const nilai = benarSalah[pernyataan.id];

                        return (
                            <div
                                key={pernyataan.id}
                                className="rounded-xl border border-slate-200 p-3 sm:p-4"
                            >
                                <p className="text-sm sm:text-base text-slate-700">
                                    <span className="mr-2 font-semibold">{index + 1}.</span>
                                    {pernyataan.teks}
                                </p>
                                <div className="mt-3 flex gap-2">
                                    {(["Benar", "Salah"] as const).map((label, pilihan) => {
                                        const aktif = nilai === (pilihan === 0);

                                        return (
                                            <button
                                                key={label}
                                                type="button"
                                                disabled={disabled}
                                                aria-pressed={aktif}
                                                onClick={() =>
                                                    onJawaban({
                                                        ...benarSalah,
                                                        [pernyataan.id]: pilihan === 0,
                                                    })
                                                }
                                                className={`flex-1 rounded-lg border-2 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                                    aktif
                                                        ? "border-blue-600 bg-blue-50 text-blue-700"
                                                        : "border-slate-300 text-slate-600 hover:border-blue-400"
                                                }`}
                                            >
                                                {label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {soal.tipe === "ESAI" && (
                <div className="mt-4 sm:mt-[20px]">
                    <textarea
                        value={teksEsai(jawaban)}
                        onChange={(event) => onJawaban(event.target.value)}
                        onBlur={onBlurJawaban}
                        disabled={disabled}
                        rows={6}
                        placeholder="Tuliskan jawaban Anda di sini..."
                        className="w-full rounded-xl border-2 border-slate-300 p-3 text-sm sm:text-base outline-none focus:border-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
                    />
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <Info size={14} />
                        Jawaban esai akan dikoreksi oleh guru.
                    </p>
                </div>
            )}
        </div>
    );
}
