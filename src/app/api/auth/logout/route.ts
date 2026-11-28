import { NextResponse } from "next/server";
import { TOKEN_NAME } from "@/src/lib/auth";
import { catatAktivitasSiswa } from "@/src/lib/aktivitas-siswa";
import { getSiswaProfile } from "@/src/lib/session";

export async function POST() {
    const profile = await getSiswaProfile();

    if (profile) {
        await catatAktivitasSiswa({
            userId: profile.userId,
            aktivitas: "Logout berhasil",
        });
    }

    const response = NextResponse.json({
        success: true,
        message: "Logout berhasil",
    });

    response.cookies.delete(TOKEN_NAME);

    return response;
}
