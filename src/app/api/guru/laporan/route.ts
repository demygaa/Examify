import { NextResponse } from "next/server";
import {
    buatLaporanSaya,
    daftarLaporanSaya,
} from "@/src/lib/laporan-server";
import { getCurrentUser } from "@/src/lib/session";

async function guruSaatIni() {
    const user = await getCurrentUser();
    return user && user.role === "GURU" ? user : null;
}

export async function GET(request: Request) {
    const user = await guruSaatIni();

    if (!user) {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    return daftarLaporanSaya({ request, userId: user.userId });
}

export async function POST(request: Request) {
    const user = await guruSaatIni();

    if (!user) {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    return buatLaporanSaya({
        request,
        userId: user.userId,
        refreshPaths: ["/guru/laporan", "/admin/kelolalaporan"],
    });
}
