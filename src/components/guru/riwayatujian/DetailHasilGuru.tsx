"use client";

import { useMemo, useState } from "react";
import {
    AlertTriangle,
    ArrowLeft,
    BadgeCheck,
    Calculator,
    Eye,
    FileDown,
    FileSpreadsheet,
    Search,
    Sparkles,
    Timer,
    TrendingDown,
    TrendingUp,
    Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import KoreksiEsaiPanel from "@/src/components/guru/riwayatujian/KoreksiEsaiPanel";
import { formatJam, formatTanggal } from "@/src/lib/monitoring";
import { formatAngka } from "@/src/lib/riwayat-ujian";
import type { DetailRiwayatUjian } from "@/src/lib/ujian-types";

type DetailHasilGuruProps = {
    initialData: DetailRiwayatUjian;
};

type TabAktif = "ringkasan" | "peserta" | "esai";

const labelKoreksi: Record<
    DetailRiwayatUjian["peserta"][number]["statusKoreksi"],
    string
> = {
    BELUM: "Belum koreksi",
    DIKOREKSI_AI: "Dikoreksi AI",
    DIVERIFIKASI_GURU: "Diverifikasi guru",
    OTOMATIS: "Otomatis",
};

function labelAlasan(alasan: DetailRiwayatUjian["peserta"][number]["alasanSelesai"]) {
    if (alasan === "SUBMIT_SISWA") return "Submit siswa";
    if (alasan === "WAKTU_HABIS") return "Waktu habis";
    if (alasan === "DITUTUP_GURU") return "Ditutup guru";
    if (alasan === "LANGGAR_ATURAN") return "Langgar aturan";
    return "-";
}

function formatWaktu(value: string | null) {
    if (!value) return "-";
    return `${formatTanggal(value)} ${formatJam(value)}`;
}

function InfoItem({ title, value }: { title: string; value: React.ReactNode }) {
    return (
        <div>
            <p className="text-[11px] font-medium tracking-wide text-slate-500">
                {title}
            </p>
            <p className="mt-2 text-xs font-semibold leading-5 text-slate-800">
                {value}
            </p>
        </div>
    );
}

export default function DetailHasilGuru({ initialData }: DetailHasilGuruProps) {
    const router = useRouter();
    const [tab, setTab] = useState<TabAktif>("ringkasan");
    const [query, setQuery] = useState("");
    const { ujian, statistik, distribusi, peserta, jawabanEsai } = initialData;

    const pesertaTampil = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return peserta;
        return peserta.filter(
            (item) =>
                item.nama.toLowerCase().includes(q) ||
                (item.nis ?? "").toLowerCase().includes(q)
        );
    }, [peserta, query]);

    const maksimumDistribusi = Math.max(1, ...distribusi.map((item) => item.jumlah));
    const jadwal = ujian.mulaiAt ?? ujian.selesaiAt;

    const itemsStatistik = [
        {
            icon: Users,
            value: formatAngka(statistik.jumlahPeserta),
            label: "Total Peserta",
            iconColor: "text-blue-600",
        },
        {
            icon: Calculator,
            value: formatAngka(statistik.rataRata),
            label: "Rata-rata Nilai",
            iconColor: "text-blue-600",
        },
        {
            icon: TrendingUp,
            value: formatAngka(statistik.tertinggi),
            label: "Nilai Tertinggi",
            iconColor: "text-green-600",
        },
        {
            icon: TrendingDown,
            value: formatAngka(statistik.terendah),
            label: "Nilai Terendah",
            iconColor: "text-red-600",
        },
        {
            icon: BadgeCheck,
            value: `${formatAngka(statistik.persentaseLulus)}%`,
            label: `Lulus (${statistik.lulus} peserta)`,
            iconColor: "text-blue-600",
        },
        {
            icon: Timer,
            value: `${formatAngka(statistik.rataRataDurasiMenit)} m`,
            label: "Rata-rata Durasi",
            iconColor: "text-blue-600",
        },
    ];

    return (
        <div className="min-h-screen w-full min-w-0 rounded-xl bg-[#F7F8FC] px-3 py-4 sm:px-6 sm:py-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <Link
                        className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                        href="/guru/history"
                    >
                        <ArrowLeft size={14} />
                        Kembali ke riwayat
                    </Link>

                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-sm font-medium text-slate-800 sm:text-base">
                            Detail Riwayat Ujian
                        </h1>
                        <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-600">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                            Selesai
                        </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-500">
                        {ujian.judul} · {ujian.mapel}
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <a
                        className="flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        download
                        href={`/api/guru/history/${ujian.id}/export?format=pdf`}
                    >
                        <FileDown size={15} />
                        Export PDF
                    </a>
                    <a
                        className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        download
                        href={`/api/guru/history/${ujian.id}/export?format=excel`}
                    >
                        <FileSpreadsheet size={15} />
                        Export Excel
                    </a>
                    <button
                        className="flex items-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
                        onClick={() => setTab("esai")}
                        type="button"
                    >
                        <Sparkles size={15} />
                        Koreksi Esai ({jawabanEsai.length})
                    </button>
                </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 rounded-2xl border border-slate-100 bg-white px-5 py-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
                <InfoItem title="NAMA UJIAN" value={ujian.judul} />
                <InfoItem title="MATA PELAJARAN" value={ujian.mapel} />
                <InfoItem title="KELAS" value={ujian.kelas.join(", ")} />
                <InfoItem
                    title="PELAKSANAAN"
                    value={`${jadwal ? formatTanggal(jadwal) : "-"} (${ujian.durasiMenit} menit)`}
                />
                <InfoItem
                    title="TAHUN AJARAN"
                    value={`${ujian.tahun} · ${ujian.semester}`}
                />
                <InfoItem title="PEMBUAT" value={ujian.pembuat} />
                <InfoItem title="JUMLAH SOAL" value={`${ujian.jumlahSoal} soal`} />
                <InfoItem
                    title="JADWAL"
                    value={formatWaktu(ujian.mulaiAt)}
                />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {itemsStatistik.map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <div
                            key={stat.label}
                            className="min-h-[100px] rounded-xl border border-slate-300 bg-white px-4 py-4"
                        >
                            <Icon size={17} className={stat.iconColor} />
                            <div className="mt-2 text-sm text-slate-800">
                                {stat.value}
                            </div>
                            <div className="text-xs text-slate-500">{stat.label}</div>
                        </div>
                    );
                })}
            </div>

            {statistik.menungguKoreksi > 0 && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                    <AlertTriangle size={16} />
                    {statistik.menungguKoreksi} jawaban esai belum dikoreksi. Nilai
                    peserta terkait belum final.
                </div>
            )}

            <div className="mt-6 border-b border-slate-300">
                <div className="flex gap-5 sm:gap-7">
                    <button
                        aria-selected={tab === "ringkasan"}
                        className={`relative pb-3 text-xs ${
                            tab === "ringkasan"
                                ? "font-semibold text-blue-600"
                                : "font-medium text-slate-600"
                        }`}
                        onClick={() => setTab("ringkasan")}
                        role="tab"
                        type="button"
                    >
                        Ringkasan
                        {tab === "ringkasan" && (
                            <span className="absolute bottom-[-1px] left-0 h-[2px] w-full bg-blue-600" />
                        )}
                    </button>
                    <button
                        aria-selected={tab === "peserta"}
                        className={`relative pb-3 text-xs ${
                            tab === "peserta"
                                ? "font-semibold text-blue-600"
                                : "font-medium text-slate-600"
                        }`}
                        onClick={() => setTab("peserta")}
                        role="tab"
                        type="button"
                    >
                        Peserta ({peserta.length})
                        {tab === "peserta" && (
                            <span className="absolute bottom-[-1px] left-0 h-[2px] w-full bg-blue-600" />
                        )}
                    </button>
                    <button
                        aria-selected={tab === "esai"}
                        className={`relative pb-3 text-xs ${
                            tab === "esai"
                                ? "font-semibold text-blue-600"
                                : "font-medium text-slate-600"
                        }`}
                        onClick={() => setTab("esai")}
                        role="tab"
                        type="button"
                    >
                        Esai ({jawabanEsai.length})
                        {tab === "esai" && (
                            <span className="absolute bottom-[-1px] left-0 h-[2px] w-full bg-blue-600" />
                        )}
                    </button>
                </div>
            </div>

            {tab === "ringkasan" ? (
                <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[2fr_1fr]">
                    <div className="min-h-[350px] rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                        <h2 className="text-xs font-medium text-slate-800">
                            Distribusi Nilai
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                            Sebaran nilai peserta dalam rentang 10 poin.
                        </p>

                        <div className="mt-8 flex h-[250px] items-end justify-center">
                            <div className="flex h-full w-full items-end gap-1.5 px-1 sm:gap-3 sm:px-5">
                                {distribusi.map((item) => (
                                    <div
                                        className="flex h-full min-w-0 flex-1 flex-col items-end justify-end gap-1"
                                        key={item.label}
                                    >
                                        <span className="text-[9px] text-slate-500 sm:text-[10px]">
                                            {item.jumlah}
                                        </span>
                                        <div
                                            className="min-h-[4px] w-full rounded-t-md bg-blue-100"
                                            style={{
                                                height: `${(item.jumlah / maksimumDistribusi) * 100}%`,
                                            }}
                                        />
                                        <span className="w-full truncate text-center text-[8px] text-slate-500 sm:text-[10px]">
                                            {item.label}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="min-h-[350px] rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                        <h2 className="text-xs font-medium text-slate-800">
                            Kelulusan
                        </h2>

                        <div className="flex h-[270px] items-center justify-center">
                            <div
                                className="relative flex h-40 w-40 items-center justify-center rounded-full"
                                style={{
                                    background: `conic-gradient(#2563eb 0 ${statistik.persentaseLulus}%, #dbeafe ${statistik.persentaseLulus}% 100%)`,
                                }}
                            >
                                <div className="flex h-28 w-28 items-center justify-center rounded-full bg-white text-center">
                                    <div>
                                        <p className="text-2xl font-bold text-slate-800">
                                            {formatAngka(statistik.persentaseLulus)}%
                                        </p>
                                        <p className="text-xs text-slate-500">Lulus</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-center gap-5 text-xs">
                            <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                                <span className="text-slate-500">Lulus</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-blue-100" />
                                <span className="text-slate-500">Tidak Lulus</span>
                            </div>
                        </div>
                    </div>
                </div>
            ) : tab === "peserta" ? (
                <div className="mt-5 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
                    <div className="relative mb-4 max-w-sm">
                        <Search
                            size={16}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                            aria-label="Cari peserta"
                            className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Cari nama atau NIS..."
                            type="search"
                            value={query}
                        />
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                            <thead className="bg-slate-50 text-slate-600">
                                <tr>
                                    <th className="px-3 py-3 font-medium">No</th>
                                    <th className="px-3 py-3 font-medium">NIS</th>
                                    <th className="px-3 py-3 font-medium">Nama</th>
                                    <th className="px-3 py-3 font-medium">Skor</th>
                                    <th className="px-3 py-3 font-medium">Nilai</th>
                                    <th className="px-3 py-3 font-medium">Status</th>
                                    <th className="px-3 py-3 font-medium">Koreksi</th>
                                    <th className="px-3 py-3 font-medium">Alasan</th>
                                    <th className="px-3 py-3 font-medium">Selesai</th>
                                    <th className="px-3 py-3 text-center font-medium">
                                        Detail
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {pesertaTampil.map((item, index) => (
                                    <tr
                                        className="border-t border-slate-100"
                                        key={item.pesertaUjianId}
                                    >
                                        <td className="px-3 py-3 text-slate-500">
                                            {index + 1}
                                        </td>
                                        <td className="px-3 py-3 text-slate-600">
                                            {item.nis ?? "-"}
                                        </td>
                                        <td className="px-3 py-3 font-medium text-slate-800">
                                            {item.nama}
                                        </td>
                                        <td className="px-3 py-3 text-slate-600">
                                            {formatAngka(item.skorMentah)} / {formatAngka(item.skorMaksimum)}
                                        </td>
                                        <td
                                            className={`px-3 py-3 font-semibold ${item.lulus ? "text-green-700" : "text-red-700"}`}
                                        >
                                            {formatAngka(item.nilai)}
                                        </td>
                                        <td className="px-3 py-3">
                                            <span
                                                className={`rounded-full px-2 py-1 text-[10px] font-medium ${item.lulus ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                                            >
                                                {item.lulus ? "Lulus" : "Tidak lulus"}
                                            </span>
                                        </td>
                                        <td className="px-3 py-3 text-slate-600">
                                            {labelKoreksi[item.statusKoreksi]}
                                        </td>
                                        <td className="px-3 py-3 text-slate-600">
                                            {labelAlasan(item.alasanSelesai)}
                                        </td>
                                        <td className="px-3 py-3 text-slate-600">
                                            {formatWaktu(item.selesaiAt)}
                                        </td>
                                        <td className="px-3 py-3 text-center">
                                            <Link
                                                aria-label={`Lihat jawaban ${item.nama}`}
                                                className="inline-flex rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                                                href={`/guru/history/detailhasil/${ujian.id}/peserta/${item.pesertaUjianId}`}
                                            >
                                                <Eye size={16} />
                                            </Link>
                                        </td>
                                    </tr>
                                ))}

                                {pesertaTampil.length === 0 && (
                                    <tr>
                                        <td
                                            className="px-3 py-8 text-center text-slate-500"
                                            colSpan={10}
                                        >
                                            Tidak ada peserta yang cocok.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <KoreksiEsaiPanel
                    jawaban={jawabanEsai}
                    onUpdated={() => router.refresh()}
                    ujianId={ujian.id}
                />
            )}
        </div>
    );
}
