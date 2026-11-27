"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { ClassData } from "@/src/components/admin/masterdata/TableClass";

type Jurusan = {
    id: string;
    kode: string;
    nama: string;
};

type CreateClassProps = {
    onClose: () => void;
    onCreated?: () => void;
    initial?: ClassData;
};

export default function CreateClass({
    onClose,
    onCreated,
    initial,
}: CreateClassProps) {
    const [successMessage, setSuccessMessage] = useState("");
    const [failMessage, setFailMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [jurusanList, setJurusanList] = useState<Jurusan[]>([]);
    const [existingKode, setExistingKode] = useState<string[]>([]);
    const [tingkat, setTingkat] = useState(initial?.tingkat ?? "X");
    const [jurusanId, setJurusanId] = useState(initial?.jurusanId ?? "");
    const [kodeKelas, setKodeKelas] = useState(initial?.kodeKelas ?? "");

    const isEdit = Boolean(initial);

    const inputClass =
        "px-2 py-1 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-400";

    useEffect(() => {
        async function getData() {
            try {
                const [jurusanResponse, kelasResponse] = await Promise.all([
                    fetch("/api/admin/jurusan"),
                    fetch("/api/admin/kelas"),
                ]);

                const jurusanResult = await jurusanResponse.json();
                const kelasResult = await kelasResponse.json();

                if (jurusanResult.success) {
                    setJurusanList(jurusanResult.data);
                }

                if (kelasResult.success) {
                    setExistingKode(
                        (kelasResult.data as ClassData[])
                            .filter((item) => item.id !== initial?.id)
                            .map((item) => item.kodeKelas)
                    );
                }
            } catch {
                setFailMessage("Gagal mengambil data jurusan");
            }
        }

        getData();
    }, [initial?.id]);

    function suggestKodeKelas(nextTingkat: string, nextJurusanId: string) {
        const jurusan = jurusanList.find((item) => item.id === nextJurusanId);

        if (!jurusan) {
            return "";
        }

        const prefix = `${nextTingkat}-${jurusan.kode}`;
        let nomor = 1;

        while (existingKode.includes(`${prefix}-${nomor}`)) {
            nomor += 1;
        }

        return `${prefix}-${nomor}`;
    }

    function handleTingkatChange(value: string) {
        setTingkat(value);
        setKodeKelas(suggestKodeKelas(value, jurusanId));
    }

    function handleJurusanChange(value: string) {
        setJurusanId(value);
        setKodeKelas(suggestKodeKelas(tingkat, value));
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        setSuccessMessage("");
        setFailMessage("");

        if (!tingkat || !jurusanId || !kodeKelas.trim()) {
            setFailMessage("Tingkat, jurusan, dan kode kelas wajib diisi");
            setLoading(false);
            return;
        }

        const data = {
            tingkat,
            jurusanId,
            kodeKelas: kodeKelas.trim().toUpperCase(),
        };

        try {
            const response = await fetch(
                isEdit
                    ? `/api/admin/kelas/${initial?.id}`
                    : "/api/admin/kelas",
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
                    ? "Kelas berhasil diperbarui"
                    : "Kelas berhasil ditambahkan"
            );
            onCreated?.();

            if (isEdit) {
                setTimeout(() => {
                    onClose();
                }, 800);

                return;
            }

            setTingkat("X");
            setJurusanId("");
            setKodeKelas("");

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
                className="bg-white shadow-sm rounded-xl p-[27px] w-full max-w-[600px] max-h-[90vh] overflow-y-auto h-fit flex flex-col gap-[20px] border border-slate-300"
            >
                <div className="flex justify-between items-center">
                    <p className="text-black font-semibold">
                        {isEdit ? "Edit Kelas" : "Tambahkan Kelas"}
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
                    <p className="text-green-700 font-medium">
                        {successMessage}
                    </p>
                )}

                {failMessage && (
                    <p className="text-red-700 font-medium">{failMessage}</p>
                )}

                <div className="flex gap-2 flex-col">
                    <label className="font-semibold">Tingkat</label>

                    <select
                        value={tingkat}
                        onChange={(e) => handleTingkatChange(e.target.value)}
                        required
                        className={inputClass}
                    >
                        <option value="X">X</option>
                        <option value="XI">XI</option>
                        <option value="XII">XII</option>
                    </select>
                </div>

                <div className="flex gap-2 flex-col">
                    <label className="font-semibold">Jurusan</label>

                    <select
                        value={jurusanId}
                        onChange={(e) => handleJurusanChange(e.target.value)}
                        required
                        className={inputClass}
                    >
                        <option value="">Pilih Jurusan</option>
                        {jurusanList.map((jurusan) => (
                            <option key={jurusan.id} value={jurusan.id}>
                                {jurusan.kode} - {jurusan.nama}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex gap-2 flex-col">
                    <label className="font-semibold">Kode Kelas</label>

                    <input
                        type="text"
                        value={kodeKelas}
                        onChange={(e) =>
                            setKodeKelas(e.target.value.toUpperCase())
                        }
                        required
                        placeholder="Contoh X-RPL-1"
                        className={inputClass}
                    />
                </div>

                <div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="bg-blue-700 text-white px-4 py-2 rounded-lg disabled:opacity-50 w-full"
                    >
                        {loading
                            ? "Menyimpan..."
                            : isEdit
                              ? "Simpan Perubahan"
                              : "Simpan Kelas"}
                    </button>
                </div>
            </form>
        </div>
    );
}
