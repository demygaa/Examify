import { redirect } from "next/navigation";
import PengerjaanClient from "@/src/components/siswa/ujian/pengerjaan/PengerjaanClient";
import { prisma } from "@/src/lib/prisma";
import { getSiswaProfile } from "@/src/lib/session";
import { jawabanAwalDariDb } from "@/src/lib/jawaban-siswa";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";
import type { SoalTampil } from "@/src/lib/ujian-types";

type RouteContext = {
    params: Promise<{ ujianId: string }>;
};

export default async function Pengerjaan({ params }: RouteContext) {
    const profile = await getSiswaProfile();

    if (!profile) {
        redirect("/");
    }

    await jalankanTransisiUjianOtomatis();

    const { ujianId } = await params;
    const peserta = await prisma.pesertaUjian.findFirst({
        where: {
            bankSoalId: ujianId,
            siswaId: profile.siswaId,
            status: "MENGERJAKAN",
            bankSoal: {
                status: "BERLANGSUNG",
                deletedAt: null,
                selesaiAt: { gt: new Date() },
            },
        },
        select: { id: true, mulaiAt: true },
    });

    if (!peserta) {
        redirect("/siswa/ujian?error=ujian-tidak-aktif");
    }

    const ujian = await prisma.bankSoal.findUnique({
        where: { id: ujianId },
        include: {
            mapel: true,
            soal: {
                orderBy: { urutan: "asc" },
                include: {
                    opsi: { orderBy: { urutan: "asc" } },
                    pernyataan: { orderBy: { urutan: "asc" } },
                },
            },
        },
    });

    if (!ujian || ujian.soal.length === 0) {
        redirect("/siswa/ujian?error=ujian-tidak-aktif");
    }

    const soal: SoalTampil[] = ujian.soal.map((item) => ({
        id: item.id,
        urutan: item.urutan,
        tipe: item.tipe,
        pertanyaan: item.pertanyaan,
        gambarUrl: item.gambarUrl,
        bobot: Number(item.bobot),
        opsi: item.opsi.map((opsi) => ({
            id: opsi.id,
            label: opsi.label,
            teks: opsi.teks,
            gambarUrl: opsi.gambarUrl,
        })),
        pernyataan: item.pernyataan.map((pernyataan) => ({
            id: pernyataan.id,
            teks: pernyataan.teks,
        })),
    }));

    const jawabanTersimpan = await prisma.jawabanSiswa.findMany({
        where: { pesertaUjianId: peserta.id },
        select: {
            soalId: true,
            teksJawaban: true,
            ragu: true,
            opsi: { select: { opsiId: true } },
            pernyataan: { select: { pernyataanId: true, jawaban: true } },
        },
    });

    const { jawaban: jawabanAwal, ragu: raguAwal } = jawabanAwalDariDb(
        soal,
        jawabanTersimpan
    );

    return (
        <PengerjaanClient
            ujianId={ujianId}
            judul={ujian.judul}
            mapel={ujian.mapel.nama}
            durasiMenit={ujian.durasiMenit}
            mulaiAt={peserta.mulaiAt.toISOString()}
            selesaiAt={ujian.selesaiAt?.toISOString() ?? null}
            soal={soal}
            jawabanAwal={jawabanAwal}
            raguAwal={raguAwal}
        />
    );
}
