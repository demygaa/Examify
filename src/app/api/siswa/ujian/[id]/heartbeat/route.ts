import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { denganRetryP2034 } from "@/src/lib/prisma-retry";
import { getSiswaProfile } from "@/src/lib/session";
import {
    ambilPesertaUntukJawaban,
    masihBerlaku,
} from "@/src/lib/jawaban-siswa-server";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function POST(_request: Request, { params }: RouteContext) {
    try {
        const profile = await getSiswaProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        if (profile.status !== "AKTIF") {
            return NextResponse.json(
                { success: false, message: "Akun siswa tidak aktif" },
                { status: 403 }
            );
        }

        const { id } = await params;
        const peserta = await ambilPesertaUntukJawaban(profile, id);

        if (!peserta) {
            return NextResponse.json(
                { success: false, message: "Ujian tidak aktif" },
                { status: 403 }
            );
        }

        if (!masihBerlaku(peserta)) {
            return NextResponse.json(
                { success: false, message: "Waktu pengerjaan sudah habis" },
                { status: 403 }
            );
        }

        const sekarang = new Date();
        await denganRetryP2034(() =>
            prisma.pesertaUjian.update({
                where: { id: peserta.id },
                data: { terakhirAktifAt: sekarang },
            })
        );

        revalidatePath("/guru");

        return NextResponse.json({
            success: true,
            data: { serverTime: sekarang.toISOString() },
        });
    } catch (error) {
        console.error("POST /api/siswa/ujian/[id]/heartbeat error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal memperbarui status" },
            { status: 500 }
        );
    }
}
