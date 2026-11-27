import type {
    AlasanSelesai,
    JenisPelanggaran,
    StatusPeserta,
} from "@/src/generated/prisma/enums";

export const MONITORING_POLL_MS = 5000;
export const HEARTBEAT_INTERVAL_MS = 15000;
export const HEARTBEAT_MIN_INTERVAL_MS = 10000;
export const ONLINE_THRESHOLD_MS = 30000;
export const AKTIVITAS_MONITOR_TAMPIL = 10;

export type StatusMonitor = "Aktif" | "Selesai" | "Offline";
export type IkonPelanggaran = "tab" | "fullscreen" | "lainnya";

export type MonitoringRingkasan = {
    ujianAktif: number;
    totalPeserta: number;
    sedangMengerjakan: number;
    siswaSelesai: number;
};

export type MonitoringUjianKartu = {
    id: string;
    judul: string;
    mapel: string;
    kelas: string;
    jumlahSoal: number;
    durasiMenit: number;
    tanggal: string;
    progress: number;
    mengerjakan: number;
    selesai: number;
    belumMasuk: number;
    status: "BERLANGSUNG" | "SELESAI";
};

export type MonitoringListData = {
    ringkasan: MonitoringRingkasan;
    ujian: MonitoringUjianKartu[];
    serverTime: string;
};

export type MonitoringPeserta = {
    id: string;
    nama: string;
    nomor: string;
    progres: string;
    waktu: string;
    status: StatusMonitor;
    skor: string;
    terakhirAktifAt: string | null;
    alasanSelesai: AlasanSelesai | null;
};

export type MonitoringAktivitas = {
    id: string;
    title: string;
    icon: IkonPelanggaran;
    waktu: string;
};

export type MonitoringDetailData = {
    ujian: {
        id: string;
        judul: string;
        kelas: string;
        jumlahSoal: number;
        durasiMenit: number;
        status: "BERLANGSUNG" | "SELESAI";
        mulaiAt: string | null;
        selesaiAt: string | null;
        deadline: string | null;
    };
    statistik: {
        totalPeserta: number;
        sedangMengerjakan: number;
        totalSelesai: number;
        belumMasuk: number;
    };
    peserta: MonitoringPeserta[];
    aktivitas: MonitoringAktivitas[];
    serverTime: string;
};

export function statusMonitor(
    peserta: {
        status: StatusPeserta;
        terakhirAktifAt: Date | string | null;
    },
    sekarang: number = Date.now()
): StatusMonitor {
    if (peserta.status === "SELESAI") return "Selesai";
    if (peserta.status === "BELUM_MULAI") return "Offline";
    if (!peserta.terakhirAktifAt) return "Offline";

    const aktifAt =
        typeof peserta.terakhirAktifAt === "string"
            ? new Date(peserta.terakhirAktifAt).getTime()
            : peserta.terakhirAktifAt.getTime();

    if (!Number.isFinite(aktifAt)) return "Offline";
    return sekarang - aktifAt <= ONLINE_THRESHOLD_MS ? "Aktif" : "Offline";
}

export function formatDurasi(menit: number) {
    return `${menit} Menit`;
}

export function formatTanggal(value: Date | string | null) {
    if (!value) return "-";
    const tanggal = typeof value === "string" ? new Date(value) : value;
    if (Number.isNaN(tanggal.getTime())) return "-";

    return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Jakarta",
    }).format(tanggal);
}

export function formatJam(value: Date | string | null) {
    if (!value) return "-";
    const tanggal = typeof value === "string" ? new Date(value) : value;
    if (Number.isNaN(tanggal.getTime())) return "-";

    return new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
    }).format(tanggal);
}

export function formatSisaWaktu(
    deadline: Date | string | null,
    sekarang: number = Date.now()
) {
    if (!deadline) return "-";
    const batas =
        typeof deadline === "string" ? new Date(deadline).getTime() : deadline.getTime();
    if (!Number.isFinite(batas)) return "-";

    const sisaDetik = Math.max(0, Math.floor((batas - sekarang) / 1000));
    const jam = Math.floor(sisaDetik / 3600);
    const menit = Math.floor((sisaDetik % 3600) / 60);
    const detik = sisaDetik % 60;

    return [jam, menit, detik]
        .map((nilai) => String(nilai).padStart(2, "0"))
        .join(":");
}

export function persentase(terjawab: number, total: number) {
    if (total <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round((terjawab / total) * 100)));
}

export function ikonPelanggaran(jenis: JenisPelanggaran): IkonPelanggaran {
    if (jenis === "PINDAH_TAB") return "tab";
    if (jenis === "KELUAR_FULLSCREEN") return "fullscreen";
    return "lainnya";
}

export function judulPelanggaran(jenis: JenisPelanggaran, nama: string) {
    const namaSiswa = nama || "Siswa";
    if (jenis === "PINDAH_TAB") return `${namaSiswa} berpindah tab browser`;
    if (jenis === "KELUAR_FULLSCREEN") return `${namaSiswa} keluar dari fullscreen`;
    return `${namaSiswa}: pelanggaran lain`;
}
