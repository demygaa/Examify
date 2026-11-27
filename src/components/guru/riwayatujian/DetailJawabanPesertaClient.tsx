"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
    ArrowLeft,
    CheckCircle2,
    Loader2,
    Save,
    Search,
} from "lucide-react";
import { parseUmpanBalikAi } from "@/src/lib/grading/umpan-balik-ai";
import { formatAngka } from "@/src/lib/riwayat-ujian";
import type {
    DetailJawabanPeserta,
    HasilPesertaRingkas,
} from "@/src/lib/ujian-types";

type DetailJawabanPesertaClientProps = {
    ujianId: string;
    judulUjian: string;
    peserta: HasilPesertaRingkas;
    jawabanAwal: DetailJawabanPeserta[];
};

type ResponsApi = {
    success: boolean;
    message?: string;
    data?: { skor: number };
};

const labelTipe: Record<DetailJawabanPeserta["tipe"], string> = {
    PILIHAN_GANDA: "Pilihan ganda",
    PILIHAN_GANDA_KOMPLEKS: "Pilihan ganda kompleks",
    BENAR_SALAH: "Benar / salah",
    ESAI: "Esai",
};

const labelStatus: Record<DetailJawabanPeserta["statusKoreksi"], string> = {
    BELUM: "Belum dinilai",
    OTOMATIS: "Otomatis",
    DIKOREKSI_AI: "Dikoreksi AI",
    DIVERIFIKASI_GURU: "Diverifikasi guru",
};

const gayaStatus: Record<DetailJawabanPeserta["statusKoreksi"], string> = {
    BELUM: "bg-amber-100 text-amber-700",
    OTOMATIS: "bg-slate-100 text-slate-600",
    DIKOREKSI_AI: "bg-blue-100 text-blue-700",
    DIVERIFIKASI_GURU: "bg-green-100 text-green-700",
};

function teksJawaban(item: DetailJawabanPeserta) {
    if (item.tipe === "ESAI") return item.teksJawaban || "-";

    if (
        item.tipe === "PILIHAN_GANDA" ||
        item.tipe === "PILIHAN_GANDA_KOMPLEKS"
    ) {
        const dipilih = item.opsi.filter((opsi) => opsi.dipilih);
        if (dipilih.length === 0) return "Tidak dijawab";
        return dipilih.map((opsi) => `${opsi.label}. ${opsi.teks}`).join("\n");
    }

    const dijawab = item.pernyataan.filter((pernyataan) => pernyataan.dijawab);
    if (dijawab.length === 0) return "Tidak dijawab";
    return dijawab
        .map(
            (pernyataan) =>
                `${pernyataan.teks}: ${pernyataan.jawaban ? "Benar" : "Salah"}`
        )
        .join("\n");
}

function teksKunci(item: DetailJawabanPeserta) {
    if (item.tipe === "ESAI") return item.kunciEsai || "-";

    if (
        item.tipe === "PILIHAN_GANDA" ||
        item.tipe === "PILIHAN_GANDA_KOMPLEKS"
    ) {
        const benar = item.opsi.filter((opsi) => opsi.isBenar);
        if (benar.length === 0) return "-";
        return benar.map((opsi) => `${opsi.label}. ${opsi.teks}`).join("\n");
    }

    return item.pernyataan
        .map(
            (pernyataan) =>
                `${pernyataan.teks}: ${pernyataan.kunci ? "Benar" : "Salah"}`
        )
        .join("\n");
}

