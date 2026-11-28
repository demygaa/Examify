"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, List } from "lucide-react";
import HeaderPengerjaan from "@/src/components/siswa/ujian/pengerjaan/HeaderPengerjaan";
import QuestionNavigation from "@/src/components/siswa/ujian/pengerjaan/NavigasiSoal";
import NavigationBottom from "@/src/components/siswa/ujian/pengerjaan/NavigationPengerjaan";
import PengumumanPopup from "@/src/components/siswa/ujian/pengerjaan/PengumumanPopup";
import LaporanPopup from "@/src/components/siswa/ujian/pengerjaan/LaporanPopup";
import ProgresPengerjaan from "@/src/components/siswa/ujian/pengerjaan/ProgresTask";
import Quest from "@/src/components/siswa/ujian/pengerjaan/Quest";
import type {
    JawabanPeta,
    NilaiJawaban,
    SoalTampil,
    StatusNavigasi,
} from "@/src/lib/ujian-types";
import {
    HEARTBEAT_INTERVAL_MS,
    HEARTBEAT_MIN_INTERVAL_MS,
} from "@/src/lib/monitoring";
import {
    PENGUMUMAN_POLL_MS,
    type PengumumanSiswa,
} from "@/src/lib/pengumuman";

type StatusSimpan = "idle" | "menyimpan" | "tersimpan" | "gagal";

type Antrean = {
    nilai: NilaiJawaban | null;
    ragu: boolean;
};

type PengerjaanClientProps = {
    ujianId: string;
    judul: string;
    mapel: string;
    durasiMenit: number;
    mulaiAt: string;
    selesaiAt: string | null;
    soal: SoalTampil[];
    jawabanAwal: JawabanPeta;
    raguAwal: Record<string, boolean>;
};

function sudahTerisi(nilai: NilaiJawaban | undefined, soal: SoalTampil) {
    if (nilai === undefined) return false;
    if (typeof nilai === "string") return nilai.trim().length > 0;
    if (Array.isArray(nilai)) return nilai.length > 0;
    return Object.keys(nilai).length >= soal.pernyataan.length;
}

