"use client";

import { useState } from "react";
import { Loader2, Save, Sparkles } from "lucide-react";
import { persentaseSkor } from "@/src/lib/grading/nilai-ujian";
import { parseRubrik } from "@/src/lib/grading/rubrik";
import { parseUmpanBalikAi } from "@/src/lib/grading/umpan-balik-ai";
import { formatAngka } from "@/src/lib/riwayat-ujian";
import type { DetailJawabanEsai } from "@/src/lib/ujian-types";

type KoreksiEsaiPanelProps = {
    ujianId: string;
    jawaban: DetailJawabanEsai[];
    onUpdated: () => void;
};

type ResponsApi = {
    success: boolean;
    message?: string;
    data?: {
        total?: number;
        berhasil?: number;
        gagal?: number;
        sisa?: number;
        detailGagal?: { nama: string; pesan: string }[];
    };
};

const labelStatus: Record<DetailJawabanEsai["statusKoreksi"], string> = {
    BELUM: "Belum dinilai",
    OTOMATIS: "Otomatis",
    DIKOREKSI_AI: "Dikoreksi AI",
    DIVERIFIKASI_GURU: "Diverifikasi guru",
};

const gayaStatus: Record<DetailJawabanEsai["statusKoreksi"], string> = {
    BELUM: "bg-amber-100 text-amber-700",
    OTOMATIS: "bg-slate-100 text-slate-600",
    DIKOREKSI_AI: "bg-blue-100 text-blue-700",
    DIVERIFIKASI_GURU: "bg-green-100 text-green-700",
};

function persentaseAwal(item: DetailJawabanEsai) {
    return item.skor !== null
        ? persentaseSkor(item.skor, item.bobot)
        : (item.skorAi ?? 0);
}

