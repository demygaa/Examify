import { notFound } from "next/navigation";
import DetailJawabanPesertaClient from "@/src/components/guru/riwayatujian/DetailJawabanPesertaClient";
import {
    getDetailJawabanPesertaGuru,
    getDetailRiwayatUjianGuru,
} from "@/src/lib/riwayat-ujian-server";
import { getGuruProfile } from "@/src/lib/session";

type PageParams = {
    params: Promise<{ ujianId: string; pesertaUjianId: string }>;
};

export default async function DetailJawabanPesertaPage({ params }: PageParams) {
    const profile = await getGuruProfile();
    if (!profile) notFound();

    const { ujianId, pesertaUjianId } = await params;
    const [detail, jawaban] = await Promise.all([
        getDetailRiwayatUjianGuru(profile, ujianId),
        getDetailJawabanPesertaGuru(profile, ujianId, pesertaUjianId),
    ]);

    if (!detail || !jawaban) notFound();

    const peserta = detail.peserta.find(
        (item) => item.pesertaUjianId === pesertaUjianId
    );
    if (!peserta) notFound();

    return (
        <DetailJawabanPesertaClient
            jawabanAwal={jawaban}
            judulUjian={detail.ujian.judul}
            peserta={peserta}
            ujianId={ujianId}
        />
    );
}
