import { NextResponse } from "next/server";
import { getAdminUser } from "@/src/lib/session";
import { getKelasDetailData } from "@/src/lib/kelas-detail";

export const runtime = "nodejs";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const admin = await getAdminUser();

    if (!admin) {
        return NextResponse.json(
            { success: false, message: "Tidak memiliki akses" },
            { status: 401 }
        );
    }

    try {
        const { id } = await params;
        const tahunAjaranId =
            new URL(request.url).searchParams.get("tahunAjaranId") ?? undefined;
        const data = await getKelasDetailData(id, tahunAjaranId);

        if (!data) {
            return NextResponse.json(
                { success: false, message: "Kelas tidak ditemukan" },
                { status: 404 }
            );
        }

        return NextResponse.json({ success: true, data });
    } catch (error) {
        console.error("GET /api/admin/kelas/[id]/detail", error);

        return NextResponse.json(
            { success: false, message: "Gagal mengambil detail kelas" },
            { status: 500 }
        );
    }
}
