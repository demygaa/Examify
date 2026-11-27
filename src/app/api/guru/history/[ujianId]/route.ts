import { NextResponse } from "next/server";
import { getDetailRiwayatUjianGuru } from "@/src/lib/riwayat-ujian-server";
import { getGuruProfile } from "@/src/lib/session";

type RouteParams = {
    params: Promise<{ ujianId: string }>;
};

export async function GET(_request: Request, { params }: RouteParams) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Sesi guru tidak ditemukan" },
                { status: 401 }
            );
        }

        const { ujianId } = await params;
        const data = await getDetailRiwayatUjianGuru(profile, ujianId);

        if (!data) {
            return NextResponse.json(
                { success: false, message: "Riwayat ujian tidak ditemukan" },
                { status: 404 }
            );
        }

        return NextResponse.json(
            { success: true, data },
            { headers: { "Cache-Control": "no-store" } }
        );
    } catch (error) {
        console.error("GET /api/guru/history/[ujianId]", error);
        return NextResponse.json(
            { success: false, message: "Gagal memuat detail riwayat ujian" },
            { status: 500 }
        );
    }
}
