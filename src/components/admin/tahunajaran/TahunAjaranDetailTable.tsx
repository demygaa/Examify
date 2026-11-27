"use client";

import { useState } from "react";
import { Search } from "lucide-react";

export type DetailSiswa = {
    siswaId: string;
    username: string;
    nis: string;
    nama: string;
    kodeKelas: string;
    status: string;
};

export type DetailGuru = {
    karyawanId: string;
    username: string;
    nip: string | null;
    nama: string;
    mapel: { kode: string; nama: string }[];
    waliKelas: string[];
};

type TahunAjaranDetailTableProps = {
    siswa: DetailSiswa[];
    guru: DetailGuru[];
};

export default function TahunAjaranDetailTable({
    siswa,
    guru,
}: TahunAjaranDetailTableProps) {
    const [tab, setTab] = useState<"siswa" | "guru">("siswa");
    const [search, setSearch] = useState("");

    const filteredSiswa = siswa.filter((item) =>
        `${item.username} ${item.nis} ${item.nama} ${item.kodeKelas}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const filteredGuru = guru.filter((item) =>
        `${item.username} ${item.nip ?? ""} ${item.nama} ${item.mapel
            .map((m) => `${m.kode} ${m.nama}`)
            .join(" ")} ${item.waliKelas.join(" ")}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    return (
        <div className="min-w-0 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
            <div className="border-b border-slate-300">
                <div className="flex gap-5 px-3 pt-3">
                    <button
                        type="button"
                        onClick={() => setTab("siswa")}
                        className={`pb-3 text-[15px] font-medium ${
                            tab === "siswa"
                                ? "border-b-2 border-blue-600 text-blue-600 font-semibold"
                                : "text-slate-500"
                        }`}
                    >
                        Siswa ({siswa.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab("guru")}
                        className={`pb-3 text-[15px] font-medium ${
                            tab === "guru"
                                ? "border-b-2 border-blue-600 text-blue-600 font-semibold"
                                : "text-slate-500"
                        }`}
                    >
                        Guru ({guru.length})
                    </button>
                </div>
            </div>

            <div className="flex items-center gap-2 border-b border-slate-200 p-3">
                <Search size={17} className="text-slate-400" />
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={
                        tab === "siswa"
                            ? "Cari username, NISN, nama, atau kelas..."
                            : "Cari username, NIP, nama, mapel, atau kelas..."
                    }
                    className="w-full outline-none text-sm"
                />
            </div>

            <div className="overflow-x-auto">
                {tab === "siswa" ? (
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b border-slate-300 bg-slate-50 text-[11px]">
                                <th className="px-3 py-3">NO</th>
                                <th className="px-3 py-3">USERNAME</th>
                                <th className="px-3 py-3">NISN</th>
                                <th className="px-3 py-3">NAMA</th>
                                <th className="px-3 py-3">KELAS</th>
                                <th className="px-3 py-3">STATUS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredSiswa.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-3 py-8 text-center text-slate-500"
                                    >
                                        Belum ada data siswa
                                    </td>
                                </tr>
                            ) : (
                                filteredSiswa.map((item, index) => (
                                    <tr
                                        key={item.siswaId}
                                        className="border-b border-slate-200"
                                    >
                                        <td className="px-3 py-3">
                                            {index + 1}
                                        </td>
                                        <td className="px-3 py-3 font-medium">
                                            {item.username}
                                        </td>
                                        <td className="px-3 py-3">{item.nis}</td>
                                        <td className="px-3 py-3">
                                            {item.nama}
                                        </td>
                                        <td className="px-3 py-3">
                                            {item.kodeKelas}
                                        </td>
                                        <td className="px-3 py-3">
                                            {item.status}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                ) : (
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b border-slate-300 bg-slate-50 text-[11px]">
                                <th className="px-3 py-3">NO</th>
                                <th className="px-3 py-3">USERNAME</th>
                                <th className="px-3 py-3">NIP</th>
                                <th className="px-3 py-3">NAMA</th>
                                <th className="px-3 py-3">MAPEL</th>
                                <th className="px-3 py-3">WALI KELAS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredGuru.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-3 py-8 text-center text-slate-500"
                                    >
                                        Belum ada data guru
                                    </td>
                                </tr>
                            ) : (
                                filteredGuru.map((item, index) => (
                                    <tr
                                        key={item.karyawanId}
                                        className="border-b border-slate-200"
                                    >
                                        <td className="px-3 py-3">
                                            {index + 1}
                                        </td>
                                        <td className="px-3 py-3 font-medium">
                                            {item.username}
                                        </td>
                                        <td className="px-3 py-3">
                                            {item.nip ?? "-"}
                                        </td>
                                        <td className="px-3 py-3">
                                            {item.nama}
                                        </td>
                                        <td className="px-3 py-3">
                                            {item.mapel.length > 0
                                                ? item.mapel
                                                      .map(
                                                          (m) =>
                                                              `${m.kode} - ${m.nama}`
                                                      )
                                                      .join(", ")
                                                : "-"}
                                        </td>
                                        <td className="px-3 py-3">
                                            {item.waliKelas.length > 0
                                                ? item.waliKelas.join(", ")
                                                : "-"}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
