"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, NotebookIcon, Pencil, Trash2 } from "lucide-react";
import type { BankSoalItem } from "@/src/components/guru/banksoal/BankSoalList";

const STATUS_STYLE: Record<BankSoalItem["status"], string> = {
    DRAFT: "bg-slate-100 text-slate-600",
    SIAP: "bg-green-100 text-green-700",
    TERJADWAL: "bg-green-100 text-green-700",
    BERLANGSUNG: "bg-blue-100 text-blue-700",
    SELESAI: "bg-amber-100 text-amber-700",
};

export default function CardSoal({
    id,
    mapel,
    judul,
    deskripsi,
    status,
    statusLabel,
    jumlahSoal,
    soal,
    recent,
}: Omit<BankSoalItem, "value">) {
    const router = useRouter();
    const [menghapus, setMenghapus] = useState(false);

    const hapusBankSoal = async () => {
        if (!window.confirm(`Hapus bank soal "${judul}"?`)) return;

        setMenghapus(true);

        try {
            const response = await fetch(`/api/guru/banksoal/${id}`, {
                method: "DELETE",
            });
            const result = (await response.json()) as {
                success: boolean;
                message?: string;
            };

            if (!response.ok || !result.success) {
                window.alert(result.message ?? "Gagal menghapus bank soal");
                return;
            }

            router.refresh();
        } catch {
            window.alert("Terjadi kesalahan jaringan");
        } finally {
            setMenghapus(false);
        }
    };

    return (
        <div className="bg-white text-black p-3 sm:p-[27px] gap-3 sm:gap-4 flex flex-col rounded-xl shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
                <span className="p-1 sm:p-2 bg-blue-200 text-blue-700 font-semibold rounded-xl w-fit text-xs sm:text-sm">
                    {mapel}
                </span>

                <span
                    className={`rounded-xl px-2 py-1 text-xs font-semibold ${STATUS_STYLE[status]}`}
                >
                    {statusLabel}
                </span>
            </div>

            <div>
                <p className="text-2xl sm:text-[35px] font-semibold line-clamp-2">
                    {judul}
                </p>
                <p className="text-sm sm:text-[20px] text-slate-400 line-clamp-2">
                    {soal || deskripsi || "Belum ada deskripsi"}
                </p>
            </div>

            <hr className="text-slate-400" />

            <div className="flex flex-col sm:flex-row justify-between gap-2 sm:gap-0">
                <div className="flex flex-col sm:flex-row gap-1 sm:gap-3">
                    <div className="flex flex-row gap-1.5 sm:gap-2 items-center">
                        <NotebookIcon size={16} className="sm:w-4 sm:h-4" />
                        <p className="text-xs sm:text-sm">
                            {jumlahSoal} soal tersimpan
                        </p>
                    </div>
                    <div className="flex flex-row gap-1.5 sm:gap-2 items-center">
                        <Clock size={16} className="sm:w-4 sm:h-4" />
                        <p className="text-xs sm:text-sm">
                            Diubah {new Date(recent).toLocaleDateString("id-ID")}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3 self-start sm:self-auto">
                    <Link
                        href={`/guru/banksoal/${id}`}
                        className="text-blue-700 font-semibold text-sm"
                    >
                        Lihat pratinjau
                    </Link>

                    <Link
                        href={`/guru/banksoal/${id}/edit`}
                        aria-label={`Edit ${judul}`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                    >
                        <Pencil size={15} />
                    </Link>

                    <button
                        type="button"
                        disabled={menghapus}
                        onClick={hapusBankSoal}
                        aria-label={`Hapus ${judul}`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                        <Trash2 size={15} />
                    </button>
                </div>
            </div>
        </div>
    );
}
