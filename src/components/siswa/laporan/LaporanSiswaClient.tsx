"use client";

import LaporanSaya from "@/src/components/laporan/LaporanSaya";
import HeaderLaporanSiswa from "@/src/components/siswa/laporan/HeaderLaporanSiswa";

type Props = {
    nama: string;
    kelas: string | null;
};

export default function LaporanSiswaClient({ nama, kelas }: Props) {
    return (
        <LaporanSaya
            apiBase="/api/siswa/laporan"
            header={<HeaderLaporanSiswa nama={nama} kelas={kelas} />}
        />
    );
}
