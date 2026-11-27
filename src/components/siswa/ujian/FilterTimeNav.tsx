"use client";

import { useRouter } from "next/navigation";
import FilterTime from "./FilterTime";

type FilterOption = {
    label: string;
    value: string;
};

type FilterTimeNavProps = {
    options: FilterOption[];
    value: string;
    error?: string;
    selesai?: string;
};

export default function FilterTimeNav({
    options,
    value,
    error,
    selesai,
}: FilterTimeNavProps) {
    const router = useRouter();

    return (
        <FilterTime
            options={options}
            value={value}
            onChange={(next) => {
                const params = new URLSearchParams();
                if (error) params.set("error", error);
                if (selesai) params.set("selesai", selesai);
                if (next !== "all") params.set("status", next);

                const query = params.toString();
                router.push(`/siswa/ujian${query ? `?${query}` : ""}`);
            }}
        />
    );
}
