import { prisma } from "@/src/lib/prisma";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";
import {
    AKTIVITAS_MONITOR_TAMPIL,
    formatJam,
    formatSisaWaktu,
    formatTanggal,
    ikonPelanggaran,
    judulPelanggaran,
    persentase,
    statusMonitor,
    type MonitoringDetailData,
    type MonitoringListData,
    type MonitoringPeserta,
    type MonitoringUjianKartu,
} from "@/src/lib/monitoring";

type JawabanRingkas = {
    pesertaUjianId: string;
    soalId: string;
    teksJawaban: string | null;
    skor: unknown;
    _count: { opsi: number; pernyataan: number };
};

function jawabanBerisi(jawaban: JawabanRingkas) {
    return (
        (jawaban.teksJawaban?.trim().length ?? 0) > 0 ||
        jawaban._count.opsi > 0 ||
        jawaban._count.pernyataan > 0
    );
}

function skorJawaban(skor: unknown) {
    if (skor === null || skor === undefined) return 0;
    const angka = Number(skor);
    return Number.isFinite(angka) ? angka : 0;
}

function deadlinePeserta(
    mulaiAt: Date,
    durasiMenit: number,
    selesaiAt: Date | null
) {
    const dariMulai = mulaiAt.getTime() + durasiMenit * 60 * 1000;
    const dariJadwal = selesaiAt?.getTime() ?? Number.POSITIVE_INFINITY;
    return new Date(Math.min(dariMulai, dariJadwal));
}

async function hitungCalonPeserta(ujian: {
    tahunAjaranId: string;
    semuaKelas: boolean;
    targetKelas: { kelasId: string }[];
}) {
    const kelasIds = ujian.targetKelas.map((item) => item.kelasId);
    const records = await prisma.siswaKelas.findMany({
        where: {
            tahunAjaranId: ujian.tahunAjaranId,
            siswa: { is: { status: "AKTIF" } },
            ...(ujian.semuaKelas || kelasIds.length === 0
                ? {}
                : { kelasId: { in: kelasIds } }),
        },
        select: { siswaId: true },
        distinct: ["siswaId"],
    });
    return records.length;
}

