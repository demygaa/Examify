import { NextResponse } from "next/server";
import { Prisma } from "@/src/generated/prisma/client";
import { prisma } from "@/src/lib/prisma";
import { getGuruProfile } from "@/src/lib/session";
import {
    bankSoalKeUjianKartu,
    jalankanTransisiUjianOtomatis,
    ujianKartuInclude,
} from "@/src/lib/status-ujian";
import {
    STATUS_UJIAN_TAMPIL,
    type StatusUjianTampil,
} from "@/src/lib/ujian-types";

export async function GET(request: Request) {
    try {
        const profile = await getGuruProfile();

        if (!profile) {
            return NextResponse.json(
                { success: false, message: "Unauthorized" },
                { status: 401 }
            );
        }

        await jalankanTransisiUjianOtomatis(profile.karyawanId);

        const params = new URL(request.url).searchParams;
        const statusParam = params.get("status");
        const status: "all" | StatusUjianTampil =
            statusParam === "SIAP" || statusParam === "BERLANGSUNG"
                ? statusParam
                : "all";
        const q = params.get("q")?.trim() ?? "";

        const pencarian: Prisma.BankSoalWhereInput[] = q
            ? [
                  { judul: { contains: q } },
                  { mapel: { nama: { contains: q } } },
                  { kelas: { kodeKelas: { contains: q } } },
                  {
                      targetKelas: {
                          some: { kelas: { kodeKelas: { contains: q } } },
                      },
                  },
              ]
            : [];

        const data = await prisma.bankSoal.findMany({
            where: {
                pembuatId: profile.karyawanId,
                deletedAt: null,
                status: {
                    in: status === "all" ? STATUS_UJIAN_TAMPIL : [status],
                },
                ...(pencarian.length > 0 ? { OR: pencarian } : {}),
            },
            include: ujianKartuInclude,
            orderBy: [{ status: "asc" }, { mulaiAt: "asc" }],
        });

        return NextResponse.json({
            success: true,
            data: data.map(bankSoalKeUjianKartu),
        });
    } catch (error) {
        console.error("GET /api/guru/ujian error:", error);
        return NextResponse.json(
            { success: false, message: "Gagal memuat ujian" },
            { status: 500 }
        );
    }
}