export default function DetailJawabanPesertaClient({
    ujianId,
    judulUjian,
    peserta,
    jawabanAwal,
}: DetailJawabanPesertaClientProps) {
    const router = useRouter();
    const [jawaban, setJawaban] = useState(jawabanAwal);
    const [query, setQuery] = useState("");
    const [pesan, setPesan] = useState<{ teks: string; sukses: boolean } | null>(
        null
    );
    const [skorForm, setSkorForm] = useState<Record<string, string>>({});
    const [menyimpanId, setMenyimpanId] = useState<string | null>(null);

    const jawabanTampil = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return jawaban;
        return jawaban.filter(
            (item) =>
                `soal ${item.nomorSoal}`.includes(q) ||
                labelTipe[item.tipe].toLowerCase().includes(q) ||
                item.pertanyaan.toLowerCase().includes(q)
        );
    }, [jawaban, query]);

    const skorDiperoleh = jawaban.reduce(
        (total, item) => total + (item.skor ?? 0),
        0
    );
    const bobotTotal = jawaban.reduce((total, item) => total + item.bobot, 0);

    async function simpanSkor(item: DetailJawabanPeserta) {
        const angka = Number(
            skorForm[item.jawabanSiswaId] ?? String(item.skor ?? 0)
        );

        if (
            !Number.isFinite(angka) ||
            angka < 0 ||
            angka > item.bobot ||
            Math.round(angka * 100) / 100 !== angka
        ) {
            setPesan({
                teks: `Skor harus antara 0 dan ${formatAngka(item.bobot)} dengan maksimal 2 angka desimal`,
                sukses: false,
            });
            return;
        }

        setMenyimpanId(item.jawabanSiswaId);
        setPesan(null);

        try {
            const respons = await fetch(
                `/api/guru/history/${ujianId}/jawaban/${item.jawabanSiswaId}`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ skor: angka }),
                }
            );
            const hasil = (await respons.json()) as ResponsApi;

            if (!respons.ok || !hasil.success || !hasil.data) {
                throw new Error(hasil.message ?? "Gagal menyimpan skor");
            }

            const skorTersimpan = hasil.data.skor;
            setJawaban((saatIni) =>
                saatIni.map((jawabanItem) =>
                    jawabanItem.jawabanSiswaId === item.jawabanSiswaId
                        ? {
                              ...jawabanItem,
                              skor: skorTersimpan,
                              statusKoreksi: "DIVERIFIKASI_GURU",
                          }
                        : jawabanItem
                )
            );
            setPesan({ teks: "Skor berhasil disimpan.", sukses: true });
            router.refresh();
        } catch (error) {
            setPesan({
                teks: error instanceof Error ? error.message : "Gagal menyimpan skor",
                sukses: false,
            });
        } finally {
            setMenyimpanId(null);
        }
    }

    return (
        <div className="min-h-screen w-full min-w-0 rounded-xl bg-[#F7F8FC] px-3 py-4 sm:px-6 sm:py-5">
            <Link
                className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                href={`/guru/history/detailhasil/${ujianId}`}
            >
                <ArrowLeft size={14} />
                Kembali ke detail hasil
            </Link>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-sm font-medium text-slate-800 sm:text-base">
                        Detail Jawaban Peserta
                    </h1>
                    <p className="mt-2 text-xs text-slate-500">
                        {judulUjian} · {peserta.nama} · NIS {peserta.nis ?? "-"}
                    </p>
                </div>
                <span className="w-fit rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                    Nilai {formatAngka(peserta.nilai)}
                </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-300 bg-white px-4 py-3">
                    <p className="text-[11px] text-slate-500">Jumlah jawaban</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                        {formatAngka(jawaban.length)}
                    </p>
                </div>
                <div className="rounded-xl border border-slate-300 bg-white px-4 py-3">
                    <p className="text-[11px] text-slate-500">Skor diperoleh</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                        {formatAngka(skorDiperoleh)} / {formatAngka(bobotTotal)}
                    </p>
                </div>
                <div className="rounded-xl border border-slate-300 bg-white px-4 py-3">
                    <p className="text-[11px] text-slate-500">Status koreksi</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                        {labelStatus[peserta.statusKoreksi]}
                    </p>
                </div>
                <div className="rounded-xl border border-slate-300 bg-white px-4 py-3">
                    <p className="text-[11px] text-slate-500">Selesai</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                        {peserta.selesaiAt ? "Ya" : "-"}
                    </p>
                </div>
            </div>

            <div className="mt-5 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
                <div className="relative max-w-sm">
                    <Search
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        size={16}
                    />
                    <input
                        aria-label="Cari jawaban"
                        className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Cari nomor soal, tipe, atau pertanyaan..."
                        type="search"
                        value={query}
                    />
                </div>

                {pesan && (
                    <div
                        className={`mt-4 rounded-xl border px-4 py-3 text-xs ${
                            pesan.sukses
                                ? "border-green-200 bg-green-50 text-green-700"
                                : "border-red-200 bg-red-50 text-red-700"
                        }`}
                    >
                        {pesan.teks}
                    </div>
                )}

                {jawabanTampil.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-10 text-center text-xs text-slate-500">
                        {jawaban.length === 0
                            ? "Peserta ini belum memiliki jawaban tersimpan."
                            : "Tidak ada jawaban yang cocok."}
                    </div>
                ) : (
                    <div className="mt-4 space-y-4">
                        {jawabanTampil.map((item) => {
                            const umpanBalik = parseUmpanBalikAi(
                                item.umpanBalikAi
                            );
                            const sedangDisimpan =
                                menyimpanId === item.jawabanSiswaId;

                            return (
                                <div
                                    className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4"
                                    key={item.jawabanSiswaId}
                                >
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                        <div>
                                            <p className="text-xs font-semibold text-slate-800">
                                                Soal {item.nomorSoal} ·{" "}
                                                {labelTipe[item.tipe]}
                                            </p>
                                            <p className="mt-1 text-[11px] text-slate-500">
                                                Bobot {formatAngka(item.bobot)}
                                                {item.ragu ? " · Ragu-ragu" : ""}
                                            </p>
                                        </div>
                                        <span
                                            className={`w-fit rounded-full px-2 py-1 text-[10px] font-medium ${gayaStatus[item.statusKoreksi]}`}
                                        >
                                            {labelStatus[item.statusKoreksi]}
                                        </span>
                                    </div>

                                    <div className="mt-3 grid grid-cols-1 gap-3 text-xs lg:grid-cols-2">
                                        <div className="rounded-xl bg-white p-3">
                                            <p className="font-semibold text-slate-800">
                                                Pertanyaan
                                            </p>
                                            <p className="mt-1 whitespace-pre-wrap break-words text-slate-600">
                                                {item.pertanyaan}
                                            </p>
                                        </div>
                                        <div className="rounded-xl bg-white p-3">
                                            <p className="font-semibold text-slate-800">
                                                Jawaban siswa
                                            </p>
                                            <p className="mt-1 whitespace-pre-wrap break-words text-slate-600">
                                                {teksJawaban(item)}
                                            </p>
                                        </div>
                                        <div className="rounded-xl bg-white p-3 lg:col-span-2">
                                            <p className="font-semibold text-slate-800">
                                                Kunci jawaban
                                            </p>
                                            <p className="mt-1 whitespace-pre-wrap break-words text-slate-600">
                                                {teksKunci(item)}
                                            </p>
                                        </div>
                                    </div>

                                    {item.tipe === "ESAI" &&
                                        item.skorAi !== null && (
                                            <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-[11px] text-slate-600">
                                                <p className="font-semibold text-slate-800">
                                                    Skor AI: {formatAngka(item.skorAi)}%
                                                </p>
                                                {umpanBalik?.feedback && (
                                                    <p className="mt-1 break-words">
                                                        {umpanBalik.feedback}
                                                    </p>
                                                )}
                                            </div>
                                        )}

                                    <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:items-end">
                                        <div className="w-full sm:max-w-[200px]">
                                            <label
                                                className="mb-1 block text-[11px] font-medium text-slate-600"
                                                htmlFor={`skor-peserta-${item.jawabanSiswaId}`}
                                            >
                                                Skor (maks {formatAngka(item.bobot)})
                                            </label>
                                            <input
                                                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs outline-none focus:border-blue-500"
                                                id={`skor-peserta-${item.jawabanSiswaId}`}
                                                max={item.bobot}
                                                min={0}
                                                onChange={(event) =>
                                                    setSkorForm((saatIni) => ({
                                                        ...saatIni,
                                                        [item.jawabanSiswaId]:
                                                            event.target.value,
                                                    }))
                                                }
                                                step={0.01}
                                                type="number"
                                                value={
                                                    skorForm[
                                                        item.jawabanSiswaId
                                                    ] ?? String(item.skor ?? 0)
                                                }
                                            />
                                        </div>
                                        <button
                                            className="flex h-9 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                            disabled={sedangDisimpan}
                                            onClick={() => simpanSkor(item)}
                                            type="button"
                                        >
                                            {sedangDisimpan ? (
                                                <Loader2
                                                    className="animate-spin"
                                                    size={14}
                                                />
                                            ) : (
                                                <Save size={14} />
                                            )}
                                            Simpan skor
                                        </button>
                                        {item.statusKoreksi ===
                                            "DIVERIFIKASI_GURU" && (
                                            <span className="flex items-center gap-1 text-[11px] text-green-700">
                                                <CheckCircle2 size={14} />
                                                Skor final
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
