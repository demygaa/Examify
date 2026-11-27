"use client";

import { useRef, useState } from "react";
import NextImage from "next/image";
import {
    Check,
    CirclePlus,
    FileText,
    ImagePlus,
    ListChecks,
    Plus,
    Trash2,
    X,
} from "lucide-react";
import type { QuestionDraft, QuestionType } from "@/src/lib/bank-soal";
import {
    parseRubrik,
    rubrikKeTeks,
    validasiRubrikTeks,
} from "@/src/lib/grading/rubrik";

type RubrikFormItem = {
    id: string;
    kriteria: string;
    skorMaks: string;
};

type BenarSalahRow = {
    id: number;
    keterangan: string;
    jawaban: "benar" | "salah" | null;
};

type AddQuestionProps = {
    onSave: (draft: QuestionDraft) => void;
    editingDraft?: QuestionDraft | null;
    onCloseEdit?: () => void;
};

const questionTypes = [
    {
        id: "pilihan-ganda" as QuestionType,
        title: "Pilihan Ganda",
        description: "Satu jawaban benar",
        icon: ListChecks,
    },
    {
        id: "pilihan-ganda-kompleks" as QuestionType,
        title: "Pilihan Ganda Kompleks",
        description: "Memiliki lebih dari satu jawaban benar",
        icon: ListChecks,
    },
    {
        id: "benar-salah" as QuestionType,
        title: "Benar / Salah",
        description: "Pilih jawaban benar atau salah",
        icon: Check,
    },
    {
        id: "esai" as QuestionType,
        title: "Esai",
        description: "Jawaban berupa teks",
        icon: FileText,
    },
];

const inputClass =
    "w-full rounded-xl border border-slate-300 bg-[#F8F8FF] px-4 py-3 text-[14px] text-slate-800 outline-none placeholder:text-slate-500 focus:border-blue-500";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const buatBarisBenarSalah = (id: number): BenarSalahRow => ({
    id,
    keterangan: "",
    jawaban: null,
});

const buatId = () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `soal-${Date.now()}`;

const buatRubrikForm = (teks: string | null | undefined): RubrikFormItem[] =>
    parseRubrik(teks).map((item) => ({
        id: item.id,
        kriteria: item.kriteria,
        skorMaks: String(item.skorMaks),
    }));

const kriteriaBaru = (): RubrikFormItem => ({
    id: `kriteria-${buatId()}`,
    kriteria: "",
    skorMaks: "",
});