export default function PengerjaanClient({
    ujianId,
    judul,
    mapel,
    durasiMenit,
    mulaiAt,
    selesaiAt,
    soal,
    jawabanAwal,
    raguAwal,
}: PengerjaanClientProps) {
    const router = useRouter();
    const [index, setIndex] = useState(0);
    const [jawaban, setJawaban] = useState<JawabanPeta>(jawabanAwal);
    const [ditandai, setDitandai] = useState<string[]>(
        Object.keys(raguAwal).filter((id) => raguAwal[id])
    );
    const [showNav, setShowNav] = useState(false);
    const [laporanTerbuka, setLaporanTerbuka] = useState(false);
    const [waktuHabis, setWaktuHabis] = useState(false);
    const [statusSimpan, setStatusSimpan] = useState<StatusSimpan>(
        Object.keys(jawabanAwal).length > 0 ? "tersimpan" : "idle"
    );
    const [tersimpanAt, setTersimpanAt] = useState<string | null>(null);
    const [pesanGagal, setPesanGagal] = useState<string | null>(null);
    const [sedangMenyelesaikan, setSedangMenyelesaikan] = useState(false);
    const [antreanPengumuman, setAntreanPengumuman] = useState<
        PengumumanSiswa[]
    >([]);

    const tutupLaporan = useCallback(() => setLaporanTerbuka(false), []);

    const jawabanRef = useRef<JawabanPeta>(jawabanAwal);
    const ditandaiRef = useRef<string[]>(
        Object.keys(raguAwal).filter((id) => raguAwal[id])
    );
    const indexRef = useRef(0);
    const pendingRef = useRef<Record<string, Antrean>>({});
    const inFlightRef = useRef<Set<string>>(new Set());
    const gagalRef = useRef<Set<string>>(new Set());
    const waktuHabisRef = useRef(false);
    const menyelesaikanRef = useRef(false);
    const finalisasiRef = useRef(false);
    const selesaiRef = useRef(false);
    const pernahFullscreenRef = useRef(false);
    const pengumumanDilihatRef = useRef<Set<string>>(new Set());
    const pengumumanDimuatRef = useRef(false);
    const heartbeatTerakhirRef = useRef(0);
    const flushRef = useRef<(soalId: string) => Promise<void>>(async () => {});

    const deadline = useMemo(() => {
        const dariMulai = new Date(mulaiAt).getTime() + durasiMenit * 60 * 1000;
        const dariJadwal = selesaiAt
            ? new Date(selesaiAt).getTime()
            : Number.POSITIVE_INFINITY;
        return new Date(Math.min(dariMulai, dariJadwal)).toISOString();
    }, [mulaiAt, durasiMenit, selesaiAt]);

    const flushSoal = useCallback(
        async (soalId: string) => {
            if (inFlightRef.current.has(soalId)) return;

            const payload = pendingRef.current[soalId];
            if (!payload) return;

            delete pendingRef.current[soalId];
            inFlightRef.current.add(soalId);
            setStatusSimpan("menyimpan");
            let berhasil = false;

            try {
                const response = await fetch(
                    `/api/siswa/ujian/${ujianId}/jawaban`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            soalId,
                            jawaban: payload.nilai,
                            ragu: payload.ragu,
                        }),
                    }
                );
                const hasil = (await response.json().catch(() => ({}))) as {
                    success?: boolean;
                    message?: string;
                    data?: { tersimpanAt?: string };
                };

                if (!response.ok || !hasil.success) {
                    throw new Error(hasil.message ?? "Gagal menyimpan jawaban");
                }

                berhasil = true;
                gagalRef.current.delete(soalId);
                setPesanGagal(null);
                setStatusSimpan("tersimpan");
                setTersimpanAt(
                    hasil.data?.tersimpanAt ?? new Date().toISOString()
                );
            } catch (error) {
                gagalRef.current.add(soalId);
                setStatusSimpan("gagal");
                setPesanGagal(
                    error instanceof Error
                        ? error.message
                        : "Gagal menyimpan jawaban"
                );
                if (!finalisasiRef.current && !pendingRef.current[soalId]) {
                    pendingRef.current[soalId] = payload;
                }
            } finally {
                inFlightRef.current.delete(soalId);
                if (
                    berhasil &&
                    pendingRef.current[soalId] &&
                    !finalisasiRef.current
                ) {
                    void flushRef.current(soalId);
                }
            }
        },
        [ujianId]
    );

    useEffect(() => {
        flushRef.current = flushSoal;
    }, [flushSoal]);

    const kirimHeartbeat = useCallback(async () => {
        if (
            selesaiRef.current ||
            waktuHabisRef.current ||
            menyelesaikanRef.current
        ) {
            return;
        }

        const sekarang = Date.now();
        if (sekarang - heartbeatTerakhirRef.current < HEARTBEAT_MIN_INTERVAL_MS) {
            return;
        }
        heartbeatTerakhirRef.current = sekarang;

        try {
            await fetch(`/api/siswa/ujian/${ujianId}/heartbeat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: "{}",
                keepalive: true,
            });
        } catch {
            return;
        }
    }, [ujianId]);

    const catatPelanggaran = useCallback(
        async (jenis: "PINDAH_TAB" | "KELUAR_FULLSCREEN") => {
            if (
                selesaiRef.current ||
                waktuHabisRef.current ||
                menyelesaikanRef.current
            ) {
                return;
            }

            try {
                await fetch(`/api/siswa/ujian/${ujianId}/pelanggaran`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ jenis }),
                    keepalive: true,
                });
            } catch {
                return;
            }
        },
        [ujianId]
    );

    useEffect(() => {
        const interval = window.setInterval(() => {
            if (document.visibilityState === "visible") void kirimHeartbeat();
        }, HEARTBEAT_INTERVAL_MS);

        const tanganiVisibilitas = () => {
            if (document.hidden) {
                void catatPelanggaran("PINDAH_TAB");
                void kirimHeartbeat();
                return;
            }
            void kirimHeartbeat();
        };

        const tanganiFullscreen = () => {
            if (document.fullscreenElement) {
                pernahFullscreenRef.current = true;
                return;
            }
            if (pernahFullscreenRef.current) {
                void catatPelanggaran("KELUAR_FULLSCREEN");
            }
        };

        document.addEventListener("visibilitychange", tanganiVisibilitas);
        document.addEventListener("fullscreenchange", tanganiFullscreen);
        void kirimHeartbeat();

        return () => {
            window.clearInterval(interval);
            document.removeEventListener("visibilitychange", tanganiVisibilitas);
            document.removeEventListener("fullscreenchange", tanganiFullscreen);
        };
    }, [catatPelanggaran, kirimHeartbeat]);

    const muatPengumuman = useCallback(async () => {
        if (
            selesaiRef.current ||
            waktuHabisRef.current ||
            menyelesaikanRef.current
        ) {
            return;
        }

        try {
            const response = await fetch(
                `/api/siswa/ujian/${ujianId}/pengumuman`,
                { cache: "no-store" }
            );
            const hasil = (await response.json().catch(() => ({}))) as {
                success?: boolean;
                data?: PengumumanSiswa[];
            };

            if (!response.ok || !hasil.success) return;

            const daftar = Array.isArray(hasil.data) ? hasil.data : [];

            if (!pengumumanDimuatRef.current) {
                daftar.forEach((item) => pengumumanDilihatRef.current.add(item.id));
                pengumumanDimuatRef.current = true;
                return;
            }

            const baru = daftar.filter(
                (item) => !pengumumanDilihatRef.current.has(item.id)
            );
            if (baru.length === 0) return;

            baru.forEach((item) => pengumumanDilihatRef.current.add(item.id));
            setAntreanPengumuman((sebelumnya) => [...sebelumnya, ...baru]);
        } catch {
            return;
        }
    }, [ujianId]);

    useEffect(() => {
        const penunda = window.setTimeout(() => void muatPengumuman(), 0);
        const interval = window.setInterval(() => {
            void muatPengumuman();
        }, PENGUMUMAN_POLL_MS);

        return () => {
            window.clearTimeout(penunda);
            window.clearInterval(interval);
        };
    }, [muatPengumuman]);

    const tutupPengumuman = useCallback(() => {
        setAntreanPengumuman((sebelumnya) => sebelumnya.slice(1));
    }, []);

    const antrekan = useCallback(
        (soalId: string, nilai: NilaiJawaban | null, ragu: boolean) => {
            if (waktuHabisRef.current) return;
            pendingRef.current[soalId] = { nilai, ragu };
            setStatusSimpan("menyimpan");
            void flushSoal(soalId);
        },
        [flushSoal]
    );

    const tungguSimpanSelesai = useCallback(async () => {
        while (inFlightRef.current.size > 0) {
            await new Promise((resolve) => window.setTimeout(resolve, 100));
        }
    }, []);

    const selesaikanUjian = useCallback(
        async (alasan: "SUBMIT_SISWA" | "WAKTU_HABIS" = "SUBMIT_SISWA") => {
            if (menyelesaikanRef.current || selesaiRef.current) return;

            menyelesaikanRef.current = true;
            finalisasiRef.current = true;
            setSedangMenyelesaikan(true);
            setPesanGagal(null);

            try {
                await tungguSimpanSelesai();

                const response = await fetch(
                    `/api/siswa/ujian/${ujianId}/selesai`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            jawaban: jawabanRef.current,
                            ragu: Object.fromEntries(
                                ditandaiRef.current.map((id) => [id, true])
                            ),
                            alasan,
                        }),
                    }
                );
                const hasil = (await response.json().catch(() => ({}))) as {
                    success?: boolean;
                    message?: string;
                };

                if (!response.ok || !hasil.success) {
                    throw new Error(hasil.message ?? "Gagal menyelesaikan ujian");
                }

                pendingRef.current = {};
                gagalRef.current.clear();
                selesaiRef.current = true;
                router.replace("/siswa/ujian?selesai=1");
                router.refresh();
            } catch (error) {
                setStatusSimpan("gagal");
                setPesanGagal(
                    error instanceof Error
                        ? error.message
                        : "Gagal menyelesaikan ujian"
                );
            } finally {
                finalisasiRef.current = false;
                menyelesaikanRef.current = false;
                setSedangMenyelesaikan(false);
            }
        },
        [router, tungguSimpanSelesai, ujianId]
    );

    const handleWaktuHabis = useCallback(() => {
        if (waktuHabisRef.current) return;
        waktuHabisRef.current = true;
        setWaktuHabis(true);
        void selesaikanUjian("WAKTU_HABIS");
    }, [selesaikanUjian]);

    const statusNavigasi = useMemo<StatusNavigasi[]>(
        () =>
            soal.map((item) => {
                if (ditandai.includes(item.id)) return "review";
                if (sudahTerisi(jawaban[item.id], item)) return "answered";
                return "unanswered";
            }),
        [soal, jawaban, ditandai]
    );

    const terjawab = statusNavigasi.filter((item) => item === "answered").length;
    const soalSekarang = soal[index];

    if (!soalSekarang) {
        return null;
    }

    const tandaiSekarang = ditandai.includes(soalSekarang.id);

    const aturJawaban = (nilai: NilaiJawaban) => {
        if (waktuHabisRef.current) return;

        jawabanRef.current = { ...jawabanRef.current, [soalSekarang.id]: nilai };
        setJawaban(jawabanRef.current);

        if (soalSekarang.tipe !== "ESAI") {
            antrekan(
                soalSekarang.id,
                nilai,
                ditandaiRef.current.includes(soalSekarang.id)
            );
        }
    };

    const simpanEsaiSekarang = () => {
        if (soalSekarang.tipe !== "ESAI" || waktuHabisRef.current) return;
        antrekan(
            soalSekarang.id,
            jawabanRef.current[soalSekarang.id] ?? null,
            ditandaiRef.current.includes(soalSekarang.id)
        );
    };

    const toggleTandai = () => {
        if (waktuHabisRef.current) return;

        const sudah = ditandaiRef.current.includes(soalSekarang.id);
        const berikut = sudah
            ? ditandaiRef.current.filter((id) => id !== soalSekarang.id)
            : [...ditandaiRef.current, soalSekarang.id];

        ditandaiRef.current = berikut;
        setDitandai(berikut);
        antrekan(
            soalSekarang.id,
            jawabanRef.current[soalSekarang.id] ?? null,
            !sudah
        );
    };

    const pindahKe = (posisi: number) => {
        const berikut = Math.max(0, Math.min(soal.length - 1, posisi));
        const saatIni = soal[indexRef.current];

        if (saatIni?.tipe === "ESAI" && berikut !== indexRef.current) {
            antrekan(
                saatIni.id,
                jawabanRef.current[saatIni.id] ?? null,
                ditandaiRef.current.includes(saatIni.id)
            );
        }

        indexRef.current = berikut;
        setIndex(berikut);
    };

    return (
        <div className="flex flex-col min-h-screen">
            <HeaderPengerjaan
                judul={judul}
                mapel={mapel}
                deadline={deadline}
                onHabis={handleWaktuHabis}
                onLaporan={() => setLaporanTerbuka(true)}
                statusSimpan={statusSimpan}
                tersimpanAt={tersimpanAt}
            />

            <div className="flex flex-1 flex-col lg:flex-row gap-3 lg:gap-5 items-start justify-center px-2 sm:px-4 lg:px-6 pb-4">
                <div className="w-full lg:flex-1 max-w-3xl">
                    <ProgresPengerjaan terjawab={terjawab} total={soal.length} />
                    {pesanGagal && (
                        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            {pesanGagal}
                        </div>
                    )}
                    <Quest
                        soal={soalSekarang}
                        nomor={soalSekarang.urutan}
                        total={soal.length}
                        jawaban={jawaban[soalSekarang.id]}
                        onJawaban={aturJawaban}
                        onBlurJawaban={simpanEsaiSekarang}
                        disabled={waktuHabis}
                    />
                </div>
                <div className="hidden lg:block">
                    <QuestionNavigation
                        soal={soal}
                        status={statusNavigasi}
                        index={index}
                        onPilih={pindahKe}
                    />
                </div>
            </div>

            <button
                type="button"
                onClick={() => setShowNav(true)}
                className="lg:hidden fixed bottom-20 right-4 z-40 bg-blue-600 text-white rounded-full p-3 shadow-lg flex items-center gap-2"
            >
                <List size={20} />
                <span className="text-sm font-semibold">Daftar Soal</span>
            </button>

            {showNav && (
                <>
                    <div
                        className="lg:hidden fixed inset-0 z-50 bg-black/50"
                        onClick={() => setShowNav(false)}
                    />
                    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-2xl max-h-[70vh] overflow-y-auto">
                        <div className="flex items-center justify-between p-4 border-b border-slate-200">
                            <h2 className="text-lg font-semibold text-slate-800">
                                Navigasi Soal
                            </h2>
                            <button
                                type="button"
                                onClick={() => setShowNav(false)}
                                className="text-slate-500"
                            >
                                Tutup
                            </button>
                        </div>
                        <div className="p-4">
                            <QuestionNavigation
                                soal={soal}
                                status={statusNavigasi}
                                index={index}
                                onPilih={(posisi) => {
                                    pindahKe(posisi);
                                    setShowNav(false);
                                }}
                            />
                        </div>
                    </div>
                </>
            )}

            <NavigationBottom
                index={index}
                total={soal.length}
                ditandai={tandaiSekarang}
                sedangMenyelesaikan={sedangMenyelesaikan}
                onSebelumnya={() => pindahKe(index - 1)}
                onBerikutnya={() => pindahKe(index + 1)}
                onTandai={toggleTandai}
                onSelesai={() => void selesaikanUjian("SUBMIT_SISWA")}
            />

            <PengumumanPopup
                pengumuman={antreanPengumuman[0] ?? null}
                onTutup={tutupPengumuman}
            />

            <LaporanPopup
                terbuka={laporanTerbuka}
                onTutup={tutupLaporan}
                judulUjian={judul}
            />

            {waktuHabis && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center">
                        <Clock size={40} className="mx-auto text-red-600" />
                        <h2 className="mt-3 text-xl font-bold text-slate-800">
                            Waktu Ujian Habis
                        </h2>
                        <p className="mt-2 text-sm text-slate-600">
                            Jawaban sedang disimpan dan ujian akan ditutup
                            otomatis.
                        </p>
                        {pesanGagal && (
                            <p className="mt-2 text-sm text-red-600">{pesanGagal}</p>
                        )}
                        <button
                            type="button"
                            onClick={() =>
                                void selesaikanUjian(
                                    waktuHabisRef.current
                                        ? "WAKTU_HABIS"
                                        : "SUBMIT_SISWA"
                                )
                            }
                            disabled={sedangMenyelesaikan}
                            className="mt-5 w-full rounded-lg bg-blue-600 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {sedangMenyelesaikan
                                ? "Menyimpan jawaban..."
                                : "Coba Lagi"}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
