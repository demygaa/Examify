import { cookies } from "next/headers";
import { prisma } from "@/src/lib/prisma";
import { verifyToken, TOKEN_NAME, type Role } from "@/src/lib/auth";

export type SessionUser = {
    userId: string;
    username: string;
    role: Role;
};

/**
 * Ambil user dari cookie token. Mengembalikan null jika tidak ada token,
 * token tidak valid, atau user sudah tidak ada.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get(TOKEN_NAME)?.value;

        if (!token) {
            return null;
        }

        const payload = verifyToken(token);

        const user = await prisma.user.findUnique({
            where: { id: payload.userId },
            select: { id: true, username: true, role: true },
        });

        if (!user) {
            return null;
        }

        return {
            userId: user.id,
            username: user.username,
            role: user.role as Role,
        };
    } catch {
        return null;
    }
}

/** Ambil user hanya jika role-nya ADMIN. */
export async function getAdminUser(): Promise<SessionUser | null> {
    const user = await getCurrentUser();
    return user && user.role === "ADMIN" ? user : null;
}

export type GuruProfile = {
    karyawanId: string;
    username: string;
    nama: string;
    nip: string | null;
    prodi: string;
    mapel: { id: string; kode: string; nama: string }[];
    waliKelas: { id: string; kodeKelas: string }[];
    tahunAjaran: { id: string; nama: string } | null;
};

export async function getGuruProfile(): Promise<GuruProfile | null> {
    const user = await getCurrentUser();

    if (!user || user.role !== "GURU") {
        return null;
    }

    const [karyawan, tahunAjaran] = await Promise.all([
        prisma.karyawan.findUnique({
            where: { userId: user.userId },
            include: {
                mapel: {
                    where: { tahunAjaran: { isActive: true } },
                    include: { mapel: true },
                },
                waliKelas: {
                    where: { tahunAjaran: { isActive: true } },
                    include: { kelas: true },
                },
            },
        }),
        prisma.tahunAjaran.findFirst({ where: { isActive: true } }),
    ]);

    if (!karyawan) {
        return null;
    }

    const mapel = karyawan.mapel.map((item) => ({
        id: item.mapel.id,
        kode: item.mapel.kode,
        nama: item.mapel.nama,
    }));

    return {
        karyawanId: karyawan.id,
        username: user.username,
        nama: karyawan.nama,
        nip: karyawan.nip,
        prodi: mapel.map((item) => item.nama).join(", "),
        mapel,
        waliKelas: karyawan.waliKelas.map((item) => ({
            id: item.kelasId,
            kodeKelas: item.kelas.kodeKelas,
        })),
        tahunAjaran: tahunAjaran
            ? { id: tahunAjaran.id, nama: tahunAjaran.nama }
            : null,
    };
}

export type SiswaProfile = {
    siswaId: string;
    userId: string;
    username: string;
    nis: string;
    nama: string;
    status: "AKTIF" | "LULUS" | "PINDAH" | "KELUAR";
    kelasIds: string[];
    kelasNama: string | null;
    tahunAjaranId: string | null;
    tahunAjaranNama: string | null;
};

export async function getSiswaProfile(): Promise<SiswaProfile | null> {
    const user = await getCurrentUser();

    if (!user || user.role !== "SISWA") {
        return null;
    }

    const [siswa, tahunAjaran] = await Promise.all([
        prisma.siswa.findUnique({
            where: { userId: user.userId },
            include: {
                riwayatKelas: {
                    where: { tahunAjaran: { isActive: true } },
                    include: { kelas: true },
                },
            },
        }),
        prisma.tahunAjaran.findFirst({ where: { isActive: true } }),
    ]);

    if (!siswa) {
        return null;
    }

    const kodeKelas = siswa.riwayatKelas[0]?.kelas.kodeKelas;

    return {
        siswaId: siswa.id,
        userId: user.userId,
        username: user.username,
        nis: siswa.nis,
        nama: siswa.nama,
        status: siswa.status,
        kelasIds: siswa.riwayatKelas.map((item) => item.kelasId),
        kelasNama: kodeKelas ? kodeKelas.replace(/-/g, " ") : null,
        tahunAjaranId: tahunAjaran?.id ?? null,
        tahunAjaranNama: tahunAjaran?.nama ?? null,
    };
}
