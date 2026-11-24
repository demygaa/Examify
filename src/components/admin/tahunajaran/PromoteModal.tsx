"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import type { TahunAjaranData } from "@/src/components/admin/tahunajaran/TahunAjaranTable";

type TahunAjaranOption = { id: string; nama: string; isActive: boolean };

type PreviewData = {
    source: { id: string; nama: string };
    target: { id: string; nama: string };
    kelasMapping: {
        sourceKelasId: string;
        sourceKodeKelas: string;
        targetKelasId: string | null;
        targetKodeKelas: string | null;
        tersedia: boolean;
        jumlahSiswa: number;
        aksi: "PROMOSI" | "LULUS";
    }[];
    siswa: {
        siswaId: string;
        username: string;
        nama: string;
        aksi: "PROMOSI" | "LULUS";
        sudahAda: boolean;
    }[];
    guruMapel: {
        karyawanId: string;
        mapelId: string;
        username: string;
        namaMapel: string;
        sudahAda: boolean;
    }[];
    waliKelas: {
        karyawanId: string;
        kodeKelas: string;
        targetKodeKelas: string | null;
        nama: string;
        sudahAda: boolean;
    }[];
    warnings: string[];
    info: string[];
    totalLulus: number;
    daftarKelas: { id: string; kodeKelas: string }[];
};

type PromoteModalProps = {
    target: TahunAjaranData;
    years: TahunAjaranOption[];
    onClose: () => void;
    onPromoted: () => void;
};

