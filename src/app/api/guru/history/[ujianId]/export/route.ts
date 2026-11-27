import { NextResponse } from "next/server";
import { buatExcelHasilUjian } from "@/src/lib/riwayat-hasil-excel";
import { buatPdfHasilUjian } from "@/src/lib/riwayat-hasil-pdf";
import { getDetailRiwayatUjianGuru } from "@/src/lib/riwayat-ujian-server";
import { getGuruProfile } from "@/src/lib/session";

export const runtime = "nodejs";

type RouteParams = {
    params: Promise<{ ujianId: string }>;
};

function namaBerkas(judul: string, ekstensi: string) {
    const bersih = judul
        .replace(/[^a-zA-Z0-9_-]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase();

    return `hasil-ujian-${bersih || "ekspor"}.${ekstensi}`;
}

export async function GET(request: Request, { params }: RouteParams) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Sesi guru tidak ditemukan" },
                { status: 401 }
            );
        }

        const format = new URL(request.url).searchParams.get("format")?.toLowerCase();
        const ekstensi = format === "excel" || format === "xlsx" ? "xlsx" : "pdf";

        if (format && !["pdf", "excel", "xlsx"].includes(format)) {
            return NextResponse.json(
                { success: false, message: "Format export tidak dikenali" },
                { status: 400 }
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

        const file =
            ekstensi === "pdf"
                ? await buatPdfHasilUjian(data)
                : await buatExcelHasilUjian(data);

        return new Response(new Uint8Array(file), {
            headers: {
                "Content-Type":
                    ekstensi === "pdf"
                        ? "application/pdf"
                        : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "Content-Disposition": `attachment; filename="${namaBerkas(data.ujian.judul, ekstensi)}"`,
                "Cache-Control": "no-store",
            },
        });
    } catch (error) {
        console.error("GET /api/guru/history/[ujianId]/export", error);
        return NextResponse.json(
            { success: false, message: "Gagal membuat laporan hasil ujian" },
            { status: 500 }
        );
    }
}
