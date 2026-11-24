import { notFound } from "next/navigation";
import CreateSoalForm from "@/src/components/guru/banksoal/createsoal/CreateSoalForm";
import {
    bankSoalDetailInclude,
    bankSoalDetailKePreview,
} from "@/src/lib/bank-soal";
import { prisma } from "@/src/lib/prisma";
import { getGuruProfile } from "@/src/lib/session";

type EditBankSoalPageProps = {
    params: Promise<{ id: string }>;
};

export default async function EditBankSoalPage({
    params,
}: EditBankSoalPageProps) {
    const profile = await getGuruProfile();

    if (!profile) notFound();

    const { id } = await params;
    const [bankSoal, kelas, tahunAjaran] = await Promise.all([
        prisma.bankSoal.findFirst({
            where: {
                id,
                pembuatId: profile.karyawanId,
                deletedAt: null,
            },
            include: bankSoalDetailInclude,
        }),
        prisma.kelas.findMany({
            orderBy: { kodeKelas: "asc" },
            select: { id: true, kodeKelas: true },
        }),
        prisma.tahunAjaran.findMany({
            orderBy: [{ isActive: "desc" }, { nama: "desc" }],
            select: { id: true, nama: true },
        }),
    ]);

    if (!bankSoal) notFound();

    return (
        <CreateSoalForm
            initialBankSoal={bankSoalDetailKePreview(bankSoal)}
            kelasOptions={kelas.map((item) => ({
                id: item.id,
                label: item.kodeKelas,
            }))}
            tahunAjaranOptions={tahunAjaran.map((item) => ({
                id: item.id,
                label: item.nama,
            }))}
        />
    );
}
