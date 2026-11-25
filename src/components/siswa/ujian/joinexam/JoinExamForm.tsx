"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AlertForm from "@/src/components/siswa/ujian/joinexam/AlertForm";
import CustemerServiceCard from "@/src/components/siswa/ujian/joinexam/CustemerServiceCard";
import StartExam from "@/src/components/siswa/ujian/joinexam/StartExam";

type JoinExamFormProps = {
    ujianId: string;
    judul: string;
    deskripsi: string | null;
    mapel: string;
    jadwal: string;
    jumlahSoal: number;
    durasiMenit: number;
    kelas: string;
    keterangan: string;
};

type ResponsJoin = {
    success?: boolean;
    message?: string;
    data?: { pengerjaanUrl: string };
};

export default function JoinExamForm({
    ujianId,
    judul,
    deskripsi,
    mapel,
    jadwal,
    jumlahSoal,
    durasiMenit,
    kelas,
    keterangan,
}: JoinExamFormProps) {
    const router = useRouter();
    const [token, setToken] = useState("");
    const [setuju, setSetuju] = useState(false);
    const [error, setError] = useState("");
    const [memproses, setMemproses] = useState(false);

    const mulaiUjian = async () => {
        if (!setuju || memproses) return;

        const tokenBersih = token.replace(/\s/g, "").toUpperCase();

        if (tokenBersih.length !== 6) {
            setError("Token harus terdiri dari 6 karakter.");
            return;
        }

        setMemproses(true);
        setError("");

        try {
            const response = await fetch(`/api/siswa/ujian/${ujianId}/join`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token: tokenBersih }),
            });
            const result = (await response.json()) as ResponsJoin;

            if (!response.ok || result.success === false) {
                throw new Error(result.message ?? "Gagal bergabung dengan ujian");
            }

            if (!result.data?.pengerjaanUrl) {
                throw new Error("Respons API tidak valid");
            }

            router.push(result.data.pengerjaanUrl);
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Gagal bergabung dengan ujian");
        } finally {
            setMemproses(false);
        }
    };

    return (
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-5 w-full max-w-6xl mt-4">
            <div className="w-full lg:flex-1">
                <AlertForm
                    judul={judul}
                    deskripsi={deskripsi}
                    mapel={mapel}
                    jadwal={jadwal}
                    jumlahSoal={jumlahSoal}
                    durasiMenit={durasiMenit}
                    kelas={kelas}
                    keterangan={keterangan}
                    token={token}
                    onTokenChange={(nilai) => {
                        setToken(nilai);
                        setError("");
                    }}
                    error={error}
                />
            </div>
            <div className="w-full lg:w-[280px] flex flex-col">
                <StartExam
                    checked={setuju}
                    onCheckedChange={setSetuju}
                    onMulai={mulaiUjian}
                    disabled={
                        !setuju || token.replace(/\s/g, "").length !== 6 || memproses
                    }
                    memproses={memproses}
                />
                <CustemerServiceCard />
            </div>
        </div>
    );
}
