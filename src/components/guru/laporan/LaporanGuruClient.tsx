"use client";

import HeaderGuru from "@/src/components/guru/HeaderGuru";
import LaporanSaya from "@/src/components/laporan/LaporanSaya";

export default function LaporanGuruClient() {
    return (
        <LaporanSaya
            apiBase="/api/guru/laporan"
            header={
                <HeaderGuru
                    title="Laporan Saya"
                    description="Kirim laporan dan pantau status penanganannya"
                />
            }
        />
    );
}
