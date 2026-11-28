import { NextResponse } from "next/server";
import { detailLaporanSaya } from "@/src/lib/laporan-server";
import { getCurrentUser } from "@/src/lib/session";

type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
    const user = await getCurrentUser();

    if (!user || user.role !== "GURU") {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    const { id } = await params;
    return detailLaporanSaya({ id, userId: user.userId });
}
