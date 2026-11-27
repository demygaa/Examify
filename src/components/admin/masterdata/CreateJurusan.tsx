"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { JurusanData } from "@/src/components/admin/masterdata/TableJurusan";

type CreateJurusanProps = {
    onClose: () => void;
    onCreated?: () => void;
    initial?: JurusanData;
};

export default function CreateJurusan({
    onClose,
    onCreated,
    initial,
}: CreateJurusanProps) {
    const [successMessage, setSuccessMessage] = useState("");
    const [failMessage, setFailMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const isEdit = Boolean(initial);

    const inputClass =
        "px-2 py-1 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-400";

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setLoading(true);
        setSuccessMessage("");
        setFailMessage("");

        const form = event.currentTarget;
        const formData = new FormData(form);

        const data = {
            kode: String(formData.get("kode")).trim().toUpperCase(),
            nama: String(formData.get("nama")).trim(),
        };

        try {
            const response = await fetch(
                isEdit
                    ? `/api/admin/jurusan/${initial?.id}`
                    : "/api/admin/jurusan",
                {
                    method: isEdit ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(data),
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Gagal menyimpan data");
            }

            setSuccessMessage(
                isEdit
                    ? "Jurusan berhasil diperbarui"
                    : "Jurusan berhasil ditambahkan"
            );
            onCreated?.();

            if (isEdit) {
                setTimeout(() => {
                    onClose();
                }, 800);

                return;
            }

            form.reset();

            setTimeout(() => {
                setSuccessMessage("");
            }, 1500);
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
                className="flex h-fit max-h-[90vh] w-full max-w-[600px] flex-col gap-[20px] rounded-xl border border-slate-300 bg-white p-[27px] shadow-sm"
            >
                <div className="flex items-center justify-between">
                    <p className="font-semibold text-black">
                        {isEdit ? "Edit Jurusan" : "Tambahkan Jurusan"}
                    </p>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup"
                    >
                        <X strokeWidth={3} color="blue" />
                    </button>
                </div>

                {successMessage && (
                    <p className="font-medium text-green-700">
                        {successMessage}
                    </p>
                )}

                {failMessage && (
                    <p className="font-medium text-red-700">{failMessage}</p>
                )}

                <div className="flex flex-col gap-2">
                    <label className="font-semibold">Kode Jurusan</label>
                    <input
                        type="text"
                        name="kode"
                        required
                        defaultValue={initial?.kode ?? ""}
                        placeholder="Contoh RPL"
                        className={inputClass}
                    />
                </div>

                <div className="flex flex-col gap-2">
                    <label className="font-semibold">Nama Jurusan</label>
                    <input
                        type="text"
                        name="nama"
                        required
                        defaultValue={initial?.nama ?? ""}
                        placeholder="Contoh Rekayasa Perangkat Lunak"
                        className={inputClass}
                    />
                </div>

                <div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-lg bg-blue-700 px-4 py-2 text-white disabled:opacity-50"
                    >
                        {loading
                            ? "Menyimpan..."
                            : isEdit
                              ? "Simpan Perubahan"
                              : "Simpan Jurusan"}
                    </button>
                </div>
            </form>
        </div>
    );
}
