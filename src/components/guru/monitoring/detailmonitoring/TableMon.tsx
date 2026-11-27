type TableMonProps = {
    id: string;
    nama: string;
    nomor: string;
    progres: string;
    waktu: string;
    status: "Aktif" | "Selesai" | "Offline";
    skor: string;
};

type DataPeserta = {
    data: TableMonProps[];
};

export default function TableMon({ data }: DataPeserta) {
    if (data.length === 0) {
        return (
            <div className="p-8 text-center text-sm text-slate-500">
                Belum ada peserta yang masuk ke ujian ini.
            </div>
        );
    }

    return (
        <div>
            <table className="w-full min-w-[620px] table-auto">
                <colgroup>
                    <col className="w-[30%]" />
                    <col className="w-[15%]" />
                    <col className="w-[20%]" />
                    <col className="w-[20%]" />
                    <col className="w-[15%]" />
                </colgroup>
                <thead className="bg-slate-50">
                    <tr className="border-b border-slate-300 text-slate-600">
                        <th
                            scope="col"
                            className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide"
                        >
                            Nama Peserta
                        </th>
                        <th
                            scope="col"
                            className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide"
                        >
                            Progres
                        </th>
                        <th
                            scope="col"
                            className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide"
                        >
                            Sisa Waktu
                        </th>
                        <th
                            scope="col"
                            className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide"
                        >
                            Status
                        </th>
                        <th
                            scope="col"
                            className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide"
                        >
                            Skor
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((peserta) => {
                        const statusP =
                            peserta.status === "Aktif"
                                ? "bg-blue-100 px-2 py-1 text-blue-700"
                                : peserta.status === "Selesai"
                                  ? "bg-green-100 px-2 py-1 text-green-700"
                                  : "bg-red-100 px-2 py-1 text-red-700";

                        return (
                            <tr
                                className="text-black hover:bg-slate-100"
                                key={peserta.id}
                            >
                                <td className="px-4 py-3">
                                    <p className="font-semibold text-[15px]">
                                        {peserta.nama}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        {peserta.nomor || "-"}
                                    </p>
                                </td>
                                <td className="px-4 py-3 text-center font-semibold text-slate-600">
                                    {peserta.progres}
                                </td>
                                <td className="px-4 py-3 text-center font-semibold text-slate-600">
                                    {peserta.waktu}
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <div
                                        className={`mx-auto w-fit rounded-full font-semibold text-[15px] ${statusP}`}
                                    >
                                        {peserta.status}
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-center font-semibold text-slate-800">
                                    {peserta.skor}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