export async function getMonitoringListData(
    pembuatId: string,
    q = ""
): Promise<MonitoringListData> {
    await jalankanTransisiUjianOtomatis(pembuatId);

    const sekarang = new Date();
    const filter = q.trim();
    const daftarUjian = await prisma.bankSoal.findMany({
        where: {
            pembuatId,
            deletedAt: null,
            status: "BERLANGSUNG",
            ...(filter
                ? {
                      OR: [
                          { judul: { contains: filter } },
                          { mapel: { nama: { contains: filter } } },
                      ],
                  }
                : {}),
        },
        select: {
            id: true,
            judul: true,
            durasiMenit: true,
            status: true,
            mulaiAt: true,
            selesaiAt: true,
            tahunAjaranId: true,
            semuaKelas: true,
            mapel: { select: { nama: true } },
            kelas: { select: { kodeKelas: true } },
            targetKelas: {
                select: { kelasId: true, kelas: { select: { kodeKelas: true } } },
            },
            _count: { select: { soal: true } },
            peserta: {
                select: {
                    id: true,
                    status: true,
                    terakhirAktifAt: true,
                },
            },
        },
        orderBy: { mulaiAt: "asc" },
    });

    const pesertaIds = daftarUjian.flatMap((ujian) =>
        ujian.peserta.map((peserta) => peserta.id)
    );
    const semuaJawaban = pesertaIds.length
        ? await prisma.jawabanSiswa.findMany({
              where: { pesertaUjianId: { in: pesertaIds } },
              select: {
                  pesertaUjianId: true,
                  soalId: true,
                  teksJawaban: true,
                  skor: true,
                  _count: { select: { opsi: true, pernyataan: true } },
              },
          })
        : [];

    const jawabanPerPeserta = new Map<string, JawabanRingkas[]>();
    for (const jawaban of semuaJawaban) {
        const daftar = jawabanPerPeserta.get(jawaban.pesertaUjianId) ?? [];
        daftar.push(jawaban);
        jawabanPerPeserta.set(jawaban.pesertaUjianId, daftar);
    }

    const hasil: MonitoringUjianKartu[] = await Promise.all(
        daftarUjian.map(async (ujian) => {
            const jumlahCalon = await hitungCalonPeserta(ujian);
            const jumlahSoal = ujian._count.soal;
            const sedangMengerjakan = ujian.peserta.filter(
                (peserta) =>
                    statusMonitor(peserta, sekarang.getTime()) === "Aktif"
            ).length;
            const selesai = ujian.peserta.filter(
                (peserta) => peserta.status === "SELESAI"
            ).length;

            const jawabanUjian = ujian.peserta.flatMap(
                (peserta) => jawabanPerPeserta.get(peserta.id) ?? []
            );
            const terjawab = new Set(
                jawabanUjian.filter(jawabanBerisi).map((jawaban) => jawaban.soalId)
            ).size;
            const totalSel = Math.max(1, jumlahSoal) * Math.max(1, ujian.peserta.length);
            const daftarKelas = ujian.semuaKelas
                ? ["Semua Kelas"]
                : ujian.targetKelas.map((item) => item.kelas.kodeKelas);

            return {
                id: ujian.id,
                judul: ujian.judul,
                mapel: ujian.mapel.nama,
                kelas:
                    daftarKelas.join(", ") || ujian.kelas?.kodeKelas || "-",
                jumlahSoal,
                durasiMenit: ujian.durasiMenit,
                tanggal: formatTanggal(ujian.mulaiAt),
                progress: persentase(terjawab, totalSel),
                mengerjakan: sedangMengerjakan,
                selesai,
                belumMasuk: Math.max(0, jumlahCalon - ujian.peserta.length),
                status: ujian.status === "SELESAI" ? "SELESAI" : "BERLANGSUNG",
            };
        })
    );

    return {
        ringkasan: {
            ujianAktif: hasil.length,
            totalPeserta: daftarUjian.reduce(
                (total, ujian) => total + ujian.peserta.length,
                0
            ),
            sedangMengerjakan: hasil.reduce(
                (total, ujian) => total + ujian.mengerjakan,
                0
            ),
            siswaSelesai: hasil.reduce((total, ujian) => total + ujian.selesai, 0),
        },
        ujian: hasil,
        serverTime: sekarang.toISOString(),
    };
}

