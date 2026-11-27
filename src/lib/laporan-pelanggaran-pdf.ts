import PDFDocument from "pdfkit";
import type { JenisPelanggaran } from "@/src/generated/prisma/enums";
import { formatJam, formatTanggal } from "@/src/lib/monitoring";

export type LaporanPelanggaranHeader = {
    judulUjian: string;
    mulaiAt: Date | string | null;
    selesaiAt: Date | string | null;
    pembuat: string;
};

export type LaporanPelanggaranBaris = {
    nama: string;
    nis: string | null;
    jenis: JenisPelanggaran;
    keterangan: string | null;
    createdAt: Date | string;
};

export type DataLaporanPelanggaran = {
    header: LaporanPelanggaranHeader;
    baris: LaporanPelanggaranBaris[];
};

const MARGIN = 48;
const LEBAR_HALAMAN = 499;
const BATAS_BAWAH = 760;
const LEBAR_KOLOM = [32, 120, 210, 137];

function formatWaktu(value: Date | string | null) {
    if (!value) return "-";
    return `${formatTanggal(value)} ${formatJam(value)} WIB`;
}

function formatJadwal(mulaiAt: Date | string | null, selesaiAt: Date | string | null) {
    return `${formatWaktu(mulaiAt)} s.d. ${formatWaktu(selesaiAt)}`;
}

function labelPelanggaran(jenis: JenisPelanggaran, keterangan: string | null) {
    const dasar =
        jenis === "PINDAH_TAB"
            ? "Berpindah tab browser"
            : jenis === "KELUAR_FULLSCREEN"
              ? "Keluar dari fullscreen"
              : "Pelanggaran lainnya";

    return keterangan ? `${dasar} - ${keterangan}` : dasar;
}

export function buatPdfLaporanPelanggaran(
    data: DataLaporanPelanggaran
): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            size: "A4",
            margin: MARGIN,
            info: {
                Title: `Laporan Pelanggaran - ${data.header.judulUjian}`,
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
            const judulKolom = ["No", "Pelanggar", "Pelanggaran", "Waktu"];
            let x = xAwal;

            doc.font("Helvetica-Bold").fontSize(9).fillColor("#0f172a");
            judulKolom.forEach((judul, index) => {
                doc.text(judul, x + 4, y, {
                    width: LEBAR_KOLOM[index] - 8,
                    align: index === 0 ? "center" : "left",
                });
                x += LEBAR_KOLOM[index];
            });

            y += 20;
            doc.moveTo(xAwal, y)
                .lineTo(xAwal + LEBAR_HALAMAN, y)
                .strokeColor("#94a3b8")
                .stroke();
            y += 6;
        };

        const tulisIdentitas = () => {
            doc.font("Helvetica-Bold")
                .fontSize(18)
                .fillColor("#0f172a")
                .text("LAPORAN PELANGGARAN UJIAN", MARGIN, y, {
                    width: LEBAR_HALAMAN,
                    align: "center",
                });

            y = doc.y + 14;

            doc.font("Helvetica")
                .fontSize(10)
                .fillColor("#475569")
                .text(`Judul Ujian: ${data.header.judulUjian}`, xAwal, y, {
                    width: LEBAR_HALAMAN,
                });
            y = doc.y + 4;
            doc.text(
                `Jadwal: ${formatJadwal(data.header.mulaiAt, data.header.selesaiAt)}`,
                xAwal,
                y,
                { width: LEBAR_HALAMAN }
            );
            y = doc.y + 4;
            doc.text(`Pembuat Ujian: ${data.header.pembuat}`, xAwal, y, {
                width: LEBAR_HALAMAN,
            });
            y = doc.y + 4;
            doc.text(
                `Dicetak: ${formatWaktu(new Date())}`,
                xAwal,
                y,
                { width: LEBAR_HALAMAN }
            );

            y = doc.y + 16;
            tulisHeaderTabel();
        };

        tulisIdentitas();

        if (data.baris.length === 0) {
            doc.font("Helvetica")
                .fontSize(10)
                .fillColor("#64748b")
                .text(
                    "Tidak ada pelanggaran yang tercatat untuk ujian ini.",
                    xAwal,
                    y + 8,
                    { width: LEBAR_HALAMAN, align: "center" }
                );
        } else {
            data.baris.forEach((baris, index) => {
                const pelanggaran = labelPelanggaran(baris.jenis, baris.keterangan);
                const pelanggar = baris.nis
                    ? `${baris.nama}\n${baris.nis}`
                    : baris.nama;

                doc.font("Helvetica").fontSize(9);
                const tinggi = Math.max(
                    20,
                    doc.heightOfString(pelanggar, { width: LEBAR_KOLOM[1] - 8 }) + 8,
                    doc.heightOfString(pelanggaran, { width: LEBAR_KOLOM[2] - 8 }) + 8
                );

                if (y + tinggi > BATAS_BAWAH) {
                    doc.addPage();
                    y = MARGIN;
                    tulisHeaderTabel();
                }

                let x = xAwal;
                const sel = [
                    String(index + 1),
                    pelanggar,
                    pelanggaran,
                    formatWaktu(baris.createdAt),
                ];

                doc.font("Helvetica").fontSize(9).fillColor("#0f172a");
                sel.forEach((teks, kolom) => {
                    doc.text(teks, x + 4, y + 4, {
                        width: LEBAR_KOLOM[kolom] - 8,
                        align: kolom === 0 ? "center" : "left",
                    });
                    x += LEBAR_KOLOM[kolom];
                });

                y += tinggi;
                doc.moveTo(xAwal, y)
                    .lineTo(xAwal + LEBAR_HALAMAN, y)
                    .strokeColor("#e2e8f0")
                    .stroke();
                y += 4;
            });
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
