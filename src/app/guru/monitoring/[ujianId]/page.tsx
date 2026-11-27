import { notFound, redirect } from "next/navigation";
import MonitoringDetailLive from "@/src/components/guru/monitoring/detailmonitoring/MonitoringDetailLive";
import { getMonitoringDetailData } from "@/src/lib/monitoring-server";
import { getGuruProfile } from "@/src/lib/session";

type Props = {
    params: Promise<{
        ujianId: string;
    }>;
};

export default async function MonitoringDetail({ params }: Props) {
    const profile = await getGuruProfile();

    if (!profile) {
        redirect("/");
    }

    const { ujianId } = await params;
    const initialData = await getMonitoringDetailData(
        profile.karyawanId,
        ujianId
    );

    if (!initialData) {
        notFound();
    }

    return (
        <MonitoringDetailLive ujianId={ujianId} initialData={initialData} />
    );
}
