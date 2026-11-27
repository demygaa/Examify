import StatisticCard from "@/src/components/siswa/dashboard/StatisticCard";
import TabelNotDone from "@/src/components/siswa/history/notdone/ExamNotDone";
import NotDoneHeader from "@/src/components/siswa/history/notdone/NotDoneHeader";
import { Notebook, Timer } from "lucide-react";
import { getUjianBelumDikerjakanSiswa } from "@/src/lib/notdone-siswa-server";
import { getSiswaProfile } from "@/src/lib/session";

export default async function PageNotDone() {
    const profile = await getSiswaProfile();
    const ujianBelum = await getUjianBelumDikerjakanSiswa(profile);

    return (
        <div>
            <NotDoneHeader
                nama={profile?.nama ?? "Siswa"}
                kelas={profile?.kelasNama ?? null}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 lg:gap-[30px] mb-6 lg:mb-[30px]">
                <StatisticCard
                    title="Total belum dikerjakan"
                    value={ujianBelum.total}
                    icon={Notebook}
                />
                <StatisticCard
                    title="Mendekati Deadline"
                    value={ujianBelum.mendekatiDeadline}
                    icon={Timer}
                    className="text-[#BA1A1A] bg-[#FFDAD6]"
                />
            </div>


            <TabelNotDone items={ujianBelum.items} />
        </div>
    );
}