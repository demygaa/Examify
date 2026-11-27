"use client";

import { useState } from "react";
import ShowDone from "./ShowDone";

type NavigationBottomProps = {
    index: number;
    total: number;
    ditandai: boolean;
    onSebelumnya: () => void;
    onBerikutnya: () => void;
    onTandai: () => void;
    onSelesai: () => void | Promise<void>;
    sedangMenyelesaikan?: boolean;
};

export default function NavigationBottom({
    index,
    total,
    ditandai,
    onSebelumnya,
    onBerikutnya,
    onTandai,
    onSelesai,
    sedangMenyelesaikan = false,
}: NavigationBottomProps) {
    const [showDone, setShowDone] = useState(false);

    return (
        <>
            <div className="bg-white border-slate-300 border-t px-3 sm:px-[15px] grid grid-cols-2 sm:grid-cols-4 py-3 sm:py-4 mt-auto gap-2">
                <button
                    type="button"
                    onClick={onSebelumnya}
                    disabled={index === 0}
                    className="rounded-xl bg-blue-600 px-3 py-2 font-semibold text-sm text-white disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-base"
                >
                    Sebelumnya
                </button>

                <button
                    type="button"
                    onClick={onTandai}
                    aria-pressed={ditandai}
                    className={`rounded-xl border px-2 py-2 font-semibold text-sm sm:px-4 sm:py-4 sm:text-base ${
                        ditandai
                            ? "border-amber-700 bg-amber-50 text-amber-800"
                            : "border-[#943700] bg-white text-[#943700]"
                    }`}
                >
                    {ditandai ? "Hapus Tanda" : "Tandai"}
                </button>

                <button
                    type="button"
                    onClick={onBerikutnya}
                    disabled={index >= total - 1}
                    className="rounded-xl bg-blue-600 px-3 py-2 font-semibold text-sm text-white disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-base"
                >
                    Berikutnya
                </button>

                <button
                    type="button"
                    onClick={() => setShowDone(true)}
                    disabled={sedangMenyelesaikan}
                    className="rounded-xl bg-green-600 px-3 py-2 font-semibold text-sm text-white sm:px-4 sm:text-base disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {sedangMenyelesaikan ? "Menyimpan..." : "Selesai"}
                </button>
            </div>

            <ShowDone
                isOpen={showDone}
                loading={sedangMenyelesaikan}
                onConfirm={async () => {
                    setShowDone(false);
                    await onSelesai();
                }}
                onCancel={() => setShowDone(false)}
            />
        </>
    );
}
