import { prisma } from "@/src/lib/prisma";

export type TahunAjaranOption = {
    id: string;
    nama: string;
    isActive: boolean;
};

export type KelasInfo = {
    id: string;
    tingkat: string;
    jurusanId: string;
    jurusanKode: string;
    jurusanNama: string;
    kodeKelas: string;
};

export type WaliKelasInfo = {
    karyawanId: string;
    nama: string;
    nip: string | null;
} | null;

export type SiswaKelasInfo = {
    siswaId: string;
    nisn: string;
    nama: string;
    status: string;
};

export type GuruOption = {
    id: string;
    nama: string;
    nip: string | null;
};

export type KelasDetailData = {
    kelas: KelasInfo;
    tahunAjaran: TahunAjaranOption | null;
    tahunAjaranList: TahunAjaranOption[];
    waliKelas: WaliKelasInfo;
    siswa: SiswaKelasInfo[];
    guruOptions: GuruOption[];
};

export async function getKelasDetailData(
    kelasId: string,
    tahunAjaranId?: string | null
): Promise<KelasDetailData | null> {
    const kelas = await prisma.kelas.findUnique({
        where: { id: kelasId },
        include: { jurusan: true },
    });

    if (!kelas) {
        return null;
    }

    const tahunAjaranList = await prisma.tahunAjaran.findMany({
        orderBy: { nama: "desc" },
        select: { id: true, nama: true, isActive: true },
    });

    const tahunAjaran =
        tahunAjaranList.find((item) => item.id === tahunAjaranId) ??
        tahunAjaranList.find((item) => item.isActive) ??
        null;

    const [waliKelas, penempatan, guru] = tahunAjaran
        ? await Promise.all([
              prisma.waliKelas.findFirst({
                  where: { kelasId, tahunAjaranId: tahunAjaran.id },
                  include: { karyawan: true },
              }),
              prisma.siswaKelas.findMany({
                  where: { kelasId, tahunAjaranId: tahunAjaran.id },
                  include: { siswa: true },
                  orderBy: { siswa: { nama: "asc" } },
              }),
              prisma.karyawan.findMany({
                  where: {
                      jenis: "GURU",
                      waliKelas: {
                          none: {
                              tahunAjaranId: tahunAjaran.id,
                              kelasId: { not: kelasId },
                          },
                      },
                  },
                  orderBy: { nama: "asc" },
                  select: { id: true, nama: true, nip: true },
              }),
          ])
        : [null, [], []] as const;

    return {
        kelas: {
            id: kelas.id,
            tingkat: kelas.tingkat,
            jurusanId: kelas.jurusanId,
            jurusanKode: kelas.jurusan.kode,
            jurusanNama: kelas.jurusan.nama,
            kodeKelas: kelas.kodeKelas,
        },
        tahunAjaran,
        tahunAjaranList,
        waliKelas: waliKelas
            ? {
                  karyawanId: waliKelas.karyawanId,
                  nama: waliKelas.karyawan.nama,
                  nip: waliKelas.karyawan.nip,
              }
            : null,
        siswa: penempatan.map((item) => ({
            siswaId: item.siswaId,
            nisn: item.siswa.nis,
            nama: item.siswa.nama,
            status: item.siswa.status,
        })),
        guruOptions: guru.map((item) => ({
            id: item.id,
            nama: item.nama,
            nip: item.nip,
        })),
    };
}
