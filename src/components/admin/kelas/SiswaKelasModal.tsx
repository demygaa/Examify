"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";

type SiswaTersedia = {
    id: string;
    nisn: string;
    nama: string;
    kelasSaatIni: string | null;
    kelasSaatIniId: string | null;
};

type Props = {
    kelasId: string;
    tahunAjaranId: string;
    onClose: () => void;
    onSaved: () => void;
};

export default function SiswaKelasModal({
    kelasId,
    tahunAjaranId,
    onClose,
    onSaved,
}: Props) {
    const [q, setQ] = useState("");
    const [list, setList] = useState<SiswaTersedia[]>([]);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        let cancelled = false;

        const timeout = setTimeout(async () => {
            try {
                const params = new URLSearchParams({
                    tahunAjaranId,
                    kelasId,
                    q,
                });
                const response = await fetch(
                    `/api/admin/siswa/tersedia?${params.toString()}`
                );
                const result = await response.json();

                if (cancelled) {
                    return;
                }

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message ?? "Gagal mengambil daftar siswa"
                    );
                }

                setList(result.data);
            } catch (error) {
                if (!cancelled) {
                    setMessage((error as Error).message);
                }
            }
        }, 250);

        return () => {
            cancelled = true;
            clearTimeout(timeout);
        };
    }, [tahunAjaranId, kelasId, q]);

    function toggle(id: string) {
        setSelectedIds((current) =>
            current.includes(id)
                ? current.filter((item) => item !== id)
                : [...current, id]
        );
    }

    async function save() {
        if (selectedIds.length === 0) {
            setMessage("Pilih minimal satu siswa");
            return;
        }

        const pindah = list.some(
            (item) => selectedIds.includes(item.id) && item.kelasSaatIniId
        );

        setLoading(true);
        setMessage("");

        try {
            const response = await fetch(`/api/admin/kelas/${kelasId}/siswa`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    tahunAjaranId,
                    siswaIds: selectedIds,
                    pindah,
                }),
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message ?? "Gagal menyimpan siswa");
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
            <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-xl border border-slate-300 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-900">
                        Tambah atau Pindahkan Siswa
                    </p>
                    <button type="button" onClick={onClose} aria-label="Tutup">
                        <X size={20} className="text-blue-700" />
                    </button>
                </div>

                <input
                    type="text"
                    value={q}
                    onChange={(event) => setQ(event.target.value)}
                    placeholder="Cari nama atau NISN"
                    className="mt-5 w-full rounded-xl border border-slate-300 px-3 py-2"
                />

                {message && (
                    <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {message}
                    </p>
                )}

                <div className="mt-4 max-h-[45vh] overflow-y-auto rounded-xl border border-slate-200">
                    {list.length === 0 ? (
                        <p className="p-4 text-center text-sm text-slate-500">
                            Tidak ada siswa tersedia
                        </p>
                    ) : (
                        list.map((item) => (
                            <label
                                key={item.id}
                                className="flex cursor-pointer items-center gap-3 border-b border-slate-100 px-3 py-2 last:border-0 hover:bg-slate-50"
                            >
                                <input
                                    type="checkbox"
                                    checked={selectedIds.includes(item.id)}
                                    onChange={() => toggle(item.id)}
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-medium text-slate-900">
                                        {item.nama}
                                    </span>
                                    <span className="block text-xs text-slate-500">
                                        {item.nisn}
                                    </span>
                                </span>
                                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">
                                    {item.kelasSaatIni
                                        ? `Pindah dari ${item.kelasSaatIni}`
                                        : "Belum punya kelas"}
                                </span>
                            </label>
                        ))
                    )}
                </div>

                <div className="mt-6 flex items-center justify-between gap-2">
                    <p className="text-sm text-slate-500">
                        {selectedIds.length} siswa dipilih
                    </p>
                    <div className="flex gap-2">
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
        </div>
    );
}
