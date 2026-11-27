import { formatJam, formatTanggal } from "@/src/lib/monitoring";
import type { UjianKartuData } from "@/src/lib/ujian-types";

type UjianRowProps = {
    ujian: UjianKartuData;
};

export default function UjianRow({ ujian }: UjianRowProps) {
    const {
        judul,
        mapel,
        kelas,
        mulaiAt,
        selesaiAt,
        durasiMenit,
        status,
    } = ujian;

    const jadwal = mulaiAt
        ? `${formatTanggal(mulaiAt)} ${formatJam(mulaiAt)}`
        : "-";
    const jamSelesai = selesaiAt ? ` - ${formatJam(selesaiAt)}` : "";
    const sedangBerlangsung = status === "BERLANGSUNG";

    return (
        <tr className="border-b border-slate-200 text-slate-700 transition-colors last:border-0 hover:bg-slate-50">
            <td className="px-3 py-3">
                <p className="font-medium text-slate-800">{judul}</p>
                <p className="mt-0.5 text-xs text-slate-500">{mapel}</p>
            </td>
            <td className="px-3 py-3 text-slate-600">{kelas}</td>
            <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                {jadwal}
                {jamSelesai}
            </td>
            <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                {durasiMenit} menit
            </td>
            <td className="px-3 py-3 text-center">
                <span
                    className={`inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${
                        sedangBerlangsung
                            ? "bg-blue-100 text-blue-700"
                            : "bg-slate-100 text-slate-600"
                    }`}
                >
                    {sedangBerlangsung ? "Berlangsung" : "Siap"}
                </span>
            </td>
        </tr>
    );
}
