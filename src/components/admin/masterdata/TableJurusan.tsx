"use client";

import { useState } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import JurusanDetailDrawer from "@/src/components/admin/masterdata/JurusanDetailDrawer";

export type JurusanData = {
    id: string;
    kode: string;
    nama: string;
    jumlahKelas: number;
};

type TableJurusanProps = {
    data: JurusanData[];
    onEdit?: (item: JurusanData) => void;
    onDelete?: (item: JurusanData) => void;
};

export default function TableJurusan({
    data,
    onEdit,
    onDelete,
}: TableJurusanProps) {
    const [selectedId, setSelectedId] = useState<string | null>(null);

    return (
        <>
            <div className="overflow-hidden border border-slate-300">
                <table className="w-full">
                    <thead className="bg-slate-50">
                        <tr className="border-b border-slate-300">
                            <th className="px-6 py-4 text-left text-sm font-semibold">
                                KODE
                            </th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">
                                NAMA JURUSAN
                            </th>
                            <th className="px-6 py-4 text-left text-sm font-semibold">
                                TOTAL KELAS
                            </th>
                            <th className="px-6 py-4 text-center text-sm font-semibold">
                                ACTIONS
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={4}
                                    className="px-6 py-8 text-center text-sm text-slate-500"
                                >
                                    Belum ada data jurusan
                                </td>
                            </tr>
                        ) : (
                            data.map((item) => (
                                <tr
                                    key={item.id}
                                    className="border-b border-slate-300 last:border-0"
                                >
                                    <td className="px-6 py-4 text-sm">
                                        {item.kode}
                                    </td>
                                    <td className="px-6 py-4 text-sm">
                                        {item.nama}
                                    </td>
                                    <td className="px-6 py-4 text-sm">
                                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                                            {item.jumlahKelas} kelas
                                        </span>
                                    </td>
                                    <td className="px-3 py-3">
                                        <div className="flex items-center justify-center gap-3">
                                            <button
                                                type="button"
                                                aria-label={`Lihat detail ${item.kode}`}
                                                onClick={() =>
                                                    setSelectedId(item.id)
                                                }
                                                className="text-slate-500 hover:text-slate-700"
                                            >
                                                <Eye size={17} />
                                            </button>
                                            {onEdit && (
                                                <button
                                                    type="button"
                                                    aria-label={`Edit ${item.kode}`}
                                                    onClick={() => onEdit(item)}
                                                    className="text-slate-500 hover:text-blue-700"
                                                >
                                                    <Pencil size={16} />
                                                </button>
                                            )}
                                            {onDelete && (
                                                <button
                                                    type="button"
                                                    aria-label={`Hapus ${item.kode}`}
                                                    onClick={() =>
                                                        onDelete(item)
                                                    }
                                                    className="text-slate-500 hover:text-red-600"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <JurusanDetailDrawer
                id={selectedId}
                onClose={() => setSelectedId(null)}
            />
        </>
    );
}
