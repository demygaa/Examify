import Link from "next/link";
import { Eye } from "lucide-react";
import { formatWaktuRelatif } from "@/src/lib/format";
import type { DashboardDraftItem } from "@/src/lib/ujian-types";

type DraftSoalDashboardProps = {
    draft: DashboardDraftItem;
};

export default function DraftSoalDashboard({ draft }: DraftSoalDashboardProps) {
    const { id, judul, mapel, jumlahSoal, updatedAt } = draft;

    return (
        <tr className="border-b border-slate-200 text-slate-700 transition-colors last:border-0 hover:bg-slate-50">
            <td className="px-3 py-3 font-medium text-slate-800">{judul}</td>
            <td className="px-3 py-3 text-slate-600">{mapel}</td>
            <td className="px-3 py-3 text-slate-600">{jumlahSoal} soal</td>
            <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                {formatWaktuRelatif(updatedAt)}
            </td>
            <td className="px-3 py-3 text-center">
                <Link
                    aria-label={`Pertinjau ${judul}`}
                    className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"
                    href={`/guru/banksoal/${id}`}
                >
                    <Eye size={16} />
                    Pertinjau
                </Link>
            </td>
        </tr>
    );
}
