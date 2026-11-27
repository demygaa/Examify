import PDFDocument from "pdfkit";
import { formatJam, formatTanggal } from "@/src/lib/monitoring";
import { formatAngka } from "@/src/lib/riwayat-ujian";
import { KKM_NILAI, type DetailRiwayatUjian } from "@/src/lib/ujian-types";

const MARGIN = 48;
const LEBAR_HALAMAN = 499;
const BATAS_BAWAH = 740;
const LEBAR_KOLOM = [26, 125, 60, 50, 62, 96, 80];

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
    if (status === "DIKOREKSI_AI") return "AI";
    if (status === "DIVERIFIKASI_GURU") return "Guru";
    return "Otomatis";
}

export function buatPdfHasilUjian(data: DetailRiwayatUjian): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            size: "A4",
            margin: MARGIN,
            info: {
                Title: `Hasil Ujian - ${data.ujian.judul}`,
                Author: "Examify",
            },
        });
        const potongan: Buffer[] = [];

        doc.on("data", (chunk: Uint8Array) => potongan.push(Buffer.from(chunk)));
        doc.on("end", () => resolve(Buffer.concat(potongan)));
        doc.on("error", reject);

        const xAwal = MARGIN;
        let y = MARGIN;

        const tulisHeaderTabel = () => {
            const judulKolom = [
                "No",
                "Nama / NIS",
                "Skor",
                "Nilai",
                "Status",
                "Alasan",
                "Selesai",
            ];
            let x = xAwal;

            doc.font("Helvetica-Bold").fontSize(8).fillColor("#0f172a");
            judulKolom.forEach((judul, index) => {
                doc.text(judul, x + 3, y, {
                    width: LEBAR_KOLOM[index] - 6,
                    align: index === 0 ? "center" : "left",
                });
                x += LEBAR_KOLOM[index];
            });

            y += 18;
            doc.moveTo(xAwal, y)
                .lineTo(xAwal + LEBAR_HALAMAN, y)
                .strokeColor("#94a3b8")
                .stroke();
            y += 5;
        };

        doc.font("Helvetica-Bold")
            .fontSize(18)
            .fillColor("#0f172a")
            .text("LAPORAN HASIL UJIAN", xAwal, y, {
                width: LEBAR_HALAMAN,
                align: "center",
            });

        y = doc.y + 12;

        const identitas = [
            `Judul Ujian: ${data.ujian.judul}`,
            `Mapel: ${data.ujian.mapel}   |   Kelas: ${data.ujian.kelas.join(", ")}`,
            `Tahun Ajaran: ${data.ujian.tahun}   |   Semester: ${data.ujian.semester}`,
            `Jadwal: ${formatWaktu(data.ujian.mulaiAt)} s.d. ${formatWaktu(data.ujian.selesaiAt)}`,
            `Pembuat: ${data.ujian.pembuat}   |   Jumlah Soal: ${data.ujian.jumlahSoal}`,
            `Dicetak: ${formatWaktu(new Date())}`,
        ];

        doc.font("Helvetica").fontSize(10).fillColor("#475569");
        for (const baris of identitas) {
            doc.text(baris, xAwal, y, { width: LEBAR_HALAMAN });
            y = doc.y + 3;
        }

        y = doc.y + 12;
        const statistik = data.statistik;
        const ringkasan = [
            `Peserta: ${statistik.jumlahPeserta}`,
            `Rata-rata: ${formatAngka(statistik.rataRata)}`,
            `Tertinggi: ${formatAngka(statistik.tertinggi)}`,
            `Terendah: ${formatAngka(statistik.terendah)}`,
            `Lulus (≥${KKM_NILAI}): ${statistik.lulus} (${formatAngka(statistik.persentaseLulus)}%)`,
            `Belum Koreksi: ${statistik.menungguKoreksi}`,
        ];

        doc.font("Helvetica-Bold").fontSize(10).fillColor("#0f172a");
        ringkasan.forEach((baris, index) => {
            const kolom = index % 3;
            const barisKe = Math.floor(index / 3);
            doc.text(
                baris,
                xAwal + kolom * (LEBAR_HALAMAN / 3),
                y + barisKe * 16,
                { width: LEBAR_HALAMAN / 3 - 8 }
            );
        });

        y += 44;
        tulisHeaderTabel();

        if (data.peserta.length === 0) {
            doc.font("Helvetica")
                .fontSize(10)
                .fillColor("#64748b")
                .text("Belum ada peserta yang menyelesaikan ujian ini.", xAwal, y + 8, {
                    width: LEBAR_HALAMAN,
                    align: "center",
                });
        } else {
            for (const [index, peserta] of data.peserta.entries()) {
                const nama = peserta.nis
                    ? `${peserta.nama}\n${peserta.nis}`
                    : peserta.nama;
                const status = `${peserta.lulus ? "Lulus" : "Tidak lulus"}\n${labelKoreksi(peserta.statusKoreksi)}`;
                const sel = [
                    String(index + 1),
                    nama,
                    formatAngka(peserta.skorMentah),
                    formatAngka(peserta.nilai),
                    status,
                    labelAlasan(peserta.alasanSelesai),
                    formatWaktu(peserta.selesaiAt),
                ];

                doc.font("Helvetica").fontSize(8);
                const tinggi = Math.max(
                    24,
                    doc.heightOfString(nama, { width: LEBAR_KOLOM[1] - 6 }) + 8,
                    doc.heightOfString(status, { width: LEBAR_KOLOM[4] - 6 }) + 8,
                    doc.heightOfString(sel[6], { width: LEBAR_KOLOM[6] - 6 }) + 8
                );

                if (y + tinggi > BATAS_BAWAH) {
                    doc.addPage();
                    y = MARGIN;
                    tulisHeaderTabel();
                }

                let x = xAwal;
                doc.font("Helvetica").fontSize(8).fillColor("#0f172a");
                sel.forEach((teks, kolom) => {
                    doc.text(teks, x + 3, y + 4, {
                        width: LEBAR_KOLOM[kolom] - 6,
                        align: kolom === 0 ? "center" : "left",
                    });
                    x += LEBAR_KOLOM[kolom];
                });

                y += tinggi;
                doc.moveTo(xAwal, y)
                    .lineTo(xAwal + LEBAR_HALAMAN, y)
                    .strokeColor("#e2e8f0")
                    .stroke();
                y += 3;
            }
        }

        const jumlahHalaman = doc.bufferedPageRange().count;
        for (let halaman = 0; halaman < jumlahHalaman; halaman += 1) {
            doc.switchToPage(halaman);
            doc.font("Helvetica")
                .fontSize(8)
                .fillColor("#94a3b8")
                .text(
                    `Halaman ${halaman + 1} dari ${jumlahHalaman}`,
                    MARGIN,
                    800,
                    { width: LEBAR_HALAMAN, align: "center" }
                );
        }

        doc.end();
    });
}
