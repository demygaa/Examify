import type { Prisma } from "@/src/generated/prisma/client";
import { prisma } from "@/src/lib/prisma";

export async function catatAktivitasSiswa(input: {
    userId: string;
    aktivitas: string;
    tanggal?: Date;
}): Promise<void> {
    try {
        const data: Prisma.AktivitasSiswaCreateInput = {
            aktivitas: input.aktivitas,
            tanggal: input.tanggal ?? new Date(),
            user: { connect: { id: input.userId } },
        };

        await prisma.aktivitasSiswa.create({ data });
    } catch (error) {
        console.error("catatAktivitasSiswa", error);
    }
}
