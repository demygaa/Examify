import {
    CalendarDays,
    CircleCheck,
    Clock3,
    Download,
    FileText,
    ListOrdered,
    UsersRound,
} from "lucide-react";
import Link from "next/link";
import { formatAngka } from "@/src/lib/riwayat-ujian";
import type { RiwayatUjianKartu } from "@/src/lib/ujian-types";

type CardExamResultProps = {
    ujian: RiwayatUjianKartu;
};

export default function CardExamResult({ ujian }: CardExamResultProps) {
    const {
        id,
        judul,
        mapel,
        kelas,
        tahun,
        jumlahSoal,
        jumlahPeserta,
        tanggal,
        durasiMenit,
        rataRata,
        tertinggi,
        terendah,
        persentaseLulus,
        menungguKoreksi,
    } = ujian;

    const hurufJudul = Array.from(judul);
    const judulTampil =
        hurufJudul.length > 15 ? `${hurufJudul.slice(0, 15).join("")}..` : judul;

    return (
        <div className="flex h-full w-full flex-col rounded-xl border border-slate-300 bg-white p-3 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                    <h2
                        className="text-base font-semibold text-slate-900 sm:text-[18px]"
                        title={judul}
                    >
                        {judulTampil}
                    </h2>

                    <p className="mt-1 line-clamp-1 text-xs text-slate-700 sm:text-[14px]">
                        {mapel}
                    </p>
                </div>

                <span className="flex shrink-0 items-center gap-1 rounded-md bg-blue-100 px-1.5 py-1 text-[10px] font-medium text-blue-700 sm:px-2">
                    <CircleCheck
                        size={12}
                        fill="currentColor"
                        className="sm:h-3.5 sm:w-3.5"
                    />
                    Selesai
                </span>
            </div>

            <div className="mt-3 flex items-center justify-between sm:mt-4">
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {kelas.map((item) => (
                        <span
                            key={item}
                            className="rounded-full border border-slate-300 px-1.5 py-0.5 text-[10px] text-slate-700 sm:px-2 sm:py-1 sm:text-[11px]"
                        >
                            {item}
                        </span>
                    ))}
                </div>

                <span className="ml-2 whitespace-nowrap text-[10px] text-slate-500 sm:text-[12px]">
                    TA {tahun}
                </span>
            </div>

            <hr className="my-3 border-slate-200 sm:my-4" />

            <div className="grid grid-cols-2 gap-y-2 text-xs text-slate-700 sm:gap-y-3 sm:text-[13px]">
                <div className="flex items-center gap-1.5 sm:gap-2">
                    <ListOrdered size={14} className="sm:h-4 sm:w-4" />
                    <span>{jumlahSoal} Soal</span>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                    <UsersRound size={14} className="sm:h-4 sm:w-4" />
                    <span className="line-clamp-1">{jumlahPeserta} Peserta</span>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                    <CalendarDays size={14} className="sm:h-4 sm:w-4" />
                    <span className="line-clamp-1">{tanggal}</span>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                    <Clock3 size={14} className="sm:h-4 sm:w-4" />
                    <span>{durasiMenit} Menit</span>
                </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 bg-[#F5F5FC] p-2 sm:mt-4 sm:gap-3 sm:p-4">
                <div>
                    <p className="text-[9px] text-slate-500 sm:text-[10px]">
                        RATA-RATA
                    </p>
                    <p className="text-xs font-semibold text-slate-900 sm:text-sm">
                        {formatAngka(rataRata)}
                    </p>
                </div>

                <div>
                    <p className="text-[9px] text-slate-500 sm:text-[10px]">
                        TERTINGGI
                    </p>
                    <p className="text-xs font-semibold text-orange-600 sm:text-sm">
                        {formatAngka(tertinggi)}
                    </p>
                </div>

                <div>
                    <p className="text-[9px] text-slate-500 sm:text-[10px]">
                        TERENDAH
                    </p>
                    <p className="text-xs font-semibold text-red-600 sm:text-sm">
                        {formatAngka(terendah)}
                    </p>
                </div>

                <div>
                    <p className="text-[9px] text-slate-500 sm:text-[10px]">
                        KELULUSAN
                    </p>
                    <p className="text-xs font-semibold text-blue-600 sm:text-sm">
                        {formatAngka(persentaseLulus)}%
                    </p>
                </div>

                {menungguKoreksi > 0 && (
                    <p className="col-span-2 text-[10px] text-amber-600">
                        {menungguKoreksi} jawaban esai belum dikoreksi
                    </p>
                )}
            </div>

            <div className="mt-auto flex shrink-0 gap-2 pt-3 sm:pt-5">
                <Link
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 py-2 text-[11px] font-medium text-white sm:gap-2 sm:py-2.5 sm:text-[13px]"
                    href={`/guru/history/detailhasil/${id}`}
                >
                    <FileText size={14} className="sm:h-4 sm:w-4" />
                    <span className="line-clamp-1">Lihat Hasil</span>
                </Link>

                <a
                    aria-label={`Unduh hasil ${judul} sebagai PDF`}
                    className="flex w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 sm:w-[44px]"
                    download
                    href={`/api/guru/history/${id}/export?format=pdf`}
                >
                    <Download size={14} className="sm:h-4 sm:w-4" />
                </a>
            </div>
        </div>
    );
}
