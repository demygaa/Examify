import { formatJam, formatTanggal } from "@/src/lib/monitoring";
import { prisma } from "@/src/lib/prisma";
import { nilaiBerbobot } from "@/src/lib/grading/nilai-ujian";
import { formatAngka } from "@/src/lib/riwayat-ujian";
import type { SiswaProfile } from "@/src/lib/session";
import type { RiwayatUjianSiswaItem } from "@/src/lib/ujian-types";

export async function getRiwayatUjianSiswa(
    profile: SiswaProfile | null
): Promise<RiwayatUjianSiswaItem[]> {
    if (!profile) return [];

    const peserta = await prisma.pesertaUjian.findMany({
        where: { siswaId: profile.siswaId, status: "SELESAI" },
        include: {
            bankSoal: { include: { mapel: true } },
            jawabanSiswa: {
                select: { soalId: true, skor: true, statusKoreksi: true },
            },
        },
        orderBy: { selesaiAt: "desc" },
    });

    const bankSoalIds = [...new Set(peserta.map((item) => item.bankSoalId))];
    const daftarSoal = bankSoalIds.length
        ? await prisma.soal.findMany({
              where: { bankSoalId: { in: bankSoalIds } },
              select: { id: true, bankSoalId: true, bobot: true },
          })
          : [];

    const bobotPerSoal = new Map(daftarSoal.map((soal) => [soal.id, soal.bobot]));

    return peserta.map((item) => {
        const { skorMaksimum, nilai } = nilaiBerbobot(
            item.jawabanSiswa.map((jawaban) => ({
                skor: jawaban.skor,
                bobot: bobotPerSoal.get(jawaban.soalId) ?? 0,
            }))
        );
        const statusKoreksi = item.jawabanSiswa.map(
            (jawaban) => jawaban.statusKoreksi
        );
        const menungguKoreksi = statusKoreksi.includes("BELUM");
        const keterangan = menungguKoreksi
            ? "Menunggu koreksi"
            : statusKoreksi.includes("DIKOREKSI_AI")
              ? "Dikoreksi AI"
              : "Sudah dikoreksi";
        const tanggal = item.selesaiAt ?? item.mulaiAt;

        return {
            id: item.id,
            judul: item.bankSoal.judul,
            mapel: item.bankSoal.mapel.nama,
            tanggal: tanggal
                ? `${formatTanggal(tanggal)} ${formatJam(tanggal)}`
                : "-",
            status: "Sudah",
            nilai: skorMaksimum > 0 ? formatAngka(nilai) : "-",
            keterangan,
        };
    });
}

export async function getMapelRiwayatSiswa(
    profile: SiswaProfile | null
): Promise<string[]> {
    if (!profile) return [];

    const peserta = await prisma.pesertaUjian.findMany({
        where: { siswaId: profile.siswaId, status: "SELESAI" },
        select: { bankSoal: { select: { mapel: { select: { nama: true } } } } },
    });

    return [
        ...new Set(peserta.map((item) => item.bankSoal.mapel.nama)),
    ].sort((a, b) => a.localeCompare(b, "id-ID"));
}