export default function KoreksiEsaiPanel({
    ujianId,
    jawaban,
    onUpdated,
}: KoreksiEsaiPanelProps) {
    const [memprosesSemua, setMemprosesSemua] = useState(false);
    const [jawabanDiproses, setJawabanDiproses] = useState<string | null>(null);
    const [progres, setProgres] = useState<{ selesai: number; total: number } | null>(
        null
    );
    const [skorForm, setSkorForm] = useState<Record<string, string>>({});
    const [pesan, setPesan] = useState<{ teks: string; sukses: boolean } | null>(
        null
    );

    async function nilaiDenganAi(ids?: string[], paksa = false) {
        const autoLanjut = !ids && !paksa;
        const totalProgres = jawaban.length;

        if (ids && ids.length > 0) {
            setJawabanDiproses(ids[0]);
        } else {
            setMemprosesSemua(true);
        }
        setPesan(null);
        if (autoLanjut) {
            setProgres({ selesai: 0, total: totalProgres });
        }

        try {
            let sisa = 0;
            let totalBerhasil = 0;
            let totalGagal = 0;
            let selesai = 0;

            do {
                const respons = await fetch(
                    `/api/guru/history/${ujianId}/nilai-ai`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            ...(ids ? { jawabanIds: ids } : {}),
                            paksa,
                        }),
                    }
                );
                const hasil = (await respons.json()) as ResponsApi;

                if (!respons.ok || !hasil.success) {
                    throw new Error(hasil.message ?? "Gagal menilai jawaban");
                }

                const berhasilBatch = hasil.data?.berhasil ?? 0;
                totalBerhasil += berhasilBatch;
                totalGagal += hasil.data?.gagal ?? 0;
                sisa = hasil.data?.sisa ?? 0;

                if (autoLanjut) {
                    selesai += berhasilBatch;
                    setProgres({
                        selesai: Math.min(selesai, totalProgres),
                        total: totalProgres,
                    });
                }

                if (autoLanjut && sisa > 0 && berhasilBatch === 0) {
                    throw new Error(
                        "Tidak ada jawaban yang berhasil dinilai pada kumpulan ini."
                    );
                }
            } while (autoLanjut && sisa > 0);

            setPesan({
                teks: `${totalBerhasil} jawaban berhasil dinilai${totalGagal > 0 ? `, ${totalGagal} gagal` : ""}.`,
                sukses: totalGagal === 0,
            });
            onUpdated();
        } catch (error) {
            setPesan({
                teks: error instanceof Error ? error.message : "Gagal menilai jawaban",
                sukses: false,
            });
        } finally {
            setProgres(null);
            setJawabanDiproses(null);
            setMemprosesSemua(false);
        }
    }

    async function simpanSkor(item: DetailJawabanEsai) {
        const angka = Number(
            skorForm[item.jawabanSiswaId] ?? String(persentaseAwal(item))
        );

        if (!Number.isFinite(angka) || angka < 0 || angka > 100) {
            setPesan({
                teks: "Skor harus berupa angka antara 0 sampai 100",
                sukses: false,
            });
            return;
        }

        setJawabanDiproses(item.jawabanSiswaId);
        setPesan(null);

        try {
            const respons = await fetch(
                `/api/guru/history/${ujianId}/jawaban/${item.jawabanSiswaId}`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ skorPersentase: angka }),
                }
            );
            const hasil = (await respons.json()) as ResponsApi;

            if (!respons.ok || !hasil.success) {
                throw new Error(hasil.message ?? "Gagal menyimpan skor");
            }

            setPesan({ teks: "Skor esai berhasil disimpan.", sukses: true });
            onUpdated();
        } catch (error) {
            setPesan({
                teks: error instanceof Error ? error.message : "Gagal menyimpan skor",
                sukses: false,
            });
        } finally {
            setJawabanDiproses(null);
        }
    }

    return (
        <div className="mt-5 space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xs font-medium text-slate-800">
                        Koreksi Esai dengan AI
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                        {jawaban.length} jawaban esai dari peserta yang sudah
                        menyelesaikan ujian. Penilaian ulang hanya mengubah jawaban
                        esai.
                    </p>
                </div>

                <button
                    className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={memprosesSemua || jawaban.length === 0}
                    onClick={() => nilaiDenganAi()}
                    type="button"
                >
                    {memprosesSemua ? (
                        <Loader2 className="animate-spin" size={15} />
                    ) : (
                        <Sparkles size={15} />
                    )}
                    Nilai semua dengan AI
                </button>
            </div>

            {progres && (
                <div
                    aria-live="polite"
                    className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs text-blue-700"
                    role="status"
                >
                    Menilai {progres.selesai}/{progres.total} jawaban...
                </div>
            )}

            {pesan && (
                <div
                    className={`rounded-xl border px-4 py-3 text-xs ${
                        pesan.sukses
                            ? "border-green-200 bg-green-50 text-green-700"
                            : "border-red-200 bg-red-50 text-red-700"
                    }`}
                >
                    {pesan.teks}
                </div>
            )}

            {jawaban.length === 0 ? (
                <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-xs text-slate-500 shadow-sm">
                    Tidak ada jawaban esai pada ujian ini.
                </div>
            ) : (
                jawaban.map((item) => {
                    const penilaian = parseUmpanBalikAi(item.umpanBalikAi);
                    const daftarRubrik = parseRubrik(item.rubrik);
                    const sedangDiproses = jawabanDiproses === item.jawabanSiswaId;

                    return (
                        <div
                            className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
                            key={item.jawabanSiswaId}
                        >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <p className="text-xs font-semibold text-slate-800">
                                        Soal {item.nomorSoal} · {item.nama}
                                    </p>
                                    <p className="mt-1 text-[11px] text-slate-500">
                                        NIS {item.nis ?? "-"} · Bobot {formatAngka(item.bobot)}
                                    </p>
                                </div>
                                <span
                                    className={`w-fit rounded-full px-2 py-1 text-[10px] font-medium ${gayaStatus[item.statusKoreksi]}`}
                                >
                                    {labelStatus[item.statusKoreksi]}
                                </span>
                            </div>

                            <div className="mt-4 grid grid-cols-1 gap-3 text-xs lg:grid-cols-2">
                                <div className="rounded-xl bg-slate-50 p-3">
                                    <p className="font-semibold text-slate-800">Pertanyaan</p>
                                    <p className="mt-1 whitespace-pre-wrap text-slate-600">
                                        {item.pertanyaan}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-slate-50 p-3">
                                    <p className="font-semibold text-slate-800">Kunci esai</p>
                                    <p className="mt-1 whitespace-pre-wrap text-slate-600">
                                        {item.kunciEsai || "-"}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-slate-50 p-3 lg:col-span-2">
                                    <p className="font-semibold text-slate-800">Jawaban siswa</p>
                                    <p className="mt-1 whitespace-pre-wrap text-slate-600">
                                        {item.teksJawaban || "-"}
                                    </p>
                                </div>
                            </div>

                            {penilaian && (
                                <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-xs font-semibold text-slate-800">
                                            Penilaian AI
                                        </p>
                                        {item.skorAi !== null && (
                                            <p className="text-xs font-semibold text-blue-700">
                                                {formatAngka(item.skorAi)}%
                                            </p>
                                        )}
                                    </div>

                                    {penilaian.kriteria.length > 0 && (
                                        <ul className="mt-3 space-y-2">
                                            {penilaian.kriteria.map((kriteria, index) => {
                                                const batas = daftarRubrik.find(
                                                    (rubrik) => rubrik.id === kriteria.id
                                                );
                                                return (
                                                    <li
                                                        className="rounded-lg bg-white p-3"
                                                        key={`${kriteria.id}-${index}`}
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <p className="text-[11px] font-medium text-slate-800">
                                                                {batas?.kriteria ?? kriteria.id}
                                                            </p>
                                                            <p className="text-[11px] text-slate-600">
                                                                {formatAngka(kriteria.skor)} /{" "}
                                                                {formatAngka(
                                                                    batas?.skorMaks ?? 0
                                                                )}
                                                            </p>
                                                        </div>
                                                        {kriteria.alasan && (
                                                            <p className="mt-1 text-[11px] text-slate-500">
                                                                {kriteria.alasan}
                                                            </p>
                                                        )}
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}

                                    {penilaian.feedback && (
                                        <p className="mt-3 text-[11px] text-slate-600">
                                            {penilaian.feedback}
                                        </p>
                                    )}
                                </div>
                            )}

                            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-end">
                                <div className="w-full sm:max-w-[180px]">
                                    <label
                                        className="mb-1 block text-[11px] font-medium text-slate-600"
                                        htmlFor={`skor-${item.jawabanSiswaId}`}
                                    >
                                        Skor guru (%)
                                    </label>
                                    <input
                                        className="h-10 w-full rounded-lg border border-slate-300 px-3 text-xs outline-none focus:border-blue-500"
                                        id={`skor-${item.jawabanSiswaId}`}
                                        max={100}
                                        min={0}
                                        onChange={(event) =>
                                            setSkorForm((saatIni) => ({
                                                ...saatIni,
                                                [item.jawabanSiswaId]: event.target.value,
                                            }))
                                        }
                                        step={0.01}
                                        type="number"
                                        value={
                                            skorForm[item.jawabanSiswaId] ??
                                            String(persentaseAwal(item))
                                        }
                                    />
                                </div>
                                <button
                                    className="flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                                    disabled={sedangDiproses}
                                    onClick={() =>
                                        nilaiDenganAi([item.jawabanSiswaId], true)
                                    }
                                    type="button"
                                >
                                    {sedangDiproses ? (
                                        <Loader2 className="animate-spin" size={14} />
                                    ) : (
                                        <Sparkles size={14} />
                                    )}
                                    Nilai AI
                                </button>
                                <button
                                    className="flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    disabled={sedangDiproses}
                                    onClick={() => simpanSkor(item)}
                                    type="button"
                                >
                                    <Save size={14} />
                                    Simpan skor
                                </button>
                            </div>
                        </div>
                    );
                })
            )}
        </div>
    );
}
