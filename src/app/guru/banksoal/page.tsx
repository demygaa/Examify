import CardLibrary from "@/src/components/guru/banksoal/Card";
import BankSoalContent from "@/src/components/guru/banksoal/BankSoalContent";
import type { BankSoalItem } from "@/src/components/guru/banksoal/BankSoalList";
import Link from "next/link";
import HeaderGuru from "@/src/components/guru/HeaderGuru";
import { Archive, CheckCircle2, ListPlus } from "lucide-react";
import FastResume from "@/src/components/guru/banksoal/Resume";
import LastActivity from "@/src/components/guru/banksoal/LastActivity";
import { STATUS_BANK_SOAL_LABEL } from "@/src/lib/bank-soal";
import { prisma } from "@/src/lib/prisma";
import { getGuruProfile } from "@/src/lib/session";
import { jalankanTransisiUjianOtomatis } from "@/src/lib/status-ujian";

export default async function BankSoalPage() {
    const profile = await getGuruProfile();

    if (profile) {
        await jalankanTransisiUjianOtomatis(profile.karyawanId);
    }

    const guruMapel = profile?.mapel.map((item) => item.nama) ?? [];

    const data = profile
        ? await prisma.bankSoal.findMany({
              where: {
                  pembuatId: profile.karyawanId,
                  deletedAt: null,
              },
              include: {
                  mapel: true,
                  _count: { select: { soal: true } },
              },
              orderBy: { updatedAt: "desc" },
          })
        : [];

    const activities = profile
        ? await prisma.aktivitasLog.findMany({
              where: { userId: profile.karyawanId },
              orderBy: { createdAt: "desc" },
              take: 10,
          })
        : [];

    const items: BankSoalItem[] = data.map((item) => ({
        id: item.id,
        mapel: item.mapel.nama,
        judul: item.judul,
        deskripsi: item.deskripsi,
        status: item.status,
        statusLabel: STATUS_BANK_SOAL_LABEL[item.status],
        jumlahSoal: item._count.soal,
        soal: item.deskripsi ?? "",
        value: String(item._count.soal),
        recent: item.updatedAt.toISOString(),
    }));

    const totalBankSoal = items.length;
    const draftCount = items.filter((item) => item.status === "DRAFT").length;
    const siapCount = items.filter(
        (item) => item.status === "SIAP" || item.status === "TERJADWAL"
    ).length;

    return (
        <div>
            <HeaderGuru
                title="Bank Soal"
                description="Kelola seluruh soal yang telah Anda buat untuk evaluasi pembelajaran."
            />

            <div className="flex justify-end mt-[20px] mb-[20px]">
                <Link
                    href="/guru/banksoal/createsoal"
                    className="px-3 py-2 bg-blue-700 text-center font-semibold rounded-xl text-white"
                >
                    Tambah Ujian
                </Link>
            </div>

            <div className="flex flex-row gap-[20px]">
                <div className="mt-[20px] flex-1 flex flex-col gap-[20px]">
                    <div className="flex-row flex flex-1 gap-[20px]">
                        <CardLibrary
                            icon={Archive}
                            title="Total Bank Soal"
                            value={String(totalBankSoal)}
                            style={{
                                backgroundColor: "rgba(0 ,74, 198, 0.1)",
                                color: "#004AC6",
                            }}
                        />
                        <CardLibrary
                            icon={ListPlus}
                            title="Draft Soal"
                            value={String(draftCount)}
                            style={{
                                backgroundColor: "rgba(80, 95, 118, 0.1)",
                                color: "rgb(80, 95, 118)",
                            }}
                        />
                        <CardLibrary
                            icon={CheckCircle2}
                            title="Siap"
                            value={String(siapCount)}
                            style={{
                                backgroundColor: "rgba(148, 55, 0, 0.2)",
                                color: "rgb(148, 55, 0)",
                            }}
                        />
                    </div>

                    <BankSoalContent
                        items={items}
                        mapelOptions={guruMapel}
                    />
                </div>

                <div className="hidden lg:block w-[300px] shrink-0 ml-[20px] sticky top-[20px]">
                    <FastResume
                        peserta="0"
                        totalExam={String(totalBankSoal)}
                        activeExam={items[0]?.judul ?? "-"}
                    />

                    <LastActivity items={activities} />
                </div>
            </div>
        </div>
    );
}
