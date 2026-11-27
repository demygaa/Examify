import { RotateCcw, Search } from "lucide-react";

type HeaderTableJurusanProps = {
    search: string;
    onSearchChange: (value: string) => void;
    onReset: () => void;
};

export default function HeaderTableJurusan({
    search,
    onSearchChange,
    onReset,
}: HeaderTableJurusanProps) {
    return (
        <div className="p-[10px]">
            <div className="flex flex-row items-center justify-between">
                <div className="relative w-[270px]">
                    <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                        type="text"
                        value={search}
                        onChange={(event) => onSearchChange(event.target.value)}
                        placeholder="Cari kode atau nama jurusan..."
                        className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none"
                    />
                </div>
                <button
                    type="button"
                    onClick={onReset}
                    className="flex items-center gap-1 px-2 py-2 text-sm"
                >
                    <RotateCcw size={14} />
                    Reset
                </button>
            </div>
        </div>
    );
}
