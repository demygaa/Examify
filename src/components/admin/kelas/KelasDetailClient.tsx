"use client";

import { CalendarRange, UserCheck, Users } from "lucide-react";
import { useState } from "react";
import SiswaKelasModal from "@/src/components/admin/kelas/SiswaKelasModal";
import SiswaKelasTable from "@/src/components/admin/kelas/SiswaKelasTable";
import WaliKelasModal from "@/src/components/admin/kelas/WaliKelasModal";
import type {
    KelasDetailData,
    SiswaKelasInfo,
} from "@/src/lib/kelas-detail";

type Props = {
    initial: KelasDetailData;
};

export default function KelasDetailClient({ initial }: Props) {
    const kelasId = initial.kelas.id;

    const [data, setData] = useState(initial);
    const [selectedTahunAjaranId, setSelectedTahunAjaranId] = useState(
        initial.tahunAjaran?.id ?? ""
    );
    const [loading, setLoading] = useState(false);
    const [notice, setNotice] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);
    const [waliOpen, setWaliOpen] = useState(false);
    const [siswaOpen, setSiswaOpen] = useState(false);

    const readOnly = !data.tahunAjaran?.isActive;

    async function loadDetail(tahunAjaranId: string) {
        setLoading(true);

        try {
            const params = new URLSearchParams();

            if (tahunAjaranId) {
                params.set("tahunAjaranId", tahunAjaranId);
            }

            const response = await fetch(
                `/api/admin/kelas/${kelasId}/detail?${params.toString()}`
            );
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message ?? "Gagal memuat detail kelas");
            }

            setData(result.data);
        } catch (error) {
            setNotice({
                type: "error",
                text: (error as Error).message,
            });
        } finally {
            setLoading(false);
        }
    }

    async function handleTahunAjaranChange(value: string) {
        setSelectedTahunAjaranId(value);
        setNotice(null);
        await loadDetail(value);
    }

    async function handleSaved(message: string) {
        setNotice({ type: "success", text: message });
        await loadDetail(selectedTahunAjaranId);
    }

    async function handleRemove(siswa: SiswaKelasInfo) {
        if (!window.confirm(`Keluarkan ${siswa.nama} dari kelas ini?`)) {
            return;
        }

        setLoading(true);

        try {
            const params = new URLSearchParams({
                tahunAjaranId: selectedTahunAjaranId,
            });
            const response = await fetch(
                `/api/admin/kelas/${kelasId}/siswa/${siswa.siswaId}?${params.toString()}`,
                { method: "DELETE" }
            );
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message ?? "Gagal mengeluarkan siswa dari kelas"
                );
            }

            await handleSaved(result.message ?? "Siswa berhasil dikeluarkan");
        } catch (error) {
            setNotice({
                type: "error",
                text: (error as Error).message,
            });
            setLoading(false);
        }
    }

    return (
        <div className="flex flex-col gap-[20px]">
            <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-3">
                <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
                    <label className="text-xs font-semibold text-slate-500">
                        TAHUN AJARAN
                    </label>
                    <select
                        value={selectedTahunAjaranId}
                        onChange={(event) =>
                            handleTahunAjaranChange(event.target.value)
                        }
                        disabled={loading}
                        className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    >
                        <option value="">Pilih Tahun Ajaran</option>
                        {data.tahunAjaranList.map((tahunAjaran) => (
                            <option key={tahunAjaran.id} value={tahunAjaran.id}>
                                {tahunAjaran.nama}
                                {tahunAjaran.isActive ? " (Aktif)" : ""}
                            </option>
                        ))}
                    </select>
                    <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                        <CalendarRange size={14} />
                        {data.tahunAjaran?.isActive
                            ? "Data dapat diubah"
                            : "Data bersifat read-only"}
                    </p>
                </div>

                <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-slate-500">
                        <UserCheck size={18} />
                        <p className="text-xs font-semibold">WALI KELAS</p>
                    </div>
                    <p className="mt-2 text-lg font-semibold">
                        {data.waliKelas?.nama ?? "-"}
                    </p>
                    <button
                        type="button"
                        onClick={() => setWaliOpen(true)}
                        disabled={readOnly || loading || !data.tahunAjaran}
                        className="mt-2 text-sm font-medium text-blue-700 disabled:text-slate-400"
                    >
                        {data.waliKelas ? "Ganti / Copot Wali" : "Pasang Wali"}
                    </button>
                </div>

                <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-slate-500">
                        <Users size={18} />
                        <p className="text-xs font-semibold">TOTAL SISWA</p>
                    </div>
                    <p className="mt-2 text-xl font-semibold">
                        {data.siswa.length}
                    </p>
                </div>
            </div>

            {notice && (
                <div
                    className={`rounded-xl border p-3 text-sm ${
                        notice.type === "success"
                            ? "border-green-200 bg-green-50 text-green-700"
                            : "border-red-200 bg-red-50 text-red-700"
                    }`}
                >
                    {notice.text}
                </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="font-semibold text-slate-900">
                        Daftar Siswa Kelas {data.kelas.kodeKelas}
                    </p>
                    <p className="text-sm text-slate-500">
                        Penempatan siswa berlaku pada tahun ajaran terpilih
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setSiswaOpen(true)}
                    disabled={readOnly || loading || !data.tahunAjaran}
                    className="w-fit rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                    Tambah / Pindah Siswa
                </button>
            </div>

            <SiswaKelasTable
                siswa={data.siswa}
                canEdit={!readOnly && Boolean(data.tahunAjaran)}
                onRemove={handleRemove}
            />

            {waliOpen && (
                <WaliKelasModal
                    kelasId={kelasId}
                    tahunAjaranId={selectedTahunAjaranId}
                    current={data.waliKelas}
                    guruOptions={data.guruOptions}
                    onClose={() => setWaliOpen(false)}
                    onSaved={() =>
                        handleSaved("Wali kelas berhasil disimpan")
                    }
                />
            )}

            {siswaOpen && (
                <SiswaKelasModal
                    kelasId={kelasId}
                    tahunAjaranId={selectedTahunAjaranId}
                    onClose={() => setSiswaOpen(false)}
                    onSaved={() =>
                        handleSaved("Penempatan siswa berhasil disimpan")
                    }
                />
            )}
        </div>
    );
}
