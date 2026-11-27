import { NextResponse } from "next/server";
import { getRiwayatUjianGuru } from "@/src/lib/riwayat-ujian-server";
import { getGuruProfile } from "@/src/lib/session";

function angkaQuery(nilai: string | null) {
    if (!nilai) return undefined;
    const angka = Number(nilai);
    return Number.isFinite(angka) ? angka : undefined;
}

export async function GET(request: Request) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Sesi guru tidak ditemukan" },
                { status: 401 }
            );
        }

        const { searchParams } = new URL(request.url);
        const data = await getRiwayatUjianGuru(profile, {
            q: searchParams.get("q") ?? undefined,
            tahun: searchParams.get("tahun") ?? undefined,
            mapelId: searchParams.get("mapelId") ?? undefined,
            kelasId: searchParams.get("kelasId") ?? undefined,
            dari: searchParams.get("dari") ?? undefined,
            sampai: searchParams.get("sampai") ?? undefined,
            page: angkaQuery(searchParams.get("page")),
            pageSize: angkaQuery(searchParams.get("pageSize")),
        });

        return NextResponse.json(
            { success: true, data },
            { headers: { "Cache-Control": "no-store" } }
        );
    } catch (error) {
        console.error("GET /api/guru/history", error);
        return NextResponse.json(
            { success: false, message: "Gagal memuat riwayat ujian" },
            { status: 500 }
        );
    }
}
