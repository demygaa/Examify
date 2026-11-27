import {
    KKM_NILAI,
    type DistribusiNilai,
    type StatistikNilai,
} from "@/src/lib/ujian-types";

const BATAS_DISTRIBUSI = [
    { label: "0-9", bawah: 0, atas: 9 },
    { label: "10-19", bawah: 10, atas: 19 },
    { label: "20-29", bawah: 20, atas: 29 },
    { label: "30-39", bawah: 30, atas: 39 },
    { label: "40-49", bawah: 40, atas: 49 },
    { label: "50-59", bawah: 50, atas: 59 },
    { label: "60-69", bawah: 60, atas: 69 },
    { label: "70-79", bawah: 70, atas: 79 },
    { label: "80-89", bawah: 80, atas: 89 },
    { label: "90-100", bawah: 90, atas: 100 },
];

function bulat(nilai: number) {
    return Math.round(nilai * 100) / 100;
}

export function skorJawaban(skor: unknown) {
    if (skor === null || skor === undefined) return 0;
    const angka = Number(skor);
    return Number.isFinite(angka) ? angka : 0;
}

export function hitungNilai(skorMentah: number, skorMaksimum: number) {
    if (skorMaksimum <= 0) return 0;
    return bulat(Math.min(100, Math.max(0, (skorMentah / skorMaksimum) * 100)));
}

export function statusLulus(nilai: number) {
    return nilai >= KKM_NILAI;
}

export function statistikNilai(
    nilaiSiswa: number[],
    durasiMenit: number[],
    menungguKoreksi: number
): StatistikNilai {
    const jumlahPeserta = nilaiSiswa.length;

    if (jumlahPeserta === 0) {
        return {
            jumlahPeserta: 0,
            rataRata: 0,
            tertinggi: 0,
            terendah: 0,
            lulus: 0,
            persentaseLulus: 0,
            menungguKoreksi,
            rataRataDurasiMenit: 0,
        };
    }

    const total = nilaiSiswa.reduce((akumulasi, nilai) => akumulasi + nilai, 0);
    const lulus = nilaiSiswa.filter((nilai) => statusLulus(nilai)).length;
    const totalDurasi = durasiMenit.reduce((akumulasi, nilai) => akumulasi + nilai, 0);

    return {
        jumlahPeserta,
        rataRata: bulat(total / jumlahPeserta),
        tertinggi: bulat(Math.max(...nilaiSiswa)),
        terendah: bulat(Math.min(...nilaiSiswa)),
        lulus,
        persentaseLulus: bulat((lulus / jumlahPeserta) * 100),
        menungguKoreksi,
        rataRataDurasiMenit: bulat(totalDurasi / jumlahPeserta),
    };
}

export function distribusiNilai(nilaiSiswa: number[]): DistribusiNilai[] {
    return BATAS_DISTRIBUSI.map(({ label, bawah, atas }) => ({
        label,
        jumlah: nilaiSiswa.filter((nilai) => nilai >= bawah && nilai <= atas).length,
    }));
}

export function formatAngka(nilai: number) {
    return nilai.toLocaleString("id-ID", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });
}
