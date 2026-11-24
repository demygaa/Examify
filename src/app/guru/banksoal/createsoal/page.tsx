import CreateSoalForm from "@/src/components/guru/banksoal/createsoal/CreateSoalForm";
import { prisma } from "@/src/lib/prisma";

export default async function CreateExam() {
    const [kelas, tahunAjaran] = await Promise.all([
        prisma.kelas.findMany({
            orderBy: { kodeKelas: "asc" },
            select: { id: true, kodeKelas: true },
        }),
        prisma.tahunAjaran.findMany({
            orderBy: [{ isActive: "desc" }, { nama: "desc" }],
            select: { id: true, nama: true },
        }),
    ]);

    return (
        <CreateSoalForm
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
