import { notFound } from "next/navigation";
import DetailHasilGuru from "@/src/components/guru/riwayatujian/DetailHasilGuru";
import { getDetailRiwayatUjianGuru } from "@/src/lib/riwayat-ujian-server";
import { getGuruProfile } from "@/src/lib/session";

type PageParams = {
    params: Promise<{ ujianId: string }>;
};

export default async function DetailHasilPage({ params }: PageParams) {
    const profile = await getGuruProfile();

    if (!profile) notFound();

    const { ujianId } = await params;
    const data = await getDetailRiwayatUjianGuru(profile, ujianId);

    if (!data) notFound();

    return <DetailHasilGuru initialData={data} />;
}
