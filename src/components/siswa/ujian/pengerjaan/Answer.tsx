"use client";

import Image from "next/image";
import { CheckCircle2 } from "lucide-react";

type AnswerOptionProps = {
    label: string;
    answer: string;
    gambarUrl?: string | null;
    selected?: boolean;
    disabled?: boolean;
    onClick?: () => void;
};

export default function AnswerOption({
    label,
    answer,
    gambarUrl,
    selected = false,
    disabled = false,
    onClick,
}: AnswerOptionProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-pressed={selected}
            className={`w-full min-h-[50px] rounded-xl border-2 px-2 py-2 sm:min-h-[60px] sm:px-3 flex items-center gap-2 sm:gap-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60
                ${
                    selected
                        ? "border-blue-600"
                        : "border-slate-300 hover:border-blue-400"
                }
            `}
        >
            <div
                className={`w-[26px] h-[26px] sm:w-[30px] sm:h-[30px] rounded-md flex items-center justify-center font-semibold text-xs sm:text-sm flex-shrink-0
                    ${
                        selected
                            ? "bg-blue-600 text-white"
                            : "bg-white border border-slate-300 text-slate-600"
                    }
                `}
            >
                {label}
            </div>

            <span className="min-w-0 break-words text-sm sm:text-[15px] text-slate-700">
                {answer}
            </span>

            <div className="ml-auto flex shrink-0 items-center gap-2">
                {gambarUrl && (
                    <Image
                        src={gambarUrl}
                        alt={`Gambar opsi ${label}`}
                        width={64}
                        height={64}
                        unoptimized
                        className="h-12 w-12 rounded-md object-contain sm:h-14 sm:w-14"
                    />
                )}
                {selected && (
                    <CheckCircle2
                        size={18}
                        className="text-blue-600 sm:w-[21px] sm:h-[21px]"
                    />
                )}
            </div>
        </button>
    );
}
