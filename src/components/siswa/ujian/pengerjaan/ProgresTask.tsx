type ProgresPengerjaanProps = {
    terjawab: number;
    total: number;
};

export default function ProgresPengerjaan({
    terjawab,
    total,
}: ProgresPengerjaanProps) {
    const persen = total > 0 ? Math.round((terjawab / total) * 100) : 0;

    return (
        <div className="bg-white p-3 sm:p-[15px] rounded-xl">
            <h1 className="font-semibold text-base sm:text-[18px]">Progres Ujian</h1>
            <div className="flex flex-row gap-3 sm:gap-4 mt-2">
                <div className="h-2 sm:h-2.5 w-full rounded-full bg-slate-200">
                    <div
                        className="h-2 sm:h-2.5 rounded-full bg-blue-600 transition-all"
                        style={{ width: `${persen}%` }}
                    />
                </div>
                <p className="text-black text-xs sm:text-sm w-auto sm:w-[300px]">
                    {terjawab} soal dari {total} soal ({persen}%)
                </p>
            </div>
        </div>
    );
}
