"use client";

import { X } from "lucide-react";
import { useState } from "react";
import type { GuruOption, WaliKelasInfo } from "@/src/lib/kelas-detail";

type Props = {
    kelasId: string;
    tahunAjaranId: string;
    current: WaliKelasInfo;
    guruOptions: GuruOption[];
    onClose: () => void;
    onSaved: () => void;
};

export default function WaliKelasModal({
    kelasId,
    tahunAjaranId,
    current,
    guruOptions,
    onClose,
    onSaved,
}: Props) {
    const [selectedId, setSelectedId] = useState(current?.karyawanId ?? "");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    async function save() {
        setLoading(true);
        setMessage("");

        try {
            const response = await fetch(`/api/admin/kelas/${kelasId}/wali`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    tahunAjaranId,
                    karyawanId: selectedId || null,
                }),
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message ?? "Gagal menyimpan wali kelas");
            }

            onSaved();
            onClose();
        } catch (error) {
            setMessage((error as Error).message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-xl border border-slate-300 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-900">
                        Kelola Wali Kelas
                    </p>
                    <button type="button" onClick={onClose} aria-label="Tutup">
                        <X size={20} className="text-blue-700" />
                    </button>
                </div>

                {message && (
                    <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {message}
                    </p>
                )}

                <label className="mt-5 block text-sm font-semibold">
                    Guru
                </label>
                <select
                    value={selectedId}
                    onChange={(event) => setSelectedId(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2"
                >
                    <option value="">Tidak ada wali kelas</option>
                    {guruOptions.map((guru) => (
                        <option key={guru.id} value={guru.id}>
                            {guru.nama}
                            {guru.nip ? ` (${guru.nip})` : ""}
                        </option>
                    ))}
                </select>

                <div className="mt-6 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={save}
                        disabled={loading}
                        className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                    >
                        {loading ? "Menyimpan..." : "Simpan"}
                    </button>
                </div>
            </div>
        </div>
    );
}
