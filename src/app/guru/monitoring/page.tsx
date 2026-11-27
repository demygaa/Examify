import { redirect } from "next/navigation";
import HeaderGuru from "@/src/components/guru/HeaderGuru";
import MonitoringLive from "@/src/components/guru/monitoring/MonitoringLive";
import { getMonitoringListData } from "@/src/lib/monitoring-server";
import { getGuruProfile } from "@/src/lib/session";

export default async function MonitoringPage() {
    const profile = await getGuruProfile();

    if (!profile) {
        redirect("/");
    }

    const initialData = await getMonitoringListData(profile.karyawanId);

    return (
        <div>
            <HeaderGuru
                title="Monitoring Ujian"
                description="Pilih ujian yang sedang berlangsung untuk melihat aktivitas peserta secara real-time."
            />
            <MonitoringLive initialData={initialData} />
        </div>
    );
}
