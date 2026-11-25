"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, List } from "lucide-react";
import HeaderPengerjaan from "@/src/components/siswa/ujian/pengerjaan/HeaderPengerjaan";
import QuestionNavigation from "@/src/components/siswa/ujian/pengerjaan/NavigasiSoal";
import NavigationBottom from "@/src/components/siswa/ujian/pengerjaan/NavigationPengerjaan";
import ProgresPengerjaan from "@/src/components/siswa/ujian/pengerjaan/ProgresTask";
import Quest from "@/src/components/siswa/ujian/pengerjaan/Quest";
import type {
    JawabanPeta,
    NilaiJawaban,
    SoalTampil,
    StatusNavigasi,
} from "@/src/lib/ujian-types";

type PengerjaanClientProps = {
    judul: string;
    mapel: string;
    durasiMenit: number;
    mulaiAt: string;
    selesaiAt: string | null;
    soal: SoalTampil[];
};

function sudahTerisi(nilai: NilaiJawaban | undefined, soal: SoalTampil) {
    if (nilai === undefined) return false;
    if (typeof nilai === "string") return nilai.trim().length > 0;
    if (Array.isArray(nilai)) return nilai.length > 0;
    return Object.keys(nilai).length >= soal.pernyataan.length;
}

export default function PengerjaanClient({
    judul,
    mapel,
    durasiMenit,
    mulaiAt,
    selesaiAt,
    soal,
}: PengerjaanClientProps) {
    const router = useRouter();
    const [index, setIndex] = useState(0);
    const [jawaban, setJawaban] = useState<JawabanPeta>({});
    const [ditandai, setDitandai] = useState<string[]>([]);
    const [showNav, setShowNav] = useState(false);
    const [waktuHabis, setWaktuHabis] = useState(false);

    const deadline = useMemo(() => {
        const dariMulai = new Date(mulaiAt).getTime() + durasiMenit * 60 * 1000;
        const dariJadwal = selesaiAt
            ? new Date(selesaiAt).getTime()
            : Number.POSITIVE_INFINITY;
        return new Date(Math.min(dariMulai, dariJadwal)).toISOString();
    }, [mulaiAt, durasiMenit, selesaiAt]);

    const handleWaktuHabis = useCallback(() => {
        setWaktuHabis(true);
    }, []);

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
        if (waktuHabis) return;
        setJawaban((sebelumnya) => ({ ...sebelumnya, [soalSekarang.id]: nilai }));
    };

    const toggleTandai = () => {
        setDitandai((sebelumnya) =>
            sebelumnya.includes(soalSekarang.id)
                ? sebelumnya.filter((id) => id !== soalSekarang.id)
                : [...sebelumnya, soalSekarang.id]
        );
    };

    const kembaliKeDaftar = () => router.push("/siswa/ujian?selesai=1");

    return (
        <div className="flex flex-col min-h-screen">
            <HeaderPengerjaan
                judul={judul}
                mapel={mapel}
                deadline={deadline}
                onHabis={handleWaktuHabis}
            />

            <div className="flex flex-1 flex-col lg:flex-row gap-3 lg:gap-5 items-start justify-center px-2 sm:px-4 lg:px-6 pb-4">
                <div className="w-full lg:flex-1 max-w-3xl">
                    <ProgresPengerjaan terjawab={terjawab} total={soal.length} />
                    <Quest
                        soal={soalSekarang}
                        nomor={soalSekarang.urutan}
                        total={soal.length}
                        jawaban={jawaban[soalSekarang.id]}
                        onJawaban={aturJawaban}
                        disabled={waktuHabis}
                    />
                </div>
                <div className="hidden lg:block">
                    <QuestionNavigation
                        soal={soal}
                        status={statusNavigasi}
                        index={index}
                        onPilih={setIndex}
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
                                    setIndex(posisi);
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
                onSebelumnya={() => setIndex((posisi) => Math.max(0, posisi - 1))}
                onBerikutnya={() =>
                    setIndex((posisi) => Math.min(soal.length - 1, posisi + 1))
                }
                onTandai={toggleTandai}
                onSelesai={kembaliKeDaftar}
            />

            {waktuHabis && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center">
                        <Clock size={40} className="mx-auto text-red-600" />
                        <h2 className="mt-3 text-xl font-bold text-slate-800">
                            Waktu Ujian Habis
                        </h2>
                        <p className="mt-2 text-sm text-slate-600">
                            Waktu pengerjaan sudah berakhir. Jawaban tidak dapat
                            diubah kembali.
                        </p>
                        <button
                            type="button"
                            onClick={kembaliKeDaftar}
                            className="mt-5 w-full rounded-lg bg-blue-600 py-3 font-semibold text-white"
                        >
                            Kembali ke Daftar Ujian
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
