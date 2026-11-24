"use client";

import Link from "next/link";
import { ArrowUpCircle, Eye, Pencil, Power, Trash2 } from "lucide-react";

export type TahunAjaranData = {
    id: string;
    nama: string;
    isActive: boolean;
    createdAt: string;
    jumlahSiswa: number;
    jumlahGuru: number;
    jumlahWaliKelas: number;
};

type TahunAjaranTableProps = {
    data: TahunAjaranData[];
    onEdit: (item: TahunAjaranData) => void;
    onDelete: (item: TahunAjaranData) => void;
    onActivate: (item: TahunAjaranData) => void;
    onPromote: (item: TahunAjaranData) => void;
};

export default function TahunAjaranTable({
    data,
    onEdit,
    onDelete,
    onActivate,
    onPromote,
}: TahunAjaranTableProps) {
    return (
        <table className="w-full text-left">
            <thead>
                <tr className="border-b border-slate-300 bg-slate-50 text-[11px]">
                    <th className="px-3 py-3">NO</th>
                    <th className="px-3 py-3">TAHUN AJARAN</th>
                    <th className="px-3 py-3">STATUS</th>
                    <th className="px-3 py-3">SISWA</th>
                    <th className="px-3 py-3">GURU</th>
                    <th className="px-3 py-3">WALI KELAS</th>
                    <th className="px-3 py-3 text-center">ACTIONS</th>
                </tr>
            </thead>
            <tbody>
                {data.length === 0 ? (
                    <tr>
                        <td
                            colSpan={7}
                            className="px-3 py-8 text-center text-sm text-slate-500"
                        >
                            Belum ada data tahun ajaran
                        </td>
                    </tr>
                ) : (
                    data.map((item, index) => (
                        <tr
                            key={item.id}
                            className="border-b border-slate-200"
                        >
                            <td className="px-3 py-3 text-sm">{index + 1}</td>
                            <td className="px-3 py-3 text-sm font-medium">
                                {item.nama}
                            </td>
                            <td className="px-3 py-3">
                                <span
                                    className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                                        item.isActive
                                            ? "bg-green-100 text-green-700"
                                            : "bg-slate-100 text-slate-600"
                                    }`}
                                >
                                    {item.isActive ? "AKTIF" : "NONAKTIF"}
                                </span>
                            </td>
                            <td className="px-3 py-3 text-sm">
                                {item.jumlahSiswa}
                            </td>
                            <td className="px-3 py-3 text-sm">
                                {item.jumlahGuru}
                            </td>
                            <td className="px-3 py-3 text-sm">
                                {item.jumlahWaliKelas}
                            </td>
                            <td className="px-3 py-3">
                                <div className="flex items-center justify-center gap-3">
                                    <Link
                                        href={`/admin/tahunajaran/${item.id}`}
                                        aria-label={`Detail ${item.nama}`}
                                        className="text-slate-500 hover:text-slate-700"
                                    >
                                        <Eye size={17} />
                                    </Link>

                                    <button
                                        type="button"
                                        aria-label={`Promosi ${item.nama}`}
                                        title="Naikkan ke tahun ajaran ini"
                                        onClick={() => onPromote(item)}
                                        className="text-slate-500 hover:text-indigo-600"
                                    >
                                        <ArrowUpCircle size={17} />
                                    </button>

                                    {!item.isActive && (
                                        <button
                                            type="button"
                                            aria-label={`Aktifkan ${item.nama}`}
                                            title="Jadikan tahun ajaran aktif"
                                            onClick={() => onActivate(item)}
                                            className="text-slate-500 hover:text-green-600"
                                        >
                                            <Power size={17} />
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        aria-label={`Edit ${item.nama}`}
                                        onClick={() => onEdit(item)}
                                        className="text-slate-500 hover:text-blue-700"
                                    >
                                        <Pencil size={16} />
                                    </button>

                                    <button
                                        type="button"
                                        aria-label={`Hapus ${item.nama}`}
                                        onClick={() => onDelete(item)}
                                        className="text-slate-500 hover:text-red-600"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))
                )}
            </tbody>
        </table>
    );
}
