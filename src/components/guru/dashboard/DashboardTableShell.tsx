import Link from "next/link";
import type { ReactNode } from "react";

type DashboardTableShellProps = {
    title: string;
    href: string;
    linkLabel: string;
    className?: string;
    children: ReactNode;
};

export default function DashboardTableShell({
    title,
    href,
    linkLabel,
    className = "",
    children,
}: DashboardTableShellProps) {
    return (
        <div
            className={`min-w-0 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm ${className}`}
        >
            <div className="flex flex-col gap-2 border-b border-slate-200 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                <p className="text-lg font-semibold text-black sm:text-xl">{title}</p>
                <Link
                    className="self-start text-sm font-semibold text-blue-700 hover:underline sm:self-auto"
                    href={href}
                >
                    {linkLabel}
                </Link>
            </div>

            <div className="overflow-x-auto">{children}</div>
        </div>
    );
}
