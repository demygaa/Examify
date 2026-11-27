import { File } from "lucide-react";

type CardDetailTitleProps = {
    title: string;
    kelas: string;
    soal: string;
    status: "BERLANGSUNG" | "SELESAI";
};

export default function CardDetaiTitle({
    title,
    kelas,
    soal,
    status,
}: CardDetailTitleProps) {
    const berlangsung = status === "BERLANGSUNG";
    const badgeClass = berlangsung
        ? "bg-green-100 text-green-700"
        : "bg-slate-200 text-slate-700";

    return (
        <div className="bg-white p-[27px] border border-slate-300 shadow-sm rounded-xl flex flex-row gap-3 items-center w-fit">
            <File
                size={45}
                color="blue"
                className="bg-blue-100 p-2 rounded-full"
            />
            <div className="flex flex-col gap-1">
                <p className="text-black font-semibold text-[20px]">{title}</p>
                <p className="text-slate-500 font-semibold text-[15px]">
                    Kelas {kelas} • Soal {soal}
                </p>
            </div>
            <div className="shrink-0">
                <p
                    className={`w-fit whitespace-nowrap px-2 py-1 rounded-xl text-[15px] font-semibold ${badgeClass}`}
                >
                    • {berlangsung ? "Berlangsung" : "Selesai"}
                </p>
            </div>
        </div>
    );
}
