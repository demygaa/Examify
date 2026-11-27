"use client";

import { useState } from "react";

type FilterOption = {
    label: string;
    value: string;
};

type FilterTime = {
    options: FilterOption[];
    value?: string;
    onChange?: (value: string) => void;
};

export default function ExamFilter({
    options,
    value,
    onChange,
}: FilterTime) {
    const [internalValue, setInternalValue] = useState(options[0]?.value);
    const active = value ?? internalValue;

    const handleChange = (value: string) => {
        setInternalValue(value);
        onChange?.(value);
    };

    return (
        <div className="flex w-full sm:w-fit items-center gap-1 sm:gap-3 rounded-xl border border-slate-300 bg-slate-100 p-1 sm:p-1.5 overflow-x-auto">
            {options.map((option) => {
                const isActive = active === option.value;

                return (
                    <button
                        key={option.value}
                        onClick={() => handleChange(option.value)}
                        className={`rounded-lg px-4 sm:px-6 py-1.5 sm:py-2.5 text-xs sm:text-[15px] font-semibold transition whitespace-nowrap ${
                            isActive
                                ? "bg-white text-blue-700 shadow-sm"
                                : "text-slate-500 hover:text-slate-900"
                        }`}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}