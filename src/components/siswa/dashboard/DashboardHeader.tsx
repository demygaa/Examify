import Link from "next/link";
import { GraduationCapIcon, Send } from "lucide-react";

type Props = {
    nama: string;
    kelas: string | null;
};

export default function DashboardHeader({ nama, kelas }: Props) {
    return (
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 lg:mb-[30px] gap-4">
            {/* Bagian kiri */}
            <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                    Dashboard Siswa
                </h1>

                <p className="mt-1 text-sm sm:text-[15px] text-slate-500">
                    Selamat datang kembali, {nama}!
                </p>
            </div>

            {/* Bagian kanan */}
            <div className="flex items-center gap-3 w-full sm:w-auto">
                <Link
                    href="/siswa/laporan"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                >
                    <Send size={16} />
                    Laporan
                </Link>
                <div className="text-left sm:text-right flex-1 sm:flex-none">
                    <p className="text-base sm:text-[18px] lg:text-[20px] font-semibold text-slate-900">
                        {nama}
                    </p>

                    <p className="text-sm sm:text-[15px] text-slate-500">
                        {kelas ?? "-"}
                    </p>
                </div>

                <div className="flex items-center justify-center relative h-[50px] w-[50px] sm:h-[55px] sm:w-[55px] lg:h-[60px] lg:w-[60px] overflow-hidden rounded-full border border-slate-200 flex-shrink-0">
                   <GraduationCapIcon size={35}
                    color="blue"
                   />
                </div>
            </div>
        </header>
    );
}