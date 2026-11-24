"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, Info } from "lucide-react";
import { useGuruSession } from "@/src/components/guru/GuruSessionProvider";
import { SEMESTER_LABEL, type Semester } from "@/src/lib/bank-soal";

export type BankSoalOption = {
    id: string;
    label: string;
};

export type SelectorOption = {
    value: string;
    label: string;
};

const selectorButtonClass =
    "flex w-full items-center justify-between rounded-xl border border-slate-300 bg-[#F8F8FF] px-4 py-3 text-left text-[14px] text-slate-800";
const selectorMenuClass =
    "absolute left-0 top-full z-20 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg";
const selectorOptionClass =
    "w-full px-4 py-3 text-left text-sm hover:bg-slate-100";

function Checkbox({ checked }: { checked: boolean }) {
    return (
        <span
            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                checked
                    ? "border-blue-700 bg-blue-700 text-white"
                    : "border-slate-300 bg-white"
            }`}
        >
            {checked ? <Check size={12} /> : null}
        </span>
    );
}

type SelectorDropdownProps = {
    id: string;
    label: string;
    value: string;
    options: SelectorOption[];
    placeholder?: string;
    onChange: (value: string) => void;
};

export function SelectorDropdown({
    id,
    label,
    value,
    options,
    placeholder = "Pilih",
    onChange,
}: SelectorDropdownProps) {
    const [open, setOpen] = useState(false);
    const selectedLabel =
        options.find((option) => option.value === value)?.label ?? placeholder;

    return (
        <div className="relative">
            <label
                htmlFor={id}
                className="mb-3 block text-[15px] font-semibold text-slate-800"
            >
                {label}
            </label>

            <button
                id={id}
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className={selectorButtonClass}
            >
                <span className="truncate">{selectedLabel}</span>

                <ChevronDown
                    size={17}
                    className={`shrink-0 transition-transform ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </button>

            {open && (
                <div role="listbox" className={selectorMenuClass}>
                    {options.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            role="option"
                            aria-selected={option.value === value}
                            onClick={() => {
                                onChange(option.value);
                                setOpen(false);
                            }}
                            className={selectorOptionClass}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

type KelasSelectorProps = {
    kelasOptions: BankSoalOption[];
    kelasIds: string[];
    semuaKelas: boolean;
    onChange: (kelasIds: string[], semuaKelas: boolean) => void;
};

export function KelasSelector({
    kelasOptions,
    kelasIds,
    semuaKelas,
    onChange,
}: KelasSelectorProps) {
    const [open, setOpen] = useState(false);
    const kelasLabel = semuaKelas
        ? "Semua Kelas"
        : kelasIds.length === 1
          ? (kelasOptions.find((item) => item.id === kelasIds[0])?.label ??
              "1 kelas dipilih")
          : kelasIds.length > 1
            ? `${kelasIds.length} kelas dipilih`
            : "Pilih Kelas";

    const pilihKelas = (id: string) => {
        if (semuaKelas) {
            onChange([id], false);
            return;
        }

        const sudahDipilih = kelasIds.includes(id);

        onChange(
            sudahDipilih
                ? kelasIds.filter((item) => item !== id)
                : [...kelasIds, id],
            false
        );
    };

    return (
        <div className="relative">
            <label
                htmlFor="kelas-bank-soal"
                className="mb-3 block text-[15px] font-semibold text-slate-800"
            >
                Kelas
            </label>

            <button
                id="kelas-bank-soal"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className={selectorButtonClass}
            >
                <span className="truncate">{kelasLabel}</span>

                <ChevronDown
                    size={17}
                    className={`shrink-0 transition-transform ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </button>

            {open && (
                <div
                    role="listbox"
                    aria-multiselectable="true"
                    className={selectorMenuClass}
                >
                    <button
                        type="button"
                        role="option"
                        aria-selected={semuaKelas}
                        onClick={() => {
                            onChange([], true);
                            setOpen(false);
                        }}
                        className={`${selectorOptionClass} flex items-center justify-between border-b border-slate-100`}
                    >
                        <span className="flex items-center gap-3 font-medium">
                            <Checkbox checked={semuaKelas} />
                            Semua Kelas
                        </span>
                    </button>

                    <div className="max-h-64 overflow-y-auto">
                        {kelasOptions.map((item) => {
                            const checked = semuaKelas || kelasIds.includes(item.id);

                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    role="option"
                                    aria-selected={checked}
                                    onClick={() => pilihKelas(item.id)}
                                    className={`${selectorOptionClass} flex items-center gap-3`}
                                >
                                    <Checkbox checked={checked} />
                                    {item.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="border-t border-slate-100 p-2">
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="w-full rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
                        >
                            Selesai
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

type ConfigureSoalProps = {
    judul: string;
    deskripsi: string;
    mapelId: string;
    kelasIds: string[];
    semuaKelas: boolean;
    tahunAjaranId: string;
    semester: Semester;
    durasiMenit: number;
    kelasOptions: BankSoalOption[];
    tahunAjaranOptions: BankSoalOption[];
    onJudulChange: (value: string) => void;
    onDeskripsiChange: (value: string) => void;
    onMapelChange: (value: string) => void;
    onKelasChange: (kelasIds: string[], semuaKelas: boolean) => void;
    onTahunAjaranChange: (value: string) => void;
    onSemesterChange: (value: Semester) => void;
    onDurasiMenitChange: (value: number) => void;
};

const inputClass =
    "w-full rounded-xl border border-slate-300 bg-[#F8F8FF] px-4 py-3 text-[14px] text-slate-800 outline-none placeholder:text-slate-500 focus:border-blue-500";

const semesterOptions: SelectorOption[] = (
    ["GANJIL", "GENAP"] as Semester[]
).map((item) => ({
    value: item,
    label: SEMESTER_LABEL[item],
}));

export default function ConfigureSoal({
    judul,
    deskripsi,
    mapelId,
    kelasIds,
    semuaKelas,
    tahunAjaranId,
    semester,
    durasiMenit,
    kelasOptions,
    tahunAjaranOptions,
    onJudulChange,
    onDeskripsiChange,
    onMapelChange,
    onKelasChange,
    onTahunAjaranChange,
    onSemesterChange,
    onDurasiMenitChange,
}: ConfigureSoalProps) {
    const profile = useGuruSession();
    const mapelOptions = useMemo(
        () => profile?.mapel ?? [],
        [profile?.mapel]
    );
    const mapelSelectorOptions = useMemo(
        () =>
            mapelOptions.map((item) => ({
                value: item.id,
                label: item.nama,
            })),
        [mapelOptions]
    );
    const tahunAjaranSelectorOptions = useMemo(
        () =>
            tahunAjaranOptions.map((item) => ({
                value: item.id,
                label: item.label,
            })),
        [tahunAjaranOptions]
    );

    useEffect(() => {
        if (!mapelId && mapelOptions.length > 0) {
            onMapelChange(mapelOptions[0].id);
        }
    }, [mapelId, mapelOptions, onMapelChange]);

    useEffect(() => {
        if (!tahunAjaranId && tahunAjaranOptions.length > 0) {
            onTahunAjaranChange(tahunAjaranOptions[0].id);
        }
    }, [tahunAjaranId, tahunAjaranOptions, onTahunAjaranChange]);

    return (
        <div className="w-full rounded-2xl border border-slate-300 bg-white p-7 shadow-sm">
            <div className="mb-7 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50">
                    <Info size={22} className="text-blue-600" />
                </div>

                <h2 className="text-[17px] font-semibold text-slate-900">
                    Sesuaikan Soal
                </h2>
            </div>

            <div className="grid grid-cols-1 gap-x-6 gap-y-6 md:grid-cols-2">
                <div className="md:col-span-2">
                    <label
                        htmlFor="judul-bank-soal"
                        className="mb-3 block text-[15px] font-semibold text-slate-800"
                    >
                        Judul Bank Soal
                    </label>

                    <input
                        id="judul-bank-soal"
                        required
                        value={judul}
                        onChange={(event) => onJudulChange(event.target.value)}
                        placeholder="Contoh: Ujian Tengah Semester Algoritma"
                        className={inputClass}
                    />
                </div>

                <div className="md:col-span-2">
                    <label
                        htmlFor="deskripsi-bank-soal"
                        className="mb-3 block text-[15px] font-semibold text-slate-800"
                    >
                        Deskripsi{" "}
                        <span className="font-normal text-slate-500">
                            (opsional)
                        </span>
                    </label>

                    <textarea
                        id="deskripsi-bank-soal"
                        rows={3}
                        value={deskripsi}
                        onChange={(event) =>
                            onDeskripsiChange(event.target.value)
                        }
                        placeholder="Tulis deskripsi singkat bank soal..."
                        className={`${inputClass} resize-none`}
                    />
                </div>

                <SelectorDropdown
                    id="mapel-bank-soal"
                    label="Mata Pelajaran"
                    value={mapelId}
                    options={mapelSelectorOptions}
                    placeholder="Pilih Mata Pelajaran"
                    onChange={onMapelChange}
                />

                <KelasSelector
                    kelasOptions={kelasOptions}
                    kelasIds={kelasIds}
                    semuaKelas={semuaKelas}
                    onChange={onKelasChange}
                />

                <SelectorDropdown
                    id="tahun-ajaran-bank-soal"
                    label="Tahun Ajaran"
                    value={tahunAjaranId}
                    options={tahunAjaranSelectorOptions}
                    placeholder="Pilih Tahun Ajaran"
                    onChange={onTahunAjaranChange}
                />

                <SelectorDropdown
                    id="semester-bank-soal"
                    label="Semester"
                    value={semester}
                    options={semesterOptions}
                    onChange={(value) => onSemesterChange(value as Semester)}
                />

                <div>
                    <label
                        htmlFor="durasi-bank-soal"
                        className="mb-3 block text-[15px] font-semibold text-slate-800"
                    >
                        Durasi Ujian
                    </label>

                    <div className="flex items-center rounded-xl border border-slate-300 bg-[#F8F8FF] focus-within:border-blue-500">
                        <input
                            id="durasi-bank-soal"
                            type="number"
                            min={1}
                            max={600}
                            required
                            value={durasiMenit}
                            onChange={(event) =>
                                onDurasiMenitChange(Number(event.target.value))
                            }
                            className="w-full bg-transparent px-4 py-3 text-[14px] text-slate-800 outline-none"
                        />

                        <span className="px-4 text-[13px] text-slate-500">
                            Menit
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
