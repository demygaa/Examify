"use client";

import { useState } from "react";
import NextImage from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    ArrowLeft,
    ArrowRight,
    Check,
    Copy,
    Edit,
    Eye,
    Trash2,
} from "lucide-react";
import {
    TIPE_SOAL_LABEL,
    previewKePayload,
    type BankSoalPreview,
    type StatusSimpan,
} from "@/src/lib/bank-soal";
import { parseRubrik } from "@/src/lib/grading/rubrik";

type QuestionPreviewProps = {
    bankSoal: BankSoalPreview;
};

type Mode = "guru" | "peserta";

type AksiResponse = {
    success: boolean;
    message?: string;
    data?: { id: string };
};

export default function QuestionPreview({ bankSoal }: QuestionPreviewProps) {
    const router = useRouter();
    const [mode, setMode] = useState<Mode>("guru");
    const [nomor, setNomor] = useState(0);
    const [jawabanTunggal, setJawabanTunggal] = useState<
        Record<string, string>
    >({});
    const [jawabanGanda, setJawabanGanda] = useState<Record<string, string[]>>(
        {}
    );
    const [jawabanBenarSalah, setJawabanBenarSalah] = useState<
        Record<string, Record<string, "benar" | "salah">>
    >({});
    const [jawabanEsai, setJawabanEsai] = useState<Record<string, string>>({});
    const [loadingAksi, setLoadingAksi] = useState(false);
    const [aksiError, setAksiError] = useState("");

    const soal = bankSoal.soal[nomor];
    const totalSoal = bankSoal.soal.length;

    const toggleJawabanGanda = (soalId: string, opsiId: string) => {
        setJawabanGanda((saatIni) => {
            const dipilih = saatIni[soalId] ?? [];
            return {
                ...saatIni,
                [soalId]: dipilih.includes(opsiId)
                    ? dipilih.filter((item) => item !== opsiId)
                    : [...dipilih, opsiId],
            };
        });
    };

    const pilihBenarSalah = (
        soalId: string,
        pernyataanId: string,
        nilai: "benar" | "salah"
    ) => {
        setJawabanBenarSalah((saatIni) => ({
            ...saatIni,
            [soalId]: {
                ...(saatIni[soalId] ?? {}),
                [pernyataanId]: nilai,
            },
        }));
    };

    const jalankanAksi = async (
        url: string,
        options: RequestInit,
        pesanSukses: string
    ) => {
        setLoadingAksi(true);
        setAksiError("");

        try {
            const response = await fetch(url, options);
            const result = (await response.json()) as AksiResponse;

            if (!response.ok || !result.success) {
                setAksiError(result.message ?? "Aksi gagal dilakukan");
                return null;
            }

            window.alert(result.message ?? pesanSukses);
            return result.data ?? null;
        } catch {
            setAksiError("Terjadi kesalahan jaringan");
            return null;
        } finally {
            setLoadingAksi(false);
        }
    };

    const ubahStatus = async (status: StatusSimpan) => {
        const payload = { ...previewKePayload(bankSoal), status };
        const hasil = await jalankanAksi(
            `/api/guru/banksoal/${bankSoal.id}`,
            {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            },
            "Status bank soal diperbarui"
        );

        if (hasil) router.refresh();
    };

    const duplikatBankSoal = async () => {
        const payload = {
            ...previewKePayload(bankSoal),
            judul: `${bankSoal.judul} (Salinan)`,
            status: "DRAFT" as StatusSimpan,
        };
        const hasil = await jalankanAksi(
            "/api/guru/banksoal",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            },
            "Bank soal berhasil diduplikat"
        );

        if (hasil?.id) router.push(`/guru/banksoal/${hasil.id}`);
    };

    const hapusBankSoal = async () => {
        if (!window.confirm("Hapus bank soal ini?")) return;

        const hasil = await jalankanAksi(
            `/api/guru/banksoal/${bankSoal.id}`,
            { method: "DELETE" },
            "Bank soal berhasil dihapus"
        );

        if (hasil) {
            router.push("/guru/banksoal");
            router.refresh();
        }
    };

    return (
        <div className="min-h-screen bg-[#F7F7FC] p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <Link
                        href="/guru/banksoal"
                        className="flex items-center gap-2 text-xs text-slate-600"
                    >
                        <ArrowLeft size={14} />
                        Kembali ke Bank Soal
                    </Link>

                    <h1 className="mt-3 text-lg font-semibold text-slate-800">
                        {bankSoal.judul}
                    </h1>

                    <p className="mt-1 text-xs text-slate-500">
                        {bankSoal.deskripsi ||
                            "Lihat tampilan soal sebelum dipublikasikan ke peserta didik."}
                    </p>

                    <span className="mt-2 inline-flex rounded bg-blue-100 px-2 py-1 text-[10px] font-semibold text-blue-700">
                        {bankSoal.statusLabel}
                    </span>
                </div>

                <div className="flex rounded-lg border border-slate-200 bg-white p-1">
                    {(["guru", "peserta"] as Mode[]).map((item) => (
                        <button
                            key={item}
                            type="button"
                            onClick={() => setMode(item)}
                            className={`rounded-md px-3 py-2 text-xs font-medium ${
                                mode === item
                                    ? "bg-blue-600 text-white"
                                    : "text-slate-600"
                            }`}
                        >
                            Mode {item === "guru" ? "Guru" : "Peserta"}
                        </button>
                    ))}
                </div>
            </div>

            {totalSoal === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                    <p className="text-sm text-slate-600">
                        Bank soal ini belum memiliki soal.
                    </p>

                    <Link
                        href={`/guru/banksoal/${bankSoal.id}/edit`}
                        className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white"
                    >
                        Tambah Soal
                    </Link>
                </div>
            ) : (
                <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_280px]">
                    <div>
                        <div className="rounded-xl border border-slate-200 bg-white p-5">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <span className="rounded bg-blue-100 px-2 py-1 text-[10px] font-semibold text-blue-600">
                                        SOAL {nomor + 1}
                                    </span>

                                    <span className="text-xs text-slate-500">
                                        Dari {totalSoal} soal
                                    </span>
                                </div>

                                <span className="text-xs text-slate-500">
                                    {TIPE_SOAL_LABEL[soal.tipe]}
                                </span>
                            </div>

                            <h2 className="mt-5 text-sm font-semibold text-slate-800">
                                {soal.pertanyaan}
                            </h2>

                            {soal.gambarUrl && (
                                <div className="mt-4 w-fit overflow-hidden rounded-lg border border-slate-200">
                                    <NextImage
                                        src={soal.gambarUrl}
                                        alt={`Gambar soal ${nomor + 1}`}
                                        width={480}
                                        height={280}
                                        unoptimized
                                        className="h-auto max-h-72 w-full object-contain"
                                    />
                                </div>
                            )}

                            <div className="mt-4 space-y-2">
                                {(soal.tipe === "PILIHAN_GANDA" ||
                                    soal.tipe ===
                                        "PILIHAN_GANDA_KOMPLEKS") &&
                                    soal.opsi.map((opsi) => {
                                        const dipilih =
                                            soal.tipe === "PILIHAN_GANDA"
                                                ? jawabanTunggal[soal.id] ===
                                                  opsi.id
                                                : (jawabanGanda[soal.id] ?? []).includes(
                                                      opsi.id
                                                  );

                                        return (
                                            <button
                                                key={opsi.id}
                                                type="button"
                                                onClick={() =>
                                                    soal.tipe ===
                                                    "PILIHAN_GANDA"
                                                        ? setJawabanTunggal(
                                                              (saatIni) => ({
                                                                  ...saatIni,
                                                                  [soal.id]:
                                                                      opsi.id,
                                                              })
                                                          )
                                                        : toggleJawabanGanda(
                                                              soal.id,
                                                              opsi.id
                                                          )
                                                }
                                                className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left text-xs transition ${
                                                    dipilih
                                                        ? "border-blue-600 bg-blue-50"
                                                        : "border-slate-200 bg-white hover:bg-slate-50"
                                                }`}
                                            >
                                                <span
                                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                                        dipilih
                                                            ? "border-blue-600 bg-blue-600"
                                                            : "border-slate-300"
                                                    }`}
                                                >
                                                    {dipilih && (
                                                        <Check
                                                            size={10}
                                                            className="text-white"
                                                        />
                                                    )}
                                                </span>

                                                <span className="font-medium text-slate-700">
                                                    {opsi.label}.
                                                </span>

                                                <span className="text-slate-600">
                                                    {opsi.teks}
                                                </span>

                                                {mode === "guru" &&
                                                    opsi.isBenar && (
                                                        <span className="ml-auto rounded bg-green-100 px-2 py-1 text-[10px] font-semibold text-green-700">
                                                            Kunci
                                                        </span>
                                                    )}
                                            </button>
                                        );
                                    })}

                                {soal.tipe === "BENAR_SALAH" && (
                                    <div className="overflow-hidden rounded-lg border border-slate-200">
                                        <table className="w-full border-collapse text-left text-xs">
                                            <thead className="bg-slate-50 text-slate-600">
                                                <tr>
                                                    <th className="border-b border-slate-200 px-3 py-2 font-semibold">
                                                        Pernyataan
                                                    </th>
                                                    <th className="w-20 border-b border-slate-200 px-3 py-2 text-center font-semibold">
                                                        Benar
                                                    </th>
                                                    <th className="w-20 border-b border-slate-200 px-3 py-2 text-center font-semibold">
                                                        Salah
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {soal.pernyataan.map(
                                                    (pernyataan) => {
                                                        const pilihan =
                                                            jawabanBenarSalah[
                                                                soal.id
                                                            ]?.[
                                                                pernyataan.id
                                                            ];

                                                        return (
                                                            <tr
                                                                key={
                                                                    pernyataan.id
                                                                }
                                                            >
                                                                <td className="border-b border-slate-200 px-3 py-2 text-slate-700">
                                                                    {
                                                                        pernyataan.teks
                                                                    }
                                                                    {mode ===
                                                                        "guru" && (
                                                                        <span
                                                                            className={`ml-2 rounded px-2 py-1 text-[10px] font-semibold ${
                                                                                pernyataan.isBenar
                                                                                    ? "bg-green-100 text-green-700"
                                                                                    : "bg-red-100 text-red-700"
                                                                            }`}
                                                                        >
                                                                            {pernyataan.isBenar
                                                                                ? "Benar"
                                                                                : "Salah"}
                                                                        </span>
                                                                    )}
                                                                </td>
                                                                <td className="border-b border-slate-200 px-3 py-2 text-center">
                                                                    <input
                                                                        type="radio"
                                                                        name={`preview-bs-${pernyataan.id}`}
                                                                        checked={
                                                                            pilihan ===
                                                                            "benar"
                                                                        }
                                                                        onChange={() =>
                                                                            pilihBenarSalah(
                                                                                soal.id,
                                                                                pernyataan.id,
                                                                                "benar"
                                                                            )
                                                                        }
                                                                        className="h-4 w-4 accent-blue-600"
                                                                    />
                                                                </td>
                                                                <td className="border-b border-slate-200 px-3 py-2 text-center">
                                                                    <input
                                                                        type="radio"
                                                                        name={`preview-bs-${pernyataan.id}`}
                                                                        checked={
                                                                            pilihan ===
                                                                            "salah"
                                                                        }
                                                                        onChange={() =>
                                                                            pilihBenarSalah(
                                                                                soal.id,
                                                                                pernyataan.id,
                                                                                "salah"
                                                                            )
                                                                        }
                                                                        className="h-4 w-4 accent-blue-600"
                                                                    />
                                                                </td>
                                                            </tr>
                                                        );
                                                    }
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                                {soal.tipe === "ESAI" && (
                                    <div>
                                        {mode === "peserta" ? (
                                            <textarea
                                                rows={6}
                                                value={jawabanEsai[soal.id] ?? ""}
                                                onChange={(event) =>
                                                    setJawabanEsai(
                                                        (saatIni) => ({
                                                            ...saatIni,
                                                            [soal.id]:
                                                                event.target
                                                                    .value,
                                                        })
                                                    )
                                                }
                                                placeholder="Tulis jawaban Anda di sini..."
                                                className="w-full rounded-lg border border-slate-300 p-3 text-xs text-slate-700 outline-none focus:border-blue-500"
                                            />
                                        ) : (
                                            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                                                <p className="font-semibold text-slate-800">
                                                    Kunci esai
                                                </p>
                                                <p className="mt-1 whitespace-pre-wrap">
                                                    {soal.kunciEsai || "-"}
                                                </p>
                                                {soal.rubrik && (
                                                    <div className="mt-3">
                                                        <p className="font-semibold text-slate-800">
                                                            Rubrik
                                                        </p>
                                                        <ul className="mt-1 space-y-1">
                                                            {parseRubrik(
                                                                soal.rubrik
                                                            ).map((item) => (
                                                                <li
                                                                    className="flex justify-between gap-3"
                                                                    key={item.id}
                                                                >
                                                                    <span>{item.kriteria}</span>
                                                                    <span className="shrink-0 text-slate-500">
                                                                        {item.skorMaks}
                                                                    </span>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {mode === "guru" && soal.pembahasan && (
                                <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-slate-700">
                                    <p className="font-semibold text-blue-800">
                                        Pembahasan
                                    </p>
                                    <p className="mt-1 whitespace-pre-wrap">
                                        {soal.pembahasan}
                                    </p>
                                </div>
                            )}

                            <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4">
                                <button
                                    type="button"
                                    disabled={nomor === 0}
                                    onClick={() => setNomor((value) => value - 1)}
                                    className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600 disabled:opacity-40"
                                >
                                    <ArrowLeft size={14} />
                                    Sebelumnya
                                </button>

                                <div className="flex gap-1">
                                    {bankSoal.soal.map((item, index) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => setNomor(index)}
                                            aria-label={`Ke soal ${index + 1}`}
                                            className={`h-1.5 w-1.5 rounded-full ${
                                                index === nomor
                                                    ? "bg-blue-600"
                                                    : "bg-slate-200"
                                            }`}
                                        />
                                    ))}
                                </div>

                                <button
                                    type="button"
                                    disabled={nomor === totalSoal - 1}
                                    onClick={() => setNomor((value) => value + 1)}
                                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white disabled:opacity-40"
                                >
                                    Selanjutnya
                                    <ArrowRight size={14} />
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <div className="flex items-center gap-2">
                                <Eye size={15} className="text-blue-600" />
                                <h3 className="text-xs font-semibold text-slate-800">
                                    Detail Informasi
                                </h3>
                            </div>

                            <div className="mt-4 space-y-4 text-xs">
                                <div>
                                    <p className="text-[10px] text-slate-400">
                                        MATA PELAJARAN
                                    </p>
                                    <p className="mt-1 font-medium text-slate-700">
                                        {bankSoal.mapel}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[10px] text-slate-400">
                                        KELAS
                                    </p>
                                    <p className="mt-1 font-medium text-slate-700">
                                        {bankSoal.kelas}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[10px] text-slate-400">
                                        TAHUN AJARAN
                                    </p>
                                    <p className="mt-1 font-medium text-slate-700">
                                        {bankSoal.tahunAjaran}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[10px] text-slate-400">
                                        SEMESTER
                                    </p>
                                    <p className="mt-1 font-medium text-slate-700">
                                        {bankSoal.semesterLabel}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[10px] text-slate-400">
                                        DURASI UJIAN
                                    </p>
                                    <p className="mt-1 font-medium text-slate-700">
                                        {bankSoal.durasiMenit} menit
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[10px] text-slate-400">
                                        JUMLAH SOAL
                                    </p>
                                    <p className="mt-1 font-medium text-slate-700">
                                        {totalSoal} soal
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[10px] text-slate-400">
                                        STATUS
                                    </p>
                                    <p className="mt-1 font-medium text-slate-700">
                                        {bankSoal.statusLabel}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[10px] text-slate-400">
                                        TERAKHIR DIUBAH
                                    </p>
                                    <p className="mt-1 font-medium text-slate-700">
                                        {new Date(
                                            bankSoal.updatedAt
                                        ).toLocaleDateString("id-ID")}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <h3 className="text-xs font-semibold text-slate-800">
                                Aksi Cepat
                            </h3>

                            <div className="mt-3 space-y-2">
                                <Link
                                    href={`/guru/banksoal/${bankSoal.id}/edit`}
                                    className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600"
                                >
                                    <Edit size={13} />
                                    Edit Soal
                                </Link>

                                <button
                                    type="button"
                                    disabled={loadingAksi}
                                    onClick={duplikatBankSoal}
                                    className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600 disabled:opacity-50"
                                >
                                    <Copy size={13} />
                                    Duplikat
                                </button>

                                <button
                                    type="button"
                                    disabled={loadingAksi}
                                    onClick={hapusBankSoal}
                                    className="flex w-full items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs text-red-500 disabled:opacity-50"
                                >
                                    <Trash2 size={13} />
                                    Hapus
                                </button>

                                <button
                                    type="button"
                                    disabled={loadingAksi}
                                    onClick={() =>
                                        ubahStatus(
                                            bankSoal.status === "DRAFT"
                                                ? "SIAP"
                                                : "DRAFT"
                                        )
                                    }
                                    className="w-full rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white disabled:opacity-50"
                                >
                                    {bankSoal.status === "DRAFT"
                                        ? "Tandai Siap"
                                        : "Kembalikan ke Draft"}
                                </button>
                            </div>

                            {aksiError && (
                                <p className="mt-3 text-xs text-red-600">
                                    {aksiError}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