export async function getMonitoringDetailData(
    pembuatId: string,
    ujianId: string
): Promise<MonitoringDetailData | null> {
    await jalankanTransisiUjianOtomatis(pembuatId);

    const sekarang = new Date();
    const ujian = await prisma.bankSoal.findFirst({
        where: {
            id: ujianId,
            pembuatId,
            deletedAt: null,
            status: { in: ["BERLANGSUNG", "SELESAI"] },
        },
        select: {
            id: true,
            judul: true,
            durasiMenit: true,
            status: true,
            mulaiAt: true,
            selesaiAt: true,
            tahunAjaranId: true,
            semester: true,
            semuaKelas: true,
            targetKelas: {
                select: { kelasId: true, kelas: { select: { kodeKelas: true } } },
            },
            _count: { select: { soal: true } },
        },
    });

    if (!ujian) return null;

    const [peserta, pelanggaran, jumlahCalon] = await Promise.all([
        prisma.pesertaUjian.findMany({
            where: { bankSoalId: ujian.id },
            select: {
                id: true,
                status: true,
                mulaiAt: true,
                selesaiAt: true,
                terakhirAktifAt: true,
                alasanSelesai: true,
                siswa: { select: { nama: true, nis: true } },
            },
            orderBy: { siswa: { nama: "asc" } },
        }),
        prisma.logPelanggaran.findMany({
            where: { pesertaUjian: { bankSoalId: ujian.id } },
            select: {
                id: true,
                jenis: true,
                keterangan: true,
                createdAt: true,
                pesertaUjian: {
                    select: { siswa: { select: { nama: true } } },
                },
            },
            orderBy: { createdAt: "desc" },
            take: AKTIVITAS_MONITOR_TAMPIL,
        }),
        hitungCalonPeserta(ujian),
    ]);

    const pesertaIds = peserta.map((item) => item.id);
    const semuaJawaban = pesertaIds.length
        ? await prisma.jawabanSiswa.findMany({
              where: { pesertaUjianId: { in: pesertaIds } },
              select: {
                  pesertaUjianId: true,
                  soalId: true,
                  teksJawaban: true,
                  skor: true,
                  _count: { select: { opsi: true, pernyataan: true } },
              },
          })
        : [];

    const jawabanPerPeserta = new Map<string, JawabanRingkas[]>();
    for (const jawaban of semuaJawaban) {
        const daftar = jawabanPerPeserta.get(jawaban.pesertaUjianId) ?? [];
        daftar.push(jawaban);
        jawabanPerPeserta.set(jawaban.pesertaUjianId, daftar);
    }

    const jumlahSoal = ujian._count.soal;
    const daftarPeserta: MonitoringPeserta[] = peserta.map((item) => {
        const jawaban = jawabanPerPeserta.get(item.id) ?? [];
        const terjawab = new Set(
            jawaban.filter(jawabanBerisi).map((isi) => isi.soalId)
        ).size;
        const totalSkor = jawaban.reduce(
            (total, isi) => total + skorJawaban(isi.skor),
            0
        );
        const batas = deadlinePeserta(
            item.mulaiAt,
            ujian.durasiMenit,
            ujian.selesaiAt
        );
        const status = statusMonitor(item, sekarang.getTime());

        return {
            id: item.id,
            nama: item.siswa.nama,
            nomor: item.siswa.nis,
            progres: `${terjawab}/${jumlahSoal}`,
            waktu: status === "Selesai" ? "-" : formatSisaWaktu(batas, sekarang.getTime()),
            status,
            skor: totalSkor.toFixed(2),
            terakhirAktifAt: item.terakhirAktifAt?.toISOString() ?? null,
            alasanSelesai: item.alasanSelesai,
        };
    });

    const daftarKelas = ujian.semuaKelas
        ? ["Semua Kelas"]
        : ujian.targetKelas.map((item) => item.kelas.kodeKelas);

    const batasUjian = ujian.mulaiAt
        ? deadlinePeserta(ujian.mulaiAt, ujian.durasiMenit, ujian.selesaiAt)
        : ujian.selesaiAt;

    return {
        ujian: {
            id: ujian.id,
            judul: ujian.judul,
            kelas: daftarKelas.join(", ") || "-",
            jumlahSoal,
            durasiMenit: ujian.durasiMenit,
            status: ujian.status === "SELESAI" ? "SELESAI" : "BERLANGSUNG",
            mulaiAt: ujian.mulaiAt?.toISOString() ?? null,
            selesaiAt: ujian.selesaiAt?.toISOString() ?? null,
            deadline: batasUjian?.toISOString() ?? null,
        },
        statistik: {
            totalPeserta: daftarPeserta.length,
            sedangMengerjakan: daftarPeserta.filter(
                (item) => item.status === "Aktif"
            ).length,
            totalSelesai: daftarPeserta.filter(
                (item) => item.status === "Selesai"
            ).length,
            belumMasuk: Math.max(0, jumlahCalon - daftarPeserta.length),
        },
        peserta: daftarPeserta,
        aktivitas: pelanggaran.map((item) => {
            const nama = item.pesertaUjian.siswa.nama;
            const dasar = judulPelanggaran(item.jenis, nama);
            return {
                id: item.id,
                title: item.keterangan ? `${dasar} • ${item.keterangan}` : dasar,
                icon: ikonPelanggaran(item.jenis),
                waktu: formatJam(item.createdAt),
            };
        }),
        serverTime: sekarang.toISOString(),
    };
}
