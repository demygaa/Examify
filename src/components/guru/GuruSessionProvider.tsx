"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { GuruProfile } from "@/src/lib/session";

const GuruSessionContext = createContext<GuruProfile | null>(null);

export default function GuruSessionProvider({
    profile,
    children,
}: {
    profile: GuruProfile | null;
    children: ReactNode;
}) {
    return (
        <GuruSessionContext.Provider value={profile}>
            {children}
        </GuruSessionContext.Provider>
    );
}

export function useGuruSession() {
    return useContext(GuruSessionContext);
}
