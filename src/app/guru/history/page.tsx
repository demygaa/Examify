import { notFound } from "next/navigation";
import RiwayatUjianGuru from "@/src/components/guru/riwayatujian/RiwayatUjianGuru";
import {
    getRiwayatFilterOptions,
    getRiwayatUjianGuru,
} from "@/src/lib/riwayat-ujian-server";
import { getGuruProfile } from "@/src/lib/session";

export default async function HistoryPageGuru() {
    const profile = await getGuruProfile();

    if (!profile) notFound();

    const [initialData, options] = await Promise.all([
        getRiwayatUjianGuru(profile),
        getRiwayatFilterOptions(profile),
    ]);

    return <RiwayatUjianGuru initialData={initialData} options={options} />;
}
