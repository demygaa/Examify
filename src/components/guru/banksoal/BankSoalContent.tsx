"use client";

import { useMemo, useState } from "react";
import BankSoalFilter, {
    type SortOrder,
    type StatusFilter,
} from "@/src/components/guru/banksoal/BankSoalFilter";
import BankSoalList, {
    type BankSoalItem,
} from "@/src/components/guru/banksoal/BankSoalList";

type BankSoalContentProps = {
    items: BankSoalItem[];
    mapelOptions: string[];
};

export default function BankSoalContent({
    items,
    mapelOptions,
}: BankSoalContentProps) {
    const [query, setQuery] = useState("");
    const [selectedMapel, setSelectedMapel] = useState("all");
    const [selectedStatus, setSelectedStatus] = useState<StatusFilter>("all");
    const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
    const [page, setPage] = useState(1);

    const filteredItems = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase();

        const result = items.filter((item) => {
            const matchesMapel =
                selectedMapel === "all" || item.mapel === selectedMapel;

            const matchesStatus =
                selectedStatus === "all" || item.status === selectedStatus;

            const matchesQuery =
                normalizedQuery.length === 0 ||
                [item.judul, item.mapel, item.soal, item.deskripsi ?? ""].some(
                    (value) => value.toLowerCase().includes(normalizedQuery)
                );

            return matchesMapel && matchesStatus && matchesQuery;
        });

        return result.sort((a, b) => {
            const aTime = Date.parse(a.recent) || 0;
            const bTime = Date.parse(b.recent) || 0;

            return sortOrder === "newest" ? bTime - aTime : aTime - bTime;
        });
    }, [items, query, selectedMapel, selectedStatus, sortOrder]);

    const handleQueryChange = (value: string) => {
        setQuery(value);
        setPage(1);
    };

    const handleMapelChange = (value: string) => {
        setSelectedMapel(value);
        setPage(1);
    };

    const handleStatusChange = (value: StatusFilter) => {
        setSelectedStatus(value);
        setPage(1);
    };

    const handleSortOrderChange = (value: SortOrder) => {
        setSortOrder(value);
        setPage(1);
    };

    return (
        <div className="flex flex-col gap-5">
            <BankSoalFilter
                query={query}
                onQueryChange={handleQueryChange}
                selectedMapel={selectedMapel}
                onMapelChange={handleMapelChange}
                mapelOptions={mapelOptions}
                selectedStatus={selectedStatus}
                onStatusChange={handleStatusChange}
                sortOrder={sortOrder}
                onSortOrderChange={handleSortOrderChange}
            />

            <BankSoalList
                items={filteredItems}
                page={page}
                onPageChange={setPage}
            />
        </div>
    );
}
