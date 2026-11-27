import { NextResponse } from "next/server";
import { getDetailJawabanPesertaGuru } from "@/src/lib/riwayat-ujian-server";
import { getGuruProfile } from "@/src/lib/session";

type RouteContext = {
    params: Promise<{ ujianId: string; pesertaUjianId: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
    try {
        const profile = await getGuruProfile();
        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Sesi guru tidak ditemukan" },
                { status: 401 }
            );
        }

        const { ujianId, pesertaUjianId } = await params;
        const jawaban = await getDetailJawabanPesertaGuru(
            profile,
            ujianId,
            pesertaUjianId
        );

        if (!jawaban) {
            return NextResponse.json(
                { success: false, message: "Peserta ujian tidak ditemukan" },
                { status: 404 }
            );
        }

        return NextResponse.json({ success: true, data: jawaban });
    } catch (error) {
        console.error(
            "GET /api/guru/history/[ujianId]/peserta/[pesertaUjianId] error:",
            error
        );
        return NextResponse.json(
            { success: false, message: "Gagal memuat jawaban peserta" },
            { status: 500 }
        );
    }
}