export default function PromoteModal({
    target,
    years,
    onClose,
    onPromoted,
}: PromoteModalProps) {
    const [sourceId, setSourceId] = useState(
        years.find((y) => y.isActive && y.id !== target.id)?.id ??
            years.find((y) => y.id !== target.id)?.id ??
            ""
    );
    const [preview, setPreview] = useState<PreviewData | null>(null);
    const [mapping, setMapping] = useState<Record<string, string>>({});
    const [copyMapel, setCopyMapel] = useState(true);
    const [copyWaliKelas, setCopyWaliKelas] = useState(true);
    const [loadingPreview, setLoadingPreview] = useState(Boolean(sourceId));
    const [loadingSubmit, setLoadingSubmit] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        if (!sourceId) return;

        let cancelled = false;

        (async () => {
            try {
                const response = await fetch(
                    `/api/admin/tahunajaran/${target.id}/preview?from=${sourceId}`,
                    { cache: "no-store" }
                );
                const result = await response.json();

                if (cancelled) return;

                if (!response.ok || !result.success) {
                    setPreview(null);
                    setMessage(result.message ?? "Gagal menyusun preview");
                    return;
                }

                setPreview(result.data);
                setMapping(
                    Object.fromEntries(
                        result.data.kelasMapping
                            .filter(
                                (k: PreviewData["kelasMapping"][number]) =>
                                    k.aksi === "PROMOSI" && k.targetKelasId
                            )
                            .map((k: PreviewData["kelasMapping"][number]) => [
                                k.sourceKelasId,
                                k.targetKelasId as string,
                            ])
                    )
                );
            } catch {
                if (!cancelled) setMessage("Terjadi kesalahan jaringan");
            } finally {
                if (!cancelled) setLoadingPreview(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [sourceId, target.id]);

    async function handleSubmit() {
        if (!sourceId || !preview) return;

        setLoadingSubmit(true);
        setMessage("");

        try {
            const response = await fetch(
                `/api/admin/tahunajaran/${target.id}/promote`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        from: sourceId,
                        mapping,
                        copyMapel,
                        copyWaliKelas,
                    }),
                }
            );
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message ?? "Gagal mempromosikan");
            }

            onPromoted();
            onClose();
        } catch (error) {
            setMessage((error as Error).message);
        } finally {
            setLoadingSubmit(false);
        }
    }

    const inputClass =
        "px-2 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-400";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="bg-white shadow-sm rounded-xl p-[27px] w-full max-w-[900px] max-h-[90vh] overflow-y-auto flex flex-col gap-[20px] border border-slate-300">
                <div className="flex justify-between items-center">
                    <div>
                        <p className="text-black font-semibold">
                            Promosi ke {target.nama}
                        </p>
                        <p className="text-sm text-slate-500">
                            Periksa mapping kelas sebelum menjalankan promosi
                        </p>
                    </div>
                    <button type="button" onClick={onClose} aria-label="Tutup">
                        <X strokeWidth={3} color="blue" />
                    </button>
                </div>

                <div className="flex flex-col gap-2">
                    <label className="font-semibold">Dari tahun ajaran</label>
                    <select
                        value={sourceId}
                        onChange={(e) => {
                            setSourceId(e.target.value);
                            setPreview(null);
                            setMapping({});
                            setLoadingPreview(true);
                            setMessage("");
                        }}
                        className={inputClass}
                    >
                        <option value="">Pilih tahun ajaran</option>
                        {years
                            .filter((y) => y.id !== target.id)
                            .map((y) => (
                                <option key={y.id} value={y.id}>
                                    {y.nama}
                                    {y.isActive ? " (aktif)" : ""}
                                </option>
                            ))}
                    </select>
                </div>

                {loadingPreview && (
                    <p className="text-sm text-slate-500">Memuat preview...</p>
                )}

                {message && <p className="text-red-700 text-sm">{message}</p>}

                {preview && !loadingPreview && (
                    <>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <div className="rounded-lg bg-slate-50 p-3">
                                <p className="text-xs text-slate-500">Siswa</p>
                                <p className="text-lg font-semibold">
                                    {preview.siswa.length}
                                </p>
                            </div>
                            <div className="rounded-lg bg-slate-50 p-3">
                                <p className="text-xs text-slate-500">Lulus</p>
                                <p className="text-lg font-semibold">
                                    {preview.totalLulus}
                                </p>
                            </div>
                            <div className="rounded-lg bg-slate-50 p-3">
                                <p className="text-xs text-slate-500">Mapel</p>
                                <p className="text-lg font-semibold">
                                    {preview.guruMapel.length}
                                </p>
                            </div>
                            <div className="rounded-lg bg-slate-50 p-3">
                                <p className="text-xs text-slate-500">
                                    Wali kelas
                                </p>
                                <p className="text-lg font-semibold">
                                    {preview.waliKelas.length}
                                </p>
                            </div>
                        </div>

                        {preview.info.length > 0 && (
                            <div className="rounded-lg border border-blue-300 bg-blue-50 p-3 text-sm text-blue-800">
                                <p className="font-semibold">Informasi</p>
                                <ul className="list-disc pl-5">
                                    {preview.info.map((item, i) => (
                                        <li key={i}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {preview.warnings.length > 0 && (
                            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
                                <p className="font-semibold">Perhatian</p>
                                <ul className="list-disc pl-5">
                                    {preview.warnings.map((w, i) => (
                                        <li key={i}>{w}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="overflow-x-auto rounded-lg border border-slate-300">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-[11px]">
                                    <tr>
                                        <th className="px-3 py-2">KELAS ASAL</th>
                                        <th className="px-3 py-2">
                                            KELAS TUJUAN
                                        </th>
                                        <th className="px-3 py-2">AKSI</th>
                                        <th className="px-3 py-2">SISWA</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {preview.kelasMapping.map((k) => (
                                        <tr
                                            key={k.sourceKelasId}
                                            className="border-t border-slate-200"
                                        >
                                            <td className="px-3 py-2 font-medium">
                                                {k.sourceKodeKelas}
                                            </td>
                                            <td className="px-3 py-2">
                                                {k.aksi === "LULUS" ? (
                                                    <span className="text-slate-400">
                                                        -
                                                    </span>
                                                ) : (
                                                    <select
                                                        value={
                                                            mapping[
                                                                k.sourceKelasId
                                                            ] ?? ""
                                                        }
                                                        onChange={(e) =>
                                                            setMapping((prev) => ({
                                                                ...prev,
                                                                [k.sourceKelasId]:
                                                                    e.target.value,
                                                            }))
                                                        }
                                                        className={inputClass}
                                                    >
                                                        <option value="">
                                                            Tidak dipromosikan
                                                        </option>
                                                        {preview.daftarKelas.map(
                                                            (kelas) => (
                                                                <option
                                                                    key={kelas.id}
                                                                    value={kelas.id}
                                                                >
                                                                    {kelas.kodeKelas}
                                                                </option>
                                                            )
                                                        )}
                                                    </select>
                                                )}
                                            </td>
                                            <td className="px-3 py-2">
                                                <span
                                                    className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                                                        k.aksi === "LULUS"
                                                            ? "bg-amber-100 text-amber-800"
                                                            : "bg-blue-100 text-blue-700"
                                                    }`}
                                                >
                                                    {k.aksi === "LULUS"
                                                        ? "LULUS"
                                                        : "PROMOSI"}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2">
                                                {k.jumlahSiswa}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-col gap-2 text-sm">
                            <label className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={copyMapel}
                                    onChange={(e) =>
                                        setCopyMapel(e.target.checked)
                                    }
                                />
                                Salin mapel yang diampu guru
                            </label>
                            <label className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={copyWaliKelas}
                                    onChange={(e) =>
                                        setCopyWaliKelas(e.target.checked)
                                    }
                                />
                                Salin wali kelas sesuai mapping kelas
                            </label>
                        </div>

                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="rounded-lg border border-slate-300 px-4 py-2"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={loadingSubmit || !sourceId}
                                className="bg-blue-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
                            >
                                {loadingSubmit
                                    ? "Memproses..."
                                    : "Jalankan Promosi"}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
