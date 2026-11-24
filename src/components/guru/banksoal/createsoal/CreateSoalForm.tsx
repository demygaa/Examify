"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import AddQuestion from "@/src/components/guru/banksoal/createsoal/AddQuestion";
import ConfigureSoal, {
    SelectorDropdown,
    type BankSoalOption,
} from "@/src/components/guru/banksoal/createsoal/ConfigureSoal";
import QuestionCard from "@/src/components/guru/banksoal/createsoal/QuestionCard";
import {
    draftKePayload,
    previewKeDraft,
    type BankSoalPreview,
    type QuestionDraft,
    type Semester,
    type StatusSimpan,
} from "@/src/lib/bank-soal";

type CreateSoalFormProps = {
    initialBankSoal?: BankSoalPreview | null;
    kelasOptions: BankSoalOption[];
    tahunAjaranOptions: BankSoalOption[];
};

type SaveResponse = {
    success: boolean;
    message?: string;
    data?: BankSoalPreview;
};

const statusOptions = [
    { value: "DRAFT", label: "Draft" },
    { value: "SIAP", label: "Siap" },
];

export default function CreateSoalForm({
    initialBankSoal,
    kelasOptions,
    tahunAjaranOptions,
}: CreateSoalFormProps) {
    const router = useRouter();
    const editMode = Boolean(initialBankSoal);

    const [judul, setJudul] = useState(initialBankSoal?.judul ?? "");
    const [deskripsi, setDeskripsi] = useState(
        initialBankSoal?.deskripsi ?? ""
    );
    const [mapelId, setMapelId] = useState(initialBankSoal?.mapelId ?? "");
    const [kelasIds, setKelasIds] = useState<string[]>(() =>
        initialBankSoal?.kelasIds?.length
            ? initialBankSoal.kelasIds
            : initialBankSoal?.kelasId
              ? [initialBankSoal.kelasId]
              : []
    );
    const [semuaKelas, setSemuaKelas] = useState(
        initialBankSoal?.semuaKelas ?? false
    );
    const [tahunAjaranId, setTahunAjaranId] = useState(
        initialBankSoal?.tahunAjaranId ?? ""
    );
    const [semester, setSemester] = useState<Semester>(
        initialBankSoal?.semester ?? "GANJIL"
    );
    const [durasiMenit, setDurasiMenit] = useState(
        initialBankSoal?.durasiMenit ?? 60
    );
    const [status, setStatus] = useState<StatusSimpan>(
        initialBankSoal?.status === "SIAP" ? "SIAP" : "DRAFT"
    );
    const [drafts, setDrafts] = useState<QuestionDraft[]>(() =>
        (initialBankSoal?.soal ?? []).map(previewKeDraft)
    );
    const [editingDraft, setEditingDraft] = useState<QuestionDraft | null>(
        null
    );
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const handleKelasChange = (ids: string[], semua: boolean) => {
        setKelasIds(ids);
        setSemuaKelas(semua);
        setError("");
    };

    const handleSimpanSoal = (draft: QuestionDraft) => {
        setDrafts((saatIni) => {
            const index = saatIni.findIndex((item) => item.id === draft.id);

            if (index < 0) return [...saatIni, draft];

            const hasil = [...saatIni];
            hasil[index] = draft;
            return hasil;
        });
        setEditingDraft(null);
        setError("");
    };

    const handleHapusSoal = (id: string) => {
        if (!window.confirm("Hapus soal ini dari daftar?")) return;

        setDrafts((saatIni) => saatIni.filter((item) => item.id !== id));

        if (editingDraft?.id === id) setEditingDraft(null);
    };

    const handleSimpanBankSoal = async () => {
        if (!judul.trim()) {
            setError("Judul bank soal wajib diisi");
            return;
        }

        if (!mapelId) {
            setError("Mata pelajaran wajib dipilih");
            return;
        }

        if (!semuaKelas && kelasIds.length === 0) {
            setError("Kelas wajib dipilih");
            return;
        }

        if (!tahunAjaranId) {
            setError("Tahun ajaran wajib dipilih");
            return;
        }

        if (
            !Number.isInteger(durasiMenit) ||
            durasiMenit < 1 ||
            durasiMenit > 600
        ) {
            setError("Durasi ujian harus antara 1 sampai 600 menit");
            return;
        }

        if (status === "SIAP" && drafts.length === 0) {
            setError("Status Siap minimal membutuhkan 1 soal");
            return;
        }

        setSaving(true);
        setError("");

        try {
            const payload = {
                judul: judul.trim(),
                deskripsi: deskripsi.trim() || null,
                mapelId,
                kelasId: kelasIds[0] ?? null,
                kelasIds,
                semuaKelas,
                tahunAjaranId,
                semester,
                durasiMenit,
                status,
                soal: draftKePayload(drafts),
            };

            const response = await fetch(
                editMode
                    ? `/api/guru/banksoal/${initialBankSoal?.id}`
                    : "/api/guru/banksoal",
                {
                    method: editMode ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                }
            );
            const result = (await response.json()) as SaveResponse;

            if (!response.ok || !result.success || !result.data) {
                setError(result.message ?? "Gagal menyimpan bank soal");
                return;
            }

            router.push(`/guru/banksoal/${result.data.id}`);
            router.refresh();
        } catch {
            setError("Terjadi kesalahan jaringan");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="w-full min-w-0">
            <Link
                href="/guru/banksoal"
                className="flex items-center gap-2"
            >
                <ArrowLeft />
                <p>Kembali</p>
            </Link>

            <div className="mt-5 flex flex-col items-center gap-5">
                <div className="w-full lg:w-[70%]">
                    <ConfigureSoal
                        judul={judul}
                        deskripsi={deskripsi}
                        mapelId={mapelId}
                        kelasIds={kelasIds}
                        semuaKelas={semuaKelas}
                        tahunAjaranId={tahunAjaranId}
                        semester={semester}
                        durasiMenit={durasiMenit}
                        kelasOptions={kelasOptions}
                        tahunAjaranOptions={tahunAjaranOptions}
                        onJudulChange={setJudul}
                        onDeskripsiChange={setDeskripsi}
                        onMapelChange={setMapelId}
                        onKelasChange={handleKelasChange}
                        onTahunAjaranChange={setTahunAjaranId}
                        onSemesterChange={setSemester}
                        onDurasiMenitChange={setDurasiMenit}
                    />
                </div>

                <div className="flex w-full flex-col gap-4 lg:w-[70%]">
                    <div className="flex items-center justify-between">
                        <p className="font-semibold">
                            Daftar Soal ({drafts.length})
                        </p>
                    </div>

                    {drafts.map((draft, index) => (
                        <QuestionCard
                            key={draft.id}
                            nomor={index + 1}
                            soal={draft}
                            onEdit={() => setEditingDraft(draft)}
                            onHapus={() => handleHapusSoal(draft.id)}
                        />
                    ))}

                    <AddQuestion
                        key={editingDraft?.id ?? "baru"}
                        editingDraft={editingDraft}
                        onCloseEdit={() => setEditingDraft(null)}
                        onSave={handleSimpanSoal}
                    />
                </div>

                <div className="w-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:w-[70%]">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div className="w-full sm:max-w-[260px]">
                            <SelectorDropdown
                                id="opsi-simpan"
                                label="Opsi Simpan"
                                value={status}
                                options={statusOptions}
                                onChange={(value) =>
                                    setStatus(value as StatusSimpan)
                                }
                            />
                        </div>

                        <button
                            type="button"
                            disabled={saving}
                            onClick={handleSimpanBankSoal}
                            className="flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
                        >
                            <Save size={16} />
                            {saving
                                ? "Menyimpan..."
                                : editMode
                                  ? "Perbarui Bank Soal"
                                  : "Simpan Bank Soal"}
                        </button>
                    </div>

                    <p className="mt-3 text-xs text-slate-500">
                        Draft dapat disimpan tanpa soal. Status Siap mensyaratkan
                        minimal satu soal yang valid.
                    </p>

                    {error && (
                        <p className="mt-3 text-sm text-red-600">{error}</p>
                    )}
                </div>
            </div>
        </div>
    );
}
