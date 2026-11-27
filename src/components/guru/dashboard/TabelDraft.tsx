import DashboardTableShell from "@/src/components/guru/dashboard/DashboardTableShell";
import DraftSoalDashboard from "@/src/components/guru/dashboard/DraftSoal";
import type { DashboardDraftItem } from "@/src/lib/ujian-types";

type TabelDraftProps = {
    draft: DashboardDraftItem[];
};

const headerClass = "px-3 py-3 font-semibold";

export default function TabelDraft({ draft }: TabelDraftProps) {
    return (
        <DashboardTableShell
            className="mt-4 sm:mt-[20px]"
            href="/guru/banksoal"
            linkLabel="Lihat Semua Draft"
            title="Draft Soal"
        >
            <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                    <tr className="border-b border-slate-300 bg-slate-50 text-[11px]">
                        <th className={headerClass}>JUDUL DRAFT</th>
                        <th className={headerClass}>MAPEL</th>
                        <th className={headerClass}>SOAL</th>
                        <th className={headerClass}>TERAKHIR DIUBAH</th>
                        <th className={`${headerClass} text-center`}>AKSI</th>
                    </tr>
                </thead>
                <tbody>
                    {draft.length > 0 ? (
                        draft.map((item) => (
                            <DraftSoalDashboard key={item.id} draft={item} />
                        ))
                    ) : (
                        <tr>
                            <td
                                className="px-3 py-8 text-center text-sm text-slate-500"
                                colSpan={5}
                            >
                                Belum ada draft soal.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </DashboardTableShell>
    );
}
