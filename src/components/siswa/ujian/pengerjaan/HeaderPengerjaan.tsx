import { CheckCircle } from "lucide-react";
import TimerExam from "./Timer";

type HeaderPengerjaanProps = {
    judul: string;
    mapel: string;
    deadline: string;
    onHabis: () => void;
};

export default function HeaderPengerjaan({
    judul,
    mapel,
    deadline,
    onHabis,
}: HeaderPengerjaanProps) {
    return (
        <div className="border-b-2 border-slate-300 flex flex-col sm:flex-row justify-between items-start sm:items-center p-3 sm:p-[15px] gap-3">
            <div className="min-w-0 text-black">
                <h1 className="text-lg sm:text-[22px] font-bold break-words">{judul}</h1>
                <p className="text-slate-600 text-sm sm:text-base">{mapel}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 w-full sm:w-auto">
                <div className="hidden sm:flex flex-row px-2 items-center gap-2 bg-blue-100 border border-blue-200 rounded-xl">
                    <CheckCircle size={18} color="blue" />
                    <p className="text-black text-xs sm:text-[15px]">
                        Progres tersimpan di sesi ini
                    </p>
                </div>
                <TimerExam deadline={deadline} onHabis={onHabis} />
            </div>
        </div>
    );
}
