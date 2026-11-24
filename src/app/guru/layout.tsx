import MainLayout from "@/src/components/layouts/MainLayout";
import GuruSessionProvider from "@/src/components/guru/GuruSessionProvider";
import { getGuruProfile } from "@/src/lib/session";

export default async function GuruLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const profile = await getGuruProfile();

    return (
        <MainLayout role="Guru">
            <GuruSessionProvider profile={profile}>
                {children}
            </GuruSessionProvider>
        </MainLayout>
    );
}