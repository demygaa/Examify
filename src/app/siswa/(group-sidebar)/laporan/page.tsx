import { redirect } from "next/navigation";
import LaporanSiswaClient from "@/src/components/siswa/laporan/LaporanSiswaClient";
import { getSiswaProfile } from "@/src/lib/session";

export default async function LaporanSiswaPage() {
    const profile = await getSiswaProfile();

    if (!profile) redirect("/");

    return (
        <LaporanSiswaClient
            nama={profile.nama}
            kelas={profile.kelasNama}
        />
    );
}
