import { NextResponse } from "next/server";
import {
    buatLaporanSaya,
    daftarLaporanSaya,
} from "@/src/lib/laporan-server";
import { getSiswaProfile } from "@/src/lib/session";

async function siswaSaatIni() {
    const profile = await getSiswaProfile();

    if (!profile || profile.status !== "AKTIF") return null;
    return profile;
}

export async function GET(request: Request) {
    const profile = await siswaSaatIni();

    if (!profile) {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    return daftarLaporanSaya({ request, userId: profile.userId });
}

export async function POST(request: Request) {
    const profile = await siswaSaatIni();

    if (!profile) {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    return buatLaporanSaya({
        request,
        userId: profile.userId,
        refreshPaths: ["/siswa/laporan", "/admin/kelolalaporan"],
        aktivitasSiswa: "Mengirim laporan",
    });
}