export default function AddQuestion({
    onSave,
    editingDraft,
    onCloseEdit,
}: AddQuestionProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const barisIdRef = useRef(2);

    const [open, setOpen] = useState(Boolean(editingDraft));
    const [step, setStep] = useState<"pilih-tipe" | "form">(
        editingDraft ? "form" : "pilih-tipe"
    );
    const [selectedType, setSelectedType] = useState<QuestionType>(
        editingDraft?.tipe ?? "pilihan-ganda"
    );

    const [soal, setSoal] = useState(editingDraft?.soal ?? "");
    const [gambar, setGambar] = useState<string | null>(
        editingDraft?.gambar ?? null
    );
    const [gambarError, setGambarError] = useState("");
    const [uploadingGambar, setUploadingGambar] = useState(false);
    const [bobot, setBobot] = useState(String(editingDraft?.bobot ?? 1));
    const [bobotError, setBobotError] = useState("");
    const [jawaban, setJawaban] = useState<string[]>(() => {
        if (!editingDraft) return ["", "", "", ""];
        const daftar =
            editingDraft.tipe === "pilihan-ganda" ||
            editingDraft.tipe === "pilihan-ganda-kompleks"
                ? editingDraft.jawaban
                : [];
        return Array.from({ length: 4 }, (_, index) => daftar[index] ?? "");
    });
    const [jawabanBenarTunggal, setJawabanBenarTunggal] = useState<
        number | null
    >(
        typeof editingDraft?.jawabanBenar === "number"
            ? editingDraft.jawabanBenar
            : null
    );
    const [jawabanBenarGanda, setJawabanBenarGanda] = useState<number[]>(
        Array.isArray(editingDraft?.jawabanBenar) &&
            editingDraft?.tipe === "pilihan-ganda-kompleks"
            ? editingDraft.jawabanBenar
            : []
    );
    const [benarSalahRows, setBenarSalahRows] = useState<BenarSalahRow[]>(() => {
        if (editingDraft?.tipe === "benar-salah") {
            return editingDraft.jawaban.map((teks, index) => ({
                id: index,
                keterangan: teks,
                jawaban:
                    Array.isArray(editingDraft.jawabanBenar) &&
                    editingDraft.jawabanBenar[index] === 1
                        ? "salah"
                        : "benar",
            }));
        }

        return [buatBarisBenarSalah(0), buatBarisBenarSalah(1)];
    });
    const [contohJawaban, setContohJawaban] = useState(
        editingDraft?.contohJawaban ?? ""
    );
    const [rubrikItems, setRubrikItems] = useState<RubrikFormItem[]>(() =>
        buatRubrikForm(editingDraft?.rubrik)
    );
    const [jawabanError, setJawabanError] = useState("");

    const resetForm = () => {
        setSoal("");
        setGambar(null);
        setGambarError("");
        setUploadingGambar(false);
        setBobot("1");
        setBobotError("");
        setJawaban(["", "", "", ""]);
        setJawabanBenarTunggal(null);
        setJawabanBenarGanda([]);
        barisIdRef.current = 2;
        setBenarSalahRows([
            buatBarisBenarSalah(0),
            buatBarisBenarSalah(1),
        ]);
        setContohJawaban("");
        setRubrikItems(buatRubrikForm(null));
        setJawabanError("");
    };

    const closeModal = () => {
        setOpen(false);
        setStep("pilih-tipe");
        onCloseEdit?.();
        resetForm();
    };

    const handleGambarChange = async (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0];
        event.target.value = "";

        if (!file) return;

        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
            setGambarError("Format gambar harus PNG, JPG, atau WebP");
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            setGambarError("Ukuran gambar maksimal 5MB");
            return;
        }

        setGambarError("");
        setUploadingGambar(true);

        try {
            const formData = new FormData();
            formData.append("file", file);

            const response = await fetch("/api/guru/banksoal/upload", {
                method: "POST",
                body: formData,
            });
            const result = (await response.json()) as {
                success: boolean;
                message?: string;
                data?: { url: string };
            };

            if (!response.ok || !result.success || !result.data) {
                setGambarError(result.message ?? "Gagal mengunggah gambar");
                return;
            }

            setGambar(result.data.url);
        } catch {
            setGambarError("Gagal mengunggah gambar");
        } finally {
            setUploadingGambar(false);
        }
    };

    const updateJawaban = (index: number, value: string) => {
        setJawaban((saatIni) => {
            const hasil = [...saatIni];
            hasil[index] = value;
            return hasil;
        });
    };

    const toggleJawabanBenarGanda = (index: number) => {
        setJawabanBenarGanda((saatIni) =>
            saatIni.includes(index)
                ? saatIni.filter((item) => item !== index)
                : [...saatIni, index].sort((a, b) => a - b)
        );
    };

    const updateKeterangan = (id: number, value: string) => {
        setBenarSalahRows((saatIni) =>
            saatIni.map((row) =>
                row.id === id ? { ...row, keterangan: value } : row
            )
        );
    };

    const updateJawabanBenarSalah = (
        id: number,
        value: "benar" | "salah"
    ) => {
        setBenarSalahRows((saatIni) =>
            saatIni.map((row) => (row.id === id ? { ...row, jawaban: value } : row))
        );
    };

    const tambahBenarSalahRow = () => {
        const id = barisIdRef.current;
        barisIdRef.current += 1;
        setBenarSalahRows((saatIni) => [
            ...saatIni,
            buatBarisBenarSalah(id),
        ]);
    };

    const hapusBenarSalahRow = (id: number) => {
        setBenarSalahRows((saatIni) =>
            saatIni.length === 1
                ? saatIni
                : saatIni.filter((row) => row.id !== id)
        );
    };

    const ubahRubrik = (
        id: string,
        field: "kriteria" | "skorMaks",
        nilai: string
    ) => {
        setRubrikItems((saatIni) =>
            saatIni.map((item) =>
                item.id === id ? { ...item, [field]: nilai } : item
            )
        );
    };

    const tambahRubrik = () => {
        setRubrikItems((saatIni) => [...saatIni, kriteriaBaru()]);
    };

    const hapusRubrik = (id: string) => {
        setRubrikItems((saatIni) =>
            saatIni.length === 1 ? saatIni : saatIni.filter((item) => item.id !== id)
        );
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const bobotAngka = Number(bobot);
        if (
            !bobot.trim() ||
            !Number.isFinite(bobotAngka) ||
            bobotAngka <= 0 ||
            bobotAngka > 9999.99 ||
            Math.round(bobotAngka * 100) / 100 !== bobotAngka
        ) {
            setBobotError(
                "Bobot soal harus antara 0,01 sampai 9999,99 dengan maksimal 2 angka desimal"
            );
            return;
        }
        setBobotError("");

        let daftarJawaban = jawaban;
        let jawabanBenar: number | number[] | null = null;
        let rubrikTeks: string | null = null;

        if (selectedType === "pilihan-ganda") {
            if (jawaban.some((item) => !item.trim())) {
                setJawabanError("Semua pilihan jawaban wajib diisi");
                return;
            }

            if (jawabanBenarTunggal === null) {
                setJawabanError("Pilih satu jawaban benar");
                return;
            }

            jawabanBenar = jawabanBenarTunggal;
        } else if (selectedType === "pilihan-ganda-kompleks") {
            if (jawaban.some((item) => !item.trim())) {
                setJawabanError("Semua pilihan jawaban wajib diisi");
                return;
            }

            if (jawabanBenarGanda.length === 0) {
                setJawabanError("Pilih minimal satu jawaban benar");
                return;
            }

            jawabanBenar = jawabanBenarGanda;
        } else if (selectedType === "benar-salah") {
            if (
                benarSalahRows.some(
                    (row) => !row.keterangan.trim() || row.jawaban === null
                )
            ) {
                setJawabanError(
                    "Lengkapi keterangan dan tandai Benar/Salah pada setiap baris"
                );
                return;
            }

            daftarJawaban = benarSalahRows.map((row) =>
                row.keterangan.trim()
            );
            jawabanBenar = benarSalahRows.map((row) =>
                row.jawaban === "benar" ? 0 : 1
            );
        } else {
            if (!contohJawaban.trim()) {
                setJawabanError("Kunci esai wajib diisi");
                return;
            }

            rubrikTeks = rubrikKeTeks(
                rubrikItems.map((item) => ({
                    id: item.id,
                    kriteria: item.kriteria.trim(),
                    skorMaks: Number(item.skorMaks),
                }))
            );

            const kesalahanRubrik = validasiRubrikTeks(rubrikTeks);
            if (kesalahanRubrik) {
                setJawabanError(kesalahanRubrik);
                return;
            }

            daftarJawaban = [];
        }

        setJawabanError("");

        const draft: QuestionDraft = {
            id: editingDraft?.id ?? buatId(),
            tipe: selectedType,
            soal: soal.trim(),
            gambar,
            bobot: bobotAngka,
            jawaban: daftarJawaban,
            jawabanBenar,
            contohJawaban: contohJawaban.trim(),
            rubrik: rubrikTeks,
        };

        onSave(draft);
        closeModal();
    };

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="flex min-h-[100px] w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white text-sm text-slate-600 hover:bg-slate-50"
            >
                <CirclePlus size={20} />
                <span>Tambah Soal Baru</span>
            </button>

            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="flex max-h-[90vh] w-full max-w-[600px] flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900">
                                    {editingDraft ? "Edit Soal" : step === "pilih-tipe" ? "Tambah Soal" : "Isi Soal"}
                                </h2>

                                <p className="mt-1 text-sm text-slate-500">
                                    {step === "pilih-tipe" && !editingDraft
                                        ? "Pilih tipe soal yang ingin dibuat"
                                        : "Lengkapi pertanyaan dan jawaban"}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeModal}
                                className="rounded-lg p-2 hover:bg-slate-100"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="overflow-y-auto px-6 py-5">
                            {step === "pilih-tipe" && !editingDraft ? (
                                <div className="flex flex-col gap-3">
                                    {questionTypes.map((type) => {
                                        const Icon = type.icon;
                                        const selected =
                                            selectedType === type.id;

                                        return (
                                            <button
                                                key={type.id}
                                                type="button"
                                                onClick={() =>
                                                    setSelectedType(type.id)
                                                }
                                                className={`flex items-center gap-3 rounded-xl border p-4 text-left ${
                                                    selected
                                                        ? "border-blue-500 bg-blue-50"
                                                        : "border-slate-200"
                                                }`}
                                            >
                                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100">
                                                    <Icon size={20} />
                                                </div>

                                                <div className="flex-1">
                                                    <p className="text-sm font-semibold">
                                                        {type.title}
                                                    </p>

                                                    <p className="text-xs text-slate-500">
                                                        {type.description}
                                                    </p>
                                                </div>

                                                <div
                                                    className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                                        selected
                                                            ? "border-blue-600"
                                                            : "border-slate-300"
                                                    }`}
                                                >
                                                    {selected && (
                                                        <div className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                                                    )}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : (
                                <form
                                    id="form-soal"
                                    onSubmit={handleSubmit}
                                    className="flex flex-col gap-5"
                                >
                                    <div>
                                        <label
                                            htmlFor="soal"
                                            className="mb-3 block text-[15px] font-semibold text-slate-800"
                                        >
                                            Pertanyaan
                                        </label>

                                        <textarea
                                            id="soal"
                                            required
                                            rows={4}
                                            value={soal}
                                            onChange={(event) =>
                                                setSoal(event.target.value)
                                            }
                                            placeholder="Tulis pertanyaan di sini..."
                                            className={`${inputClass} min-h-[110px] resize-none`}
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="bobot-soal"
                                            className="mb-3 block text-[15px] font-semibold text-slate-800"
                                        >
                                            Bobot Soal{" "}
                                            <span className="font-normal text-slate-500">
                                                (0,01 - 9999,99)
                                            </span>
                                        </label>

                                        <input
                                            id="bobot-soal"
                                            type="number"
                                            min={0.01}
                                            max={9999.99}
                                            step={0.01}
                                            required
                                            value={bobot}
                                            onChange={(event) =>
                                                setBobot(event.target.value)
                                            }
                                            className={inputClass}
                                        />

                                        {bobotError && (
                                            <p className="mt-2 text-xs text-red-600">
                                                {bobotError}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="mb-3 block text-[15px] font-semibold text-slate-800">
                                            Gambar Soal{" "}
                                            <span className="font-normal text-slate-500">
                                                (opsional)
                                            </span>
                                        </label>

                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp"
                                            className="hidden"
                                            onChange={handleGambarChange}
                                        />

                                        {gambar ? (
                                            <div className="relative w-fit overflow-hidden rounded-xl border border-slate-200">
                                                <NextImage
                                                    src={gambar}
                                                    alt="Pratinjau gambar soal"
                                                    width={320}
                                                    height={180}
                                                    unoptimized
                                                    className="h-auto max-h-48 w-full object-contain"
                                                />

                                                <button
                                                    type="button"
                                                    onClick={() => setGambar(null)}
                                                    className="absolute right-2 top-2 rounded-lg bg-white/90 p-1.5 text-slate-600 hover:bg-white"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={uploadingGambar}
                                                onClick={() =>
                                                    fileInputRef.current?.click()
                                                }
                                                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-4 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                                            >
                                                <ImagePlus size={18} />
                                                {uploadingGambar
                                                    ? "Mengunggah..."
                                                    : "Tambah Gambar"}
                                            </button>
                                        )}

                                        {gambarError && (
                                            <p className="mt-2 text-xs text-red-600">
                                                {gambarError}
                                            </p>
                                        )}
                                    </div>

                                    {(selectedType === "pilihan-ganda" ||
                                        selectedType ===
                                            "pilihan-ganda-kompleks") && (
                                        <div className="flex flex-col gap-3">
                                            <p className="text-[15px] font-semibold text-slate-800">
                                                Pilihan Jawaban
                                            </p>

                                            {jawaban.map((item, index) => {
                                                const label =
                                                    String.fromCharCode(
                                                        65 + index
                                                    );

                                                return (
                                                    <div
                                                        key={index}
                                                        className="flex items-center gap-3"
                                                    >
                                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-semibold">
                                                            {label}
                                                        </span>

                                                        <input
                                                            required
                                                            value={item}
                                                            onChange={(event) =>
                                                                updateJawaban(
                                                                    index,
                                                                    event.target
                                                                        .value
                                                                )
                                                            }
                                                            placeholder={`Jawaban ${label}`}
                                                            aria-label={`Jawaban ${label}`}
                                                            className={inputClass}
                                                        />

                                                        {selectedType ===
                                                        "pilihan-ganda" ? (
                                                            <input
                                                                type="radio"
                                                                name="jawaban-benar"
                                                                checked={
                                                                    jawabanBenarTunggal ===
                                                                    index
                                                                }
                                                                onChange={() =>
                                                                    setJawabanBenarTunggal(
                                                                        index
                                                                    )
                                                                }
                                                                aria-label={`Tandai jawaban ${label} sebagai jawaban benar`}
                                                                className="h-4 w-4 shrink-0 accent-blue-600"
                                                            />
                                                        ) : (
                                                            <input
                                                                type="checkbox"
                                                                checked={jawabanBenarGanda.includes(
                                                                    index
                                                                )}
                                                                onChange={() =>
                                                                    toggleJawabanBenarGanda(
                                                                        index
                                                                    )
                                                                }
                                                                aria-label={`Tandai jawaban ${label} sebagai jawaban benar`}
                                                                className="h-4 w-4 shrink-0 accent-blue-600"
                                                            />
                                                        )}
                                                    </div>
                                                );
                                            })}

                                            <p className="text-xs text-slate-500">
                                                {selectedType ===
                                                "pilihan-ganda"
                                                    ? "Pilih radio di sebelah kanan untuk menandai satu jawaban benar."
                                                    : "Centang satu atau lebih jawaban benar."}
                                            </p>
                                        </div>
                                    )}

                                    {selectedType === "benar-salah" && (
                                        <div className="flex flex-col gap-3">
                                            <p className="text-[15px] font-semibold text-slate-800">
                                                Pernyataan Benar / Salah
                                            </p>

                                            <div className="overflow-hidden rounded-xl border border-slate-300">
                                                <table className="w-full border-collapse text-left text-sm">
                                                    <thead className="bg-slate-50 text-xs text-slate-600">
                                                        <tr>
                                                            <th className="w-10 border-b border-slate-200 px-3 py-2 font-semibold">
                                                                No
                                                            </th>
                                                            <th className="border-b border-slate-200 px-3 py-2 font-semibold">
                                                                Keterangan
                                                            </th>
                                                            <th className="w-20 border-b border-slate-200 px-3 py-2 text-center font-semibold">
                                                                Benar
                                                            </th>
                                                            <th className="w-20 border-b border-slate-200 px-3 py-2 text-center font-semibold">
                                                                Salah
                                                            </th>
                                                            <th className="w-10 border-b border-slate-200 px-3 py-2" />
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {benarSalahRows.map(
                                                            (row, index) => (
                                                                <tr key={row.id}>
                                                                    <td className="border-b border-slate-200 px-3 py-2 text-slate-500">
                                                                        {index + 1}
                                                                    </td>
                                                                    <td className="border-b border-slate-200 px-3 py-2">
                                                                        <input
                                                                            required
                                                                            value={
                                                                                row.keterangan
                                                                            }
                                                                            onChange={(
                                                                                event
                                                                            ) =>
                                                                                updateKeterangan(
                                                                                    row.id,
                                                                                    event
                                                                                        .target
                                                                                        .value
                                                                                )
                                                                            }
                                                                            placeholder="Tulis pernyataan..."
                                                                            aria-label={`Keterangan pernyataan ${index + 1}`}
                                                                            className="w-full rounded-lg border border-slate-300 bg-[#F8F8FF] px-3 py-2 text-[13px] text-slate-800 outline-none placeholder:text-slate-500 focus:border-blue-500"
                                                                        />
                                                                    </td>
                                                                    <td className="border-b border-slate-200 px-3 py-2 text-center">
                                                                        <input
                                                                            type="radio"
                                                                            name={`benar-salah-${row.id}`}
                                                                            checked={
                                                                                row.jawaban ===
                                                                                "benar"
                                                                            }
                                                                            onChange={() =>
                                                                                updateJawabanBenarSalah(
                                                                                    row.id,
                                                                                    "benar"
                                                                                )
                                                                            }
                                                                            aria-label={`Pernyataan ${index + 1} benar`}
                                                                            className="h-4 w-4 accent-blue-600"
                                                                        />
                                                                    </td>
                                                                    <td className="border-b border-slate-200 px-3 py-2 text-center">
                                                                        <input
                                                                            type="radio"
                                                                            name={`benar-salah-${row.id}`}
                                                                            checked={
                                                                                row.jawaban ===
                                                                                "salah"
                                                                            }
                                                                            onChange={() =>
                                                                                updateJawabanBenarSalah(
                                                                                    row.id,
                                                                                    "salah"
                                                                                )
                                                                            }
                                                                            aria-label={`Pernyataan ${index + 1} salah`}
                                                                            className="h-4 w-4 accent-blue-600"
                                                                        />
                                                                    </td>
                                                                    <td className="border-b border-slate-200 px-3 py-2 text-center">
                                                                        <button
                                                                            type="button"
                                                                            disabled={
                                                                                benarSalahRows.length ===
                                                                                1
                                                                            }
                                                                            onClick={() =>
                                                                                hapusBenarSalahRow(
                                                                                    row.id
                                                                                )
                                                                            }
                                                                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-40"
                                                                        >
                                                                            <Trash2 size={15} />
                                                                        </button>
                                                                    </td>
                                                                </tr>
                                                            )
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={tambahBenarSalahRow}
                                                className="flex items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
                                            >
                                                <Plus size={16} />
                                                Tambah Baris
                                            </button>
                                        </div>
                                    )}

                                    {selectedType === "esai" && (
                                        <>
                                            <div>
                                                <label
                                                    htmlFor="contoh-jawaban"
                                                    className="mb-3 block text-[15px] font-semibold text-slate-800"
                                                >
                                                    Kunci Esai
                                                </label>

                                                <textarea
                                                    id="contoh-jawaban"
                                                    required
                                                    rows={3}
                                                    value={contohJawaban}
                                                    onChange={(event) =>
                                                        setContohJawaban(
                                                            event.target.value
                                                        )
                                                    }
                                                    placeholder="Tulis jawaban acuan atau poin penting..."
                                                    className={`${inputClass} min-h-[90px] resize-none`}
                                                />
                                            </div>

                                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                                <p className="text-[15px] font-semibold text-slate-800">
                                                    Rubrik Penilaian AI
                                                </p>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    Opsional. Jika tidak diisi, AI
                                                    memakai satu kriteria default
                                                    dengan skor maksimal 100.
                                                </p>

                                                <div className="mt-3 space-y-2">
                                                    {rubrikItems.map((item, index) => (
                                                        <div
                                                            className="grid grid-cols-[1fr_100px_auto] gap-2"
                                                            key={item.id}
                                                        >
                                                            <input
                                                                aria-label={`Kriteria ${index + 1}`}
                                                                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs outline-none focus:border-blue-500"
                                                                onChange={(event) =>
                                                                    ubahRubrik(
                                                                        item.id,
                                                                        "kriteria",
                                                                        event.target.value
                                                                    )
                                                                }
                                                                placeholder={`Kriteria ${index + 1}`}
                                                                value={item.kriteria}
                                                            />
                                                            <input
                                                                aria-label={`Skor maksimal kriteria ${index + 1}`}
                                                                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs outline-none focus:border-blue-500"
                                                                max={10000}
                                                                min={0.01}
                                                                onChange={(event) =>
                                                                    ubahRubrik(
                                                                        item.id,
                                                                        "skorMaks",
                                                                        event.target.value
                                                                    )
                                                                }
                                                                placeholder="Skor"
                                                                step={0.01}
                                                                type="number"
                                                                value={item.skorMaks}
                                                            />
                                                            <button
                                                                aria-label={`Hapus kriteria ${index + 1}`}
                                                                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                                                                disabled={rubrikItems.length === 1}
                                                                onClick={() =>
                                                                    hapusRubrik(item.id)
                                                                }
                                                                type="button"
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>

                                                <button
                                                    className="mt-3 flex items-center gap-1 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-xs text-slate-600 hover:bg-slate-50"
                                                    onClick={tambahRubrik}
                                                    type="button"
                                                >
                                                    <Plus size={14} />
                                                    Tambah Kriteria
                                                </button>
                                            </div>
                                        </>
                                    )}

                                    {jawabanError && (
                                        <p className="text-xs text-red-600">
                                            {jawabanError}
                                        </p>
                                    )}
                                </form>
                            )}
                        </div>

                        <div className="flex justify-end gap-2 border-t border-slate-200 px-6 py-4">
                            <button
                                type="button"
                                onClick={closeModal}
                                className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                            >
                                Batal
                            </button>

                            {step === "pilih-tipe" && !editingDraft ? (
                                <button
                                    type="button"
                                    onClick={() => setStep("form")}
                                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
                                >
                                    Lanjutkan
                                </button>
                            ) : (
                                <>
                                    {!editingDraft && (
                                        <button
                                            type="button"
                                            onClick={() => setStep("pilih-tipe")}
                                            className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                                        >
                                            Kembali
                                        </button>
                                    )}

                                    <button
                                        type="submit"
                                        form="form-soal"
                                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
                                    >
                                        Simpan Soal
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
