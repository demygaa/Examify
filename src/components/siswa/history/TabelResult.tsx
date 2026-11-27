"use client";

import { useState } from "react";
import type { RiwayatUjianSiswaItem } from "@/src/lib/ujian-types";
import ExamHistoryFilter from "./ExamHistoryFilter";
import ExamHistoryPagination from "./ExamPagenation";

type Props = {
    exams: RiwayatUjianSiswaItem[];
    mapelOptions: string[];
};

const itemsPerPage = 4;

export default function ExamHistoryTable({ exams, mapelOptions }: Props) {
    const [selectedMapel, setSelectedMapel] = useState("Semua Subjek");
    const [selectedSort, setSelectedSort] = useState("Terbaru");
    const [currentPage, setCurrentPage] = useState(1);

    const filteredExams =
        selectedMapel === "Semua Subjek"
            ? [...exams]
            : exams.filter((exam) => exam.mapel === selectedMapel);

    if (selectedSort === "Terlama") filteredExams.reverse();

    const totalPages = Math.max(1, Math.ceil(filteredExams.length / itemsPerPage));
    const halamanAktif = Math.min(currentPage, totalPages);
    const startIndex = (halamanAktif - 1) * itemsPerPage;
    const currentExams = filteredExams.slice(startIndex, startIndex + itemsPerPage);

    return (
        <div className="mt-6 lg:mt-[30px] overflow-x-auto rounded-xl border border-slate-300 bg-white">
            <ExamHistoryFilter
                mapelOptions={mapelOptions}
                selectedMapel={selectedMapel}
                selectedSort={selectedSort}
                onMapelChange={(value) => {
                    setSelectedMapel(value);
                    setCurrentPage(1);
                }}
                onSortChange={(value) => {
                    setSelectedSort(value);
                    setCurrentPage(1);
                }}
            />

            <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                    <tr className="border-b border-slate-300 bg-slate-50 text-[11px] text-black">
                        <th className="px-3 py-3 sm:px-5">JUDUL UJIAN</th>
                        <th className="px-2 py-3 sm:px-5">SUBJEK</th>
                        <th className="px-2 py-3 sm:px-5">TANGGAL</th>
                        <th className="px-2 py-3 sm:px-5">NILAI</th>
                        <th className="px-2 py-3 sm:px-5">STATUS</th>
                    </tr>
                </thead>

                <tbody>
                    {currentExams.length > 0 ? (
                        currentExams.map((exam) => (
                            <tr
                                key={exam.id}
                                className="border-b border-slate-200 text-black last:border-0"
                            >
                                <td className="px-3 py-3 sm:px-5">
                                    <p className="line-clamp-2 font-semibold">
                                        {exam.judul}
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        ID: EX-{exam.id.slice(0, 8)}
                                    </p>
                                </td>
                                <td className="px-2 py-3 sm:px-5">
                                    <span className="inline-flex rounded-full bg-blue-200 px-2 py-1 text-xs font-semibold text-blue-700">
                                        {exam.mapel}
                                    </span>
                                </td>
                                <td className="whitespace-nowrap px-2 py-3 sm:px-5 text-xs">
                                    {exam.tanggal}
                                </td>
                                <td className="px-2 py-3 font-semibold sm:px-5">
                                    {exam.nilai}
                                </td>
                                <td className="px-2 py-3 sm:px-5">
                                    <p className="font-medium">{exam.status}</p>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        {exam.keterangan}
                                    </p>
                                </td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td
                                className="px-3 py-8 text-center text-sm text-slate-500"
                                colSpan={5}
                            >
                                Belum ada ujian yang selesai.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>

            <ExamHistoryPagination
                currentPage={halamanAktif}
                totalPages={totalPages}
                totalItems={filteredExams.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
            />
        </div>
    );
}
