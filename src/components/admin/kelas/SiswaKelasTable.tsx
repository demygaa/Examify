"use client";

import { Trash2 } from "lucide-react";
import type { SiswaKelasInfo } from "@/src/lib/kelas-detail";

type Props = {
    siswa: SiswaKelasInfo[];
    canEdit: boolean;
    onRemove: (siswa: SiswaKelasInfo) => void;
};

export default function SiswaKelasTable({ siswa, canEdit, onRemove }: Props) {
    return (
        <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white">
            <table className="w-full text-left">
                <thead>
                    <tr className="border-b border-slate-300 bg-slate-50 text-[11px]">
                        <th className="px-3 py-3">NOMOR</th>
                        <th className="px-3 py-3">NISN</th>
                        <th className="px-3 py-3">NAMA</th>
                        <th className="px-3 py-3">STATUS</th>
                        {canEdit && (
                            <th className="px-3 py-3 text-center">ACTION</th>
                        )}
                    </tr>
                </thead>
                <tbody>
                    {siswa.length === 0 ? (
                        <tr>
                            <td
                                colSpan={canEdit ? 5 : 4}
                                className="px-3 py-8 text-center text-sm text-slate-500"
                            >
                                Belum ada siswa di kelas ini
                            </td>
                        </tr>
                    ) : (
                        siswa.map((item, index) => (
                            <tr
                                key={item.siswaId}
                                className="border-b border-slate-200 last:border-0"
                            >
                                <td className="px-3 py-3 text-sm">
                                    {index + 1}
                                </td>
                                <td className="px-3 py-3 text-sm">{item.nisn}</td>
                                <td className="px-3 py-3 text-sm">{item.nama}</td>
                                <td className="px-3 py-3 text-sm">
                                    {item.status}
                                </td>
                                {canEdit && (
                                    <td className="px-3 py-3">
                                        <div className="flex justify-center">
                                            <button
                                                type="button"
                                                aria-label={`Keluarkan ${item.nama}`}
                                                onClick={() => onRemove(item)}
                                                className="text-slate-500 hover:text-red-600"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                )}
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}
