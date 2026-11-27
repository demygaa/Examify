import { ChevronLeft, ChevronRight } from "lucide-react";

type RiwayatPaginationProps = {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    onPageChange: (page: number) => void;
};

export default function RiwayatPagination({
    page,
    pageSize,
    total,
    totalPages,
    onPageChange,
}: RiwayatPaginationProps) {
    if (total === 0) return null;

    const dari = (page - 1) * pageSize + 1;
    const sampai = Math.min(page * pageSize, total);

    return (
        <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-xs text-slate-500">
                Menampilkan {dari}-{sampai} dari {total} ujian
            </p>

            <div className="flex items-center gap-2">
                <button
                    aria-label="Halaman sebelumnya"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    type="button"
                >
                    <ChevronLeft size={16} />
                </button>

                <span className="text-xs font-medium text-slate-700">
                    {page} / {totalPages}
                </span>

                <button
                    aria-label="Halaman berikutnya"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                    type="button"
                >
                    <ChevronRight size={16} />
                </button>
            </div>
        </div>
    );
}
