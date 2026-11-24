import { redirect } from "next/navigation";
import PengerjaanClient from "@/src/components/siswa/ujian/pengerjaan/PengerjaanClient";
import { prisma } from "@/src/lib/prisma";
import { getSiswaProfile } from "@/src/lib/session";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";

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
        select: { id: true },
    });

    if (!peserta) {
        redirect("/siswa/ujian?error=ujian-tidak-aktif");
    }

    return <PengerjaanClient />;
}
