"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import {
    UserRound,
    Clock,
    ListOrdered,
    Circle,
    MoreVertical,
    CalendarDays,
    X,
    BookOpen,
    Copy,
} from "lucide-react";
import {
    STATUS_UJIAN_LABEL,
    type StatusUjianTampil,
} from "@/src/lib/ujian-types";

type ExamStartCardProps = {
    id: string;
    status: StatusUjianTampil;
    judul: string;
    kelas: string;
    mapel: string;
    soal: string;
    time: string;
    mulaiAt?: string;
    selesaiAt?: string;
    token?: string | null;
    pesertaAktif: number;
    onUpdated?: () => void;
};

function keDateTimeLocal(value?: string) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    const lokal = new Date(date.getTime() - date.getTimezoneOffset() * 60000);

    return lokal.toISOString().slice(0, 16);
}

function formatJadwal(value?: string) {
    if (!value) return "Belum dijadwalkan";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Belum dijadwalkan";

    return date.toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

type ResponsApi<T> = {
    success?: boolean;
    message?: string;
    data?: T;
};

async function kirimApi<T>(
    url: string,
    options: RequestInit
): Promise<T> {
    const response = await fetch(url, {
        ...options,
        headers: { "Content-Type": "application/json" },
    });
    const result = (await response.json()) as ResponsApi<T>;

    if (!response.ok || result.success === false) {
        throw new Error(result.message ?? "Permintaan gagal");
    }

    if (!result.data) {
        throw new Error("Respons API tidak valid");
    }

    return result.data;
}

export default function ExamStartCard({
    id,
    status,
    judul,
    kelas,
    mapel,
    soal,
    time,
    mulaiAt,
    selesaiAt,
    token,
    pesertaAktif,
    onUpdated,
}: ExamStartCardProps) {
    const router = useRouter();
    const dialogId = useId();
    const [open, setOpen] = useState(false);
    const [tokenDitampilkan, setTokenDitampilkan] = useState<string | null>(null);
    const [mulai, setMulai] = useState(() => keDateTimeLocal(mulaiAt));
    const [selesai, setSelesai] = useState(() => keDateTimeLocal(selesaiAt));
    const [tersimpan, setTersimpan] = useState({
        mulaiAt: mulaiAt ?? "",
        selesaiAt: selesaiAt ?? "",
    });
    const [error, setError] = useState("");
    const [memproses, setMemproses] = useState<
        "jadwal" | "mulai" | "hentikan" | null
    >(null);

    const isActive = status === "BERLANGSUNG";
    const sudahDijadwalkan = Boolean(tersimpan.mulaiAt && tersimpan.selesaiAt);

    const bukaDialog = () => {
        setMulai(keDateTimeLocal(tersimpan.mulaiAt));
        setSelesai(keDateTimeLocal(tersimpan.selesaiAt));
        setError("");
        setOpen(true);
    };

    const simpanJadwal = async () => {
        if (!mulai || !selesai) {
            setError("Waktu mulai dan selesai wajib diisi");
            return;
        }

        const waktuMulai = new Date(mulai);
        const waktuSelesai = new Date(selesai);

        if (waktuSelesai <= waktuMulai) {
            setError("Waktu selesai harus setelah waktu mulai");
            return;
        }

        setMemproses("jadwal");
        setError("");

        try {
            const data = await kirimApi<{
                mulaiAt: string;
                selesaiAt: string;
            }>(`/api/guru/ujian/${id}/jadwal`, {
                method: "PATCH",
                body: JSON.stringify({
                    mulaiAt: waktuMulai.toISOString(),
                    selesaiAt: waktuSelesai.toISOString(),
                }),
            });

            setTersimpan(data);
            setOpen(false);
            router.refresh();
            onUpdated?.();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Gagal menyimpan jadwal ujian"
            );
        } finally {
            setMemproses(null);
        }
    };

    const mulaiUjian = async () => {
        if (!window.confirm("Mulai ujian ini sekarang?")) return;

        setMemproses("mulai");
        setError("");

        try {
            const data = await kirimApi<{ token: string }>(
                `/api/guru/ujian/${id}/mulai`,
                { method: "POST" }
            );

            setTokenDitampilkan(data.token);
            router.refresh();
            onUpdated?.();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Gagal memulai ujian");
        } finally {
            setMemproses(null);
        }
    };

    const hentikanUjian = async () => {
        if (
            !window.confirm(
                "Hentikan ujian ini? Siswa tidak dapat mengaksesnya kembali."
            )
        ) {
            return;
        }

        setMemproses("hentikan");
        setError("");

        try {
            await kirimApi<Record<string, never>>(
                `/api/guru/ujian/${id}/hentikan`,
                { method: "POST" }
            );
            router.refresh();
            onUpdated?.();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Gagal menghentikan ujian"
            );
        } finally {
            setMemproses(null);
        }
    };

    const salinToken = async () => {
        if (!tokenDitampilkan) return;

        try {
            await navigator.clipboard.writeText(tokenDitampilkan);
        } catch {
            setError("Gagal menyalin token, silakan salin manual");
        }
    };

    return (
        <div className="flex flex-col gap-3 bg-white p-[27px] rounded-xl shadow-sm border border-slate-200">
            <div className="flex items-start justify-between">
                <span
                    className={`px-2 py-1 rounded-full text-[9px] font-semibold ${
                        isActive
                            ? "bg-blue-100 text-blue-700"
                            : "bg-green-100 text-green-700"
                    }`}
                >
                    {STATUS_UJIAN_LABEL[status]}
                </span>

                <MoreVertical size={18} className="text-slate-400" />
            </div>

            <p className="text-[17px] font-semibold text-slate-900">{judul}</p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-slate-600 text-[13px]">
                <div className="flex items-center gap-1">
                    <BookOpen size={15} />
                    <span>{mapel}</span>
                </div>

                <div className="flex items-center gap-1">
                    <UserRound size={15} />
                    <span>Kelas {kelas}</span>
                </div>

                <div className="flex items-center gap-1">
                    <ListOrdered size={15} />
                    <span>{soal} Soal</span>
                </div>

                <div className="flex items-center gap-1">
                    {isActive ? (
                        <Clock size={15} />
                    ) : (
                        <CalendarDays size={15} />
                    )}

                    <span>
                        {isActive
                            ? `${time} Menit`
                            : `${formatJadwal(tersimpan.mulaiAt)} - ${formatJadwal(tersimpan.selesaiAt)}`}
                    </span>
                </div>
            </div>

            {isActive && (
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-slate-600">
                    <span className="rounded-md bg-slate-100 px-2 py-1 font-semibold tracking-wider text-slate-800">
                        Token {token ?? "-"}
                    </span>
                    <span>{pesertaAktif} peserta aktif</span>
                </div>
            )}

            {error && <p className="text-sm text-red-600">{error}</p>}

            <hr className="border-slate-200" />

            <div className="flex items-center justify-between gap-2">
                {isActive ? (
                    <>
                        <div className="flex items-center gap-2 text-[11px] text-slate-700">
                            <Circle size={22} className="text-blue-600" />
                            <span>{pesertaAktif} Aktif</span>
                        </div>

                        <button
                            type="button"
                            onClick={hentikanUjian}
                            disabled={memproses !== null}
                            className="border border-red-500 text-red-500 px-4 py-2 rounded-lg text-sm disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {memproses === "hentikan"
                                ? "Menghentikan..."
                                : "Hentikan Ujian"}
                        </button>
                    </>
                ) : (
                    <>
                        <div />

                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={bukaDialog}
                                disabled={memproses !== null}
                                className="border border-slate-300 text-slate-600 px-4 py-2 rounded-lg text-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Edit Jadwal
                            </button>

                            <button
                                type="button"
                                onClick={mulaiUjian}
                                disabled={!sudahDijadwalkan || memproses !== null}
                                title={
                                    sudahDijadwalkan
                                        ? undefined
                                        : "Simpan jadwal terlebih dahulu"
                                }
                                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {memproses === "mulai"
                                    ? "Memulai..."
                                    : "Mulai Sekarang"}
                            </button>
                        </div>
                    </>
                )}
            </div>

            {open && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                    onClick={() => setOpen(false)}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={`${dialogId}-judul`}
                        onClick={(event) => event.stopPropagation()}
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2
                                    id={`${dialogId}-judul`}
                                    className="text-lg font-semibold text-slate-900"
                                >
                                    Edit Jadwal Ujian
                                </h2>
                                <p className="mt-1 text-sm text-slate-500 line-clamp-2">
                                    {judul}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                aria-label="Tutup"
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="mt-6 flex flex-col gap-4">
                            <div>
                                <label
                                    htmlFor={`${dialogId}-mulai`}
                                    className="mb-2 block text-sm font-semibold text-slate-800"
                                >
                                    Mulai Ujian
                                </label>
                                <input
                                    id={`${dialogId}-mulai`}
                                    type="datetime-local"
                                    value={mulai}
                                    onChange={(event) => {
                                        setMulai(event.target.value);
                                        setError("");
                                    }}
                                    className="w-full rounded-xl border border-slate-300 bg-[#F8F8FF] px-4 py-3 text-sm text-slate-800 outline-none focus:border-blue-500"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor={`${dialogId}-selesai`}
                                    className="mb-2 block text-sm font-semibold text-slate-800"
                                >
                                    Selesai Ujian
                                </label>
                                <input
                                    id={`${dialogId}-selesai`}
                                    type="datetime-local"
                                    min={mulai}
                                    value={selesai}
                                    onChange={(event) => {
                                        setSelesai(event.target.value);
                                        setError("");
                                    }}
                                    className="w-full rounded-xl border border-slate-300 bg-[#F8F8FF] px-4 py-3 text-sm text-slate-800 outline-none focus:border-blue-500"
                                />
                            </div>

                            {error && (
                                <p className="text-sm text-red-600">{error}</p>
                            )}
                        </div>

                        <div className="mt-6 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                            >
                                Batal
                            </button>

                            <button
                                type="button"
                                onClick={simpanJadwal}
                                disabled={memproses !== null}
                                className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {memproses === "jadwal"
                                    ? "Menyimpan..."
                                    : "Simpan Jadwal"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {tokenDitampilkan && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <h2 className="text-lg font-semibold text-slate-900">
                            Ujian Dimulai
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Bagikan token ini kepada siswa.
                        </p>
                        <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-slate-100 px-4 py-3">
                            <span className="text-xl font-bold tracking-[0.25em] text-slate-900">
                                {tokenDitampilkan}
                            </span>
                            <button
                                type="button"
                                onClick={salinToken}
                                aria-label="Salin token"
                                className="rounded-lg p-2 text-slate-500 hover:bg-white"
                            >
                                <Copy size={18} />
                            </button>
                        </div>
                        {error && (
                            <p className="mt-3 text-sm text-red-600">{error}</p>
                        )}
                        <button
                            type="button"
                            onClick={() => setTokenDitampilkan(null)}
                            className="mt-6 w-full rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                        >
                            Selesai
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
