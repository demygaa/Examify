import { RefreshCcw } from "lucide-react";

type HeaderTableMonProps = {
    onRefresh: () => void;
    diperbarui: string;
    sedangMuat: boolean;
};

export default function HeaderTableMon({
    onRefresh,
    diperbarui,
    sedangMuat,
}: HeaderTableMonProps) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
            <div>
                <p className="text-black font-semibold">Daftar Peserta Ujian</p>
                <p className="text-xs text-slate-500">Diperbarui {diperbarui} WIB</p>
            </div>
            <button
                type="button"
                onClick={onRefresh}
                disabled={sedangMuat}
                className="flex flex-row items-center gap-2 p-2 bg-slate-300 disabled:opacity-70 w-fit rounded-xl"
            >
                <RefreshCcw
                    size={20}
                    color="white"
                    className={sedangMuat ? "animate-spin" : ""}
                />
                <p className="text-white font-semibold text-[15px]">
                    Refresh 5s
                </p>
            </button>
        </div>
    );
}
