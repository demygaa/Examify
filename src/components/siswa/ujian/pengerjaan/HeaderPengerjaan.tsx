import { AlertCircle, CheckCircle, Loader2, Send } from "lucide-react";
import TimerExam from "./Timer";

type StatusSimpan = "idle" | "menyimpan" | "tersimpan" | "gagal";

type HeaderPengerjaanProps = {
    judul: string;
    mapel: string;
    deadline: string;
    onHabis: () => void;
    onLaporan: () => void;
    statusSimpan: StatusSimpan;
    tersimpanAt: string | null;
};

const infoSimpan: Record<StatusSimpan, { teks: string; kelas: string }> = {
    idle: {
        teks: "Jawaban akan tersimpan otomatis",
        kelas: "border-slate-200 bg-slate-100 text-slate-600",
    },
    menyimpan: {
        teks: "Menyimpan jawaban...",
        kelas: "border-blue-200 bg-blue-50 text-blue-700",
    },
    tersimpan: {
        teks: "Jawaban tersimpan",
        kelas: "border-blue-200 bg-blue-100 text-blue-700",
    },
    gagal: {
        teks: "Gagal menyimpan jawaban",
        kelas: "border-red-200 bg-red-50 text-red-700",
    },
};

export default function HeaderPengerjaan({
    judul,
    mapel,
    deadline,
    onHabis,
    onLaporan,
    statusSimpan,
    tersimpanAt,
}: HeaderPengerjaanProps) {
    const info = infoSimpan[statusSimpan];
    const jamTersimpan = tersimpanAt
        ? new Date(tersimpanAt).toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
          })
        : null;

    return (
        <div className="border-b-2 border-slate-300 flex flex-col sm:flex-row justify-between items-start sm:items-center p-3 sm:p-[15px] gap-3">
            <div className="min-w-0 text-black">
                <h1 className="text-lg sm:text-[22px] font-bold break-words">{judul}</h1>
                <p className="text-slate-600 text-sm sm:text-base">{mapel}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 w-full sm:w-auto">
                <div
                    className={`hidden sm:flex flex-row px-2 items-center gap-2 border rounded-xl ${info.kelas}`}
                >
                    {statusSimpan === "menyimpan" ? (
                        <Loader2 size={18} className="animate-spin" />
                    ) : statusSimpan === "gagal" ? (
                        <AlertCircle size={18} />
                    ) : (
                        <CheckCircle size={18} />
                    )}
                    <p className="text-xs sm:text-[15px] font-medium">
                        {info.teks}
                        {jamTersimpan && statusSimpan === "tersimpan"
                            ? ` · ${jamTersimpan}`
                            : ""}
                    </p>
                </div>
                <TimerExam deadline={deadline} onHabis={onHabis} />
                <button
                    type="button"
                    onClick={onLaporan}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm"
                >
                    <Send size={16} />
                    Laporan
                </button>
            </div>
        </div>
    );
}
