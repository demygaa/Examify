"use client";

import { X } from "lucide-react";
import { useState } from "react";
import type { TahunAjaranData } from "@/src/components/admin/tahunajaran/TahunAjaranTable";

type TahunAjaranFormProps = {
    initial?: TahunAjaranData | null;
    onClose: () => void;
    onSaved: () => void;
};

export default function TahunAjaranForm({
    initial,
    onClose,
    onSaved,
}: TahunAjaranFormProps) {
    const [loading, setLoading] = useState(false);
    const [failMessage, setFailMessage] = useState("");
    const [isActive, setIsActive] = useState(initial?.isActive ?? false);

    const isEdit = Boolean(initial);
    const inputClass =
        "px-2 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-400";

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        setFailMessage("");

        const form = e.currentTarget;
        const formData = new FormData(form);

        const data = {
            nama: String(formData.get("nama") ?? "").trim(),
            isActive,
        };

        try {
            const response = await fetch(
                isEdit ? `/api/admin/tahunajaran/${initial?.id}` : "/api/admin/tahunajaran",
                {
                    method: isEdit ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(data),
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message ?? "Gagal menyimpan data");
            }

            onSaved();
            onClose();
        } catch (error) {
            setFailMessage((error as Error).message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form
                onSubmit={handleSubmit}
                className="bg-white shadow-sm rounded-xl p-[27px] w-full max-w-[480px] flex flex-col gap-[20px] border border-slate-300"
            >
                <div className="flex justify-between items-center">
                    <p className="text-black font-semibold">
                        {isEdit ? "Edit Tahun Ajaran" : "Tambah Tahun Ajaran"}
                    </p>
                    <button type="button" onClick={onClose} aria-label="Tutup">
                        <X strokeWidth={3} color="blue" />
                    </button>
                </div>

                {failMessage && (
                    <p className="text-red-700 font-medium">{failMessage}</p>
                )}

                <div className="flex gap-2 flex-col">
                    <label className="font-semibold">Nama Tahun Ajaran</label>
                    <input
                        type="text"
                        name="nama"
                        required
                        defaultValue={initial?.nama ?? ""}
                        placeholder="2026/2027"
                        className={inputClass}
                    />
                    <p className="text-xs text-slate-500">
                        Gunakan format YYYY/YYYY, misalnya 2026/2027
                    </p>
                </div>

                <label className="flex items-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                    />
                    Jadikan tahun ajaran aktif
                </label>

                <div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="bg-blue-700 text-white px-4 py-2 rounded-lg disabled:opacity-50 w-full"
                    >
                        {loading ? "Menyimpan..." : "Simpan"}
                    </button>
                </div>
            </form>
        </div>
    );
}
