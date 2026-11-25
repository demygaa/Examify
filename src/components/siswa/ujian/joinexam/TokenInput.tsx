"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";

const PANJANG_TOKEN = 6;
const KARAKTER_TIDAK_VALID = /[^A-HJ-NP-Z2-9]/g;

type TokenInputProps = {
    value: string;
    onChange: (nilai: string) => void;
    error?: boolean;
    disabled?: boolean;
};

export default function TokenInput({
    value,
    onChange,
    error,
    disabled = false,
}: TokenInputProps) {
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
    const karakter = Array.from({ length: PANJANG_TOKEN }, (_, index) => value[index] ?? "");

    const simpan = (berikutnya: string[]) => {
        onChange(berikutnya.join("").slice(0, PANJANG_TOKEN));
    };

    const handleChange = (index: number, nilai: string) => {
        const bersih = nilai.toUpperCase().replace(KARAKTER_TIDAK_VALID, "");
        const berikutnya = [...karakter];

        if (!bersih) {
            berikutnya[index] = "";
            simpan(berikutnya);
            return;
        }

        for (
            let offset = 0;
            offset < bersih.length && index + offset < PANJANG_TOKEN;
            offset += 1
        ) {
            berikutnya[index + offset] = bersih[offset];
        }

        simpan(berikutnya);
        inputRefs.current[Math.min(index + bersih.length, PANJANG_TOKEN - 1)]?.focus();
    };

    const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Backspace") {
            event.preventDefault();
            const berikutnya = [...karakter];
            if (karakter[index]) {
                berikutnya[index] = "";
            } else if (index > 0) {
                berikutnya[index - 1] = "";
                inputRefs.current[index - 1]?.focus();
            }
            simpan(berikutnya);
        } else if (event.key === "ArrowLeft" && index > 0) {
            event.preventDefault();
            inputRefs.current[index - 1]?.focus();
        } else if (event.key === "ArrowRight" && index < PANJANG_TOKEN - 1) {
            event.preventDefault();
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
        const teks = event.clipboardData
            .getData("text")
            .toUpperCase()
            .replace(KARAKTER_TIDAK_VALID, "");

        if (!teks) {
            event.preventDefault();
            return;
        }

        event.preventDefault();
        const berikutnya = Array.from({ length: PANJANG_TOKEN }, (_, index) => teks[index] ?? "");
        simpan(berikutnya);
        inputRefs.current[Math.min(teks.length, PANJANG_TOKEN - 1)]?.focus();
    };

    return (
        <div className="w-full">
            <div className="flex flex-wrap items-center justify-start gap-2 sm:justify-center sm:gap-3">
                {karakter.map((char, index) => (
                    <input
                        key={index}
                        ref={(element) => {
                            inputRefs.current[index] = element;
                        }}
                        value={char}
                        onChange={(event) => handleChange(index, event.target.value)}
                        onKeyDown={(event) => handleKeyDown(index, event)}
                        onPaste={handlePaste}
                        disabled={disabled}
                        maxLength={1}
                        autoComplete="off"
                        autoCapitalize="characters"
                        inputMode="text"
                        aria-label={`Karakter token ${index + 1}`}
                        className={`h-12 w-11 rounded-lg border-2 bg-white text-center text-lg font-bold uppercase text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:opacity-60 sm:h-14 sm:w-12 sm:text-xl ${
                            error ? "border-red-400" : "border-slate-300"
                        }`}
                    />
                ))}
            </div>
            <p className="mt-2 text-center text-xs text-slate-500 sm:text-sm">
                6 karakter yang dibagikan pengawas ujian
            </p>
        </div>
    );
}
