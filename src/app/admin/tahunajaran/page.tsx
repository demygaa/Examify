"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarRange, CheckCircle, Search, Users } from "lucide-react";
import HeaderAdmmin from "@/src/components/admin/HeaderAdmin";
import TahunAjaranTable, {
    TahunAjaranData,
} from "@/src/components/admin/tahunajaran/TahunAjaranTable";
import TahunAjaranForm from "@/src/components/admin/tahunajaran/TahunAjaranForm";
import PromoteModal from "@/src/components/admin/tahunajaran/PromoteModal";

export default function TahunAjaranPage() {
    const [data, setData] = useState<TahunAjaranData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<TahunAjaranData | null>(null);
    const [promoting, setPromoting] = useState<TahunAjaranData | null>(null);

    const load = useCallback(async () => {
        try {
            const response = await fetch("/api/admin/tahunajaran", {
                cache: "no-store",
            });
            const result = await response.json();

            if (!response.ok || !result.success) {
                setError(result.message ?? "Gagal mengambil data tahun ajaran");
                return;
            }

            setError("");
            setData(result.data);
        } catch {
            setError("Terjadi kesalahan jaringan");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                const response = await fetch("/api/admin/tahunajaran", {
                    cache: "no-store",
                });
                const result = await response.json();

                if (cancelled) return;

                if (!response.ok || !result.success) {
                    setError(
                        result.message ?? "Gagal mengambil data tahun ajaran"
                    );
                    return;
                }

                setError("");
                setData(result.data);
            } catch {
                if (!cancelled) setError("Terjadi kesalahan jaringan");
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, []);

    const filtered = data.filter((item) =>
        item.nama.toLowerCase().includes(search.toLowerCase())
    );

    async function handleActivate(item: TahunAjaranData) {
        if (
            !window.confirm(`Jadikan ${item.nama} sebagai tahun ajaran aktif?`)
        ) {
            return;
        }

        try {
            const response = await fetch(`/api/admin/tahunajaran/${item.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ isActive: true }),
            });
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message ?? "Gagal mengaktifkan");
            }

            await load();
        } catch (error) {
            window.alert((error as Error).message);
        }
    }

    async function handleDelete(item: TahunAjaranData) {
        if (!window.confirm(`Hapus tahun ajaran ${item.nama}?`)) return;

        try {
            const response = await fetch(`/api/admin/tahunajaran/${item.id}`, {
                method: "DELETE",
            });
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message ?? "Gagal menghapus");
            }

            await load();
        } catch (error) {
            window.alert((error as Error).message);
        }
    }

    const totalSiswa = data.reduce((sum, item) => sum + item.jumlahSiswa, 0);
    const totalGuru = data.reduce((sum, item) => sum + item.jumlahGuru, 0);
    const aktif = data.find((item) => item.isActive);

    return (
        <div className="w-full min-w-0">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <HeaderAdmmin
                    title="Kelola Tahun Ajaran"
                    sec="Atur tahun ajaran dan promosi data akun siswa serta guru"
                />

                <button
                    type="button"
                    onClick={() => {
                        setEditing(null);
                        setFormOpen(true);
                    }}
                    className="w-fit shrink-0 whitespace-nowrap bg-blue-700 text-white font-semibold text-[15px] rounded-xl px-3 py-2 hover:bg-blue-800 transition"
                >
                    Tambah Tahun Ajaran
                </button>
            </div>

            <div className="mt-[20px] grid grid-cols-1 gap-[12px] sm:grid-cols-3">
                <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-slate-500">
                        <CalendarRange size={18} />
                        <p className="text-xs font-semibold">TAHUN AKTIF</p>
                    </div>
                    <p className="mt-2 text-xl font-semibold">
                        {aktif?.nama ?? "-"}
                    </p>
                </div>
                <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-slate-500">
                        <Users size={18} />
                        <p className="text-xs font-semibold">TOTAL SISWA</p>
                    </div>
                    <p className="mt-2 text-xl font-semibold">{totalSiswa}</p>
                </div>
                <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-slate-500">
                        <CheckCircle size={18} />
                        <p className="text-xs font-semibold">TOTAL GURU</p>
                    </div>
                    <p className="mt-2 text-xl font-semibold">{totalGuru}</p>
                </div>
            </div>

            <div className="mt-[20px] min-w-0 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
                <div className="flex items-center gap-2 border-b border-slate-200 p-3">
                    <Search size={17} className="text-slate-400" />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari tahun ajaran..."
                        className="w-full outline-none text-sm"
                    />
                </div>

                <div className="overflow-x-auto">
                    {loading ? (
                        <p className="px-3 py-8 text-center text-sm text-slate-500">
                            Memuat data...
                        </p>
                    ) : error ? (
                        <div className="px-3 py-8 text-center">
                            <p className="text-sm text-red-600">{error}</p>
                            <button
                                type="button"
                                onClick={() => {
                                    setLoading(true);
                                    load();
                                }}
                                className="mt-2 text-sm font-medium text-blue-700"
                            >
                                Coba lagi
                            </button>
                        </div>
                    ) : (
                        <TahunAjaranTable
                            data={filtered}
                            onEdit={(item) => {
                                setEditing(item);
                                setFormOpen(true);
                            }}
                            onDelete={handleDelete}
                            onActivate={handleActivate}
                            onPromote={(item) => setPromoting(item)}
                        />
                    )}
                </div>
            </div>

            {formOpen && (
                <TahunAjaranForm
                    key={editing?.id ?? "create"}
                    initial={editing}
                    onClose={() => {
                        setFormOpen(false);
                        setEditing(null);
                    }}
                    onSaved={load}
                />
            )}

            {promoting && (
                <PromoteModal
                    target={promoting}
                    years={data.map((item) => ({
                        id: item.id,
                        nama: item.nama,
                        isActive: item.isActive,
                    }))}
                    onClose={() => setPromoting(null)}
                    onPromoted={load}
                />
            )}
        </div>
    );
}
