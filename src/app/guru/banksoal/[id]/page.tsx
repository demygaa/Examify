import { notFound } from "next/navigation";
import QuestionPreview from "@/src/components/guru/banksoal/QuestionPreview";
import {
    bankSoalDetailInclude,
    bankSoalDetailKePreview,
} from "@/src/lib/bank-soal";
import { prisma } from "@/src/lib/prisma";
import { getGuruProfile } from "@/src/lib/session";

type PreviewSoalPageProps = {
    params: Promise<{ id: string }>;
};

export default async function PreviewSoalPage({
    params,
}: PreviewSoalPageProps) {
    const profile = await getGuruProfile();

    if (!profile) notFound();

    const { id } = await params;
    const bankSoal = await prisma.bankSoal.findFirst({
        where: {
            id,
            pembuatId: profile.karyawanId,
            deletedAt: null,
        },
        include: bankSoalDetailInclude,
    });

    if (!bankSoal) notFound();

    return <QuestionPreview bankSoal={bankSoalDetailKePreview(bankSoal)} />;
}
