import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import HeaderAdmmin from "@/src/components/admin/HeaderAdmin";
import KelasDetailClient from "@/src/components/admin/kelas/KelasDetailClient";
import { getKelasDetailData } from "@/src/lib/kelas-detail";

type PageProps = {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ tahunAjaranId?: string | string[] }>;
};

export default async function KelasDetailPage({
    params,
    searchParams,
}: PageProps) {
    const { id } = await params;
    const query = await searchParams;
    const tahunAjaranId = Array.isArray(query.tahunAjaranId)
        ? query.tahunAjaranId[0]
        : query.tahunAjaranId;

    const data = await getKelasDetailData(id, tahunAjaranId);

    if (!data) {
        notFound();
    }

    return (
        <div className="w-full min-w-0">
            <Link
                href="/admin/masterdata"
                className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700"
            >
                <ArrowLeft size={16} />
                Kembali ke Master Data
            </Link>

            <HeaderAdmmin
                title={`Detail ${data.kelas.kodeKelas}`}
                sec={`${data.kelas.tingkat} ${data.kelas.jurusanNama}`}
            />

            <div className="mt-[20px]">
                <KelasDetailClient initial={data} />
            </div>
        </div>
    );
}
