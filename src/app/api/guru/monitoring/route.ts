import { type NextRequest, NextResponse } from "next/server";
import { getGuruProfile } from "@/src/lib/session";
import { getMonitoringListData } from "@/src/lib/monitoring-server";

export async function GET(request: NextRequest) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        const q = request.nextUrl.searchParams.get("q") ?? "";
        const data = await getMonitoringListData(profile.karyawanId, q);

        return NextResponse.json({ success: true, data });
    } catch (error) {
        console.error("GET /api/guru/monitoring error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal memuat monitoring ujian" },
            { status: 500 }
        );
    }
}
