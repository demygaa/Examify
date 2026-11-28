import { NextResponse } from "next/server";
import { detailLaporanSaya } from "@/src/lib/laporan-server";
import { getSiswaProfile } from "@/src/lib/session";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
    const profile = await getSiswaProfile();

    if (!profile || profile.status !== "AKTIF") {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    const { id } = await params;
    return detailLaporanSaya({ id, userId: profile.userId });
}
