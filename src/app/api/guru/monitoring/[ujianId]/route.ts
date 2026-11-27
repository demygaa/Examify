import { NextResponse } from "next/server";
import { getGuruProfile } from "@/src/lib/session";
import { getMonitoringDetailData } from "@/src/lib/monitoring-server";

type RouteContext = {
    params: Promise<{ ujianId: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        const { ujianId } = await params;
        const data = await getMonitoringDetailData(profile.karyawanId, ujianId);

        if (!data) {
            return NextResponse.json(
                { success: false, message: "Ujian tidak ditemukan" },
                { status: 404 }
            );
        }

        return NextResponse.json({ success: true, data });
    } catch (error) {
        console.error("GET /api/guru/monitoring/[ujianId] error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal memuat monitoring ujian" },
            { status: 500 }
        );
    }
}
