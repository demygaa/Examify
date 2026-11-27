import DashboardTableShell from "@/src/components/guru/dashboard/DashboardTableShell";
import UjianRow from "@/src/components/guru/dashboard/Ujianjadwal";
import type { UjianKartuData } from "@/src/lib/ujian-types";

type TabelUjianProps = {
    ujian: UjianKartuData[];
};

const headerClass = "px-3 py-3 font-semibold";

export default function TabelUjian({ ujian }: TabelUjianProps) {
    return (
        <DashboardTableShell
            href="/guru/ujian"
            linkLabel="Lihat Semua Ujian"
            title="Jadwal Ujian"
        >
            <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                    <tr className="border-b border-slate-300 bg-slate-50 text-[11px]">
                        <th className={headerClass}>NAMA UJIAN</th>
                        <th className={headerClass}>KELAS</th>
                        <th className={headerClass}>TANGGAL</th>
                        <th className={headerClass}>DURASI</th>
                        <th className={`${headerClass} text-center`}>STATUS</th>
                    </tr>
                </thead>
                <tbody>
                    {ujian.length > 0 ? (
                        ujian.map((item) => (
                            <UjianRow key={item.id} ujian={item} />
                        ))
                    ) : (
                        <tr>
                            <td
                                className="px-3 py-8 text-center text-sm text-slate-500"
                                colSpan={5}
                            >
                                Belum ada ujian terjadwal.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </DashboardTableShell>
    );
}
