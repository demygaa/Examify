import { Workbook, type Row } from "exceljs";
import { formatJam, formatTanggal } from "@/src/lib/monitoring";
import { formatAngka } from "@/src/lib/riwayat-ujian";
import { KKM_NILAI, type DetailRiwayatUjian } from "@/src/lib/ujian-types";

function formatWaktu(value: Date | string | null) {
    if (!value) return "-";
    return `${formatTanggal(value)} ${formatJam(value)}`;
}

function labelAlasan(alasan: DetailRiwayatUjian["peserta"][number]["alasanSelesai"]) {
    if (alasan === "SUBMIT_SISWA") return "Submit siswa";
    if (alasan === "WAKTU_HABIS") return "Waktu habis";
    if (alasan === "DITUTUP_GURU") return "Ditutup guru";
    if (alasan === "LANGGAR_ATURAN") return "Langgar aturan";
    return "-";
}

function labelKoreksi(status: DetailRiwayatUjian["peserta"][number]["statusKoreksi"]) {
    if (status === "BELUM") return "Belum koreksi";
    if (status === "DIKOREKSI_AI") return "Dikoreksi AI";
    if (status === "DIVERIFIKASI_GURU") return "Diverifikasi guru";
    return "Otomatis";
}

function styleHeader(row: Row) {
    row.font = { bold: true, color: { argb: "FFFFFFFF" } };
    row.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1D4ED8" },
    };
    row.alignment = { vertical: "middle", horizontal: "center" };
}

export async function buatExcelHasilUjian(data: DetailRiwayatUjian): Promise<Buffer> {
    const workbook = new Workbook();
    workbook.creator = "Examify";
    workbook.created = new Date();

    const ringkasan = workbook.addWorksheet("Ringkasan", {
        views: [{ showGridLines: false }],
    });
    ringkasan.columns = [
        { header: "Informasi", key: "informasi", width: 32 },
        { header: "Nilai", key: "nilai", width: 70 },
    ];
    styleHeader(ringkasan.getRow(1));

    const { ujian, statistik } = data;
    const barisRingkasan: [string, string][] = [
        ["Judul ujian", ujian.judul],
        ["Mata pelajaran", ujian.mapel],
        ["Kelas", ujian.kelas.join(", ")],
        ["Tahun ajaran", ujian.tahun],
        ["Semester", ujian.semester],
        ["Pembuat", ujian.pembuat],
        ["Jadwal", `${formatWaktu(ujian.mulaiAt)} s.d. ${formatWaktu(ujian.selesaiAt)}`],
        ["Jumlah soal", String(ujian.jumlahSoal)],
        ["Durasi ujian", `${ujian.durasiMenit} menit`],
        ["Jumlah peserta", String(statistik.jumlahPeserta)],
        ["Rata-rata nilai", formatAngka(statistik.rataRata)],
        ["Nilai tertinggi", formatAngka(statistik.tertinggi)],
        ["Nilai terendah", formatAngka(statistik.terendah)],
        ["Lulus", `${statistik.lulus} (${formatAngka(statistik.persentaseLulus)}%)`],
        ["KKM", String(KKM_NILAI)],
        ["Belum koreksi", String(statistik.menungguKoreksi)],
        ["Rata-rata durasi", `${formatAngka(statistik.rataRataDurasiMenit)} menit`],
        ["Dicetak", formatWaktu(new Date())],
    ];

    for (const [informasi, nilai] of barisRingkasan) {
        const row = ringkasan.addRow({ informasi, nilai });
        row.getCell("informasi").font = { bold: true };
        row.alignment = { vertical: "middle" };
    }

    const peserta = workbook.addWorksheet("Peserta", {
        views: [{ state: "frozen", ySplit: 1 }],
    });
    peserta.columns = [
        { header: "No", key: "no", width: 6 },
        { header: "NIS", key: "nis", width: 18 },
        { header: "Nama", key: "nama", width: 30 },
        { header: "Skor Mentah", key: "skorMentah", width: 14 },
        { header: "Skor Maksimum", key: "skorMaksimum", width: 16 },
        { header: "Nilai", key: "nilai", width: 10 },
        { header: "Status", key: "status", width: 14 },
        { header: "Koreksi", key: "koreksi", width: 20 },
        { header: "Alasan Selesai", key: "alasan", width: 18 },
        { header: "Mulai", key: "mulai", width: 22 },
        { header: "Selesai", key: "selesai", width: 22 },
        { header: "Durasi (menit)", key: "durasi", width: 16 },
    ];
    styleHeader(peserta.getRow(1));

    data.peserta.forEach((item, index) => {
        const row = peserta.addRow({
            no: index + 1,
            nis: item.nis ?? "-",
            nama: item.nama,
            skorMentah: item.skorMentah,
            skorMaksimum: item.skorMaksimum,
            nilai: item.nilai,
            status: item.lulus ? "Lulus" : "Tidak lulus",
            koreksi: labelKoreksi(item.statusKoreksi),
            alasan: labelAlasan(item.alasanSelesai),
            mulai: formatWaktu(item.mulaiAt),
            selesai: formatWaktu(item.selesaiAt),
            durasi: item.durasiMenit,
        });

        row.alignment = { vertical: "middle" };
        row.getCell("nilai").font = {
            bold: true,
            color: { argb: item.lulus ? "FF15803D" : "FFB91C1C" },
        };
    });

    if (data.peserta.length === 0) {
        peserta.addRow({ nama: "Belum ada peserta yang menyelesaikan ujian ini." });
    }

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
}
