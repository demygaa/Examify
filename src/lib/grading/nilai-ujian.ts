function angka(nilai: unknown) {
    const hasil = Number(nilai);
    return Number.isFinite(hasil) ? hasil : 0;
}

function bulatDuaDesimal(nilai: number) {
    return Math.round(nilai * 100) / 100;
}

export function persentaseSkor(skor: unknown, bobot: unknown) {
    const bobotAngka = angka(bobot);
    if (bobotAngka <= 0) return 0;

    const nilai = (angka(skor) / bobotAngka) * 100;
    return bulatDuaDesimal(Math.min(100, Math.max(0, nilai)));
}

export function nilaiBerbobot(
    jawaban: { skor: unknown; bobot: unknown }[]
): { skorMentah: number; skorMaksimum: number; nilai: number } {
    let skorMentah = 0;
    let skorMaksimum = 0;
    let totalPersentaseBobot = 0;

    for (const item of jawaban) {
        const bobot = Math.max(0, angka(item.bobot));
        skorMentah += angka(item.skor);
        skorMaksimum += bobot;
        totalPersentaseBobot += persentaseSkor(item.skor, bobot) * bobot;
    }

    return {
        skorMentah: bulatDuaDesimal(skorMentah),
        skorMaksimum: bulatDuaDesimal(skorMaksimum),
        nilai:
            skorMaksimum > 0
                ? bulatDuaDesimal(totalPersentaseBobot / skorMaksimum)
                : 0,
    };
}

export function skorDariPersentase(persentase: unknown, bobot: unknown) {
    const bobotAngka = angka(bobot);
    const persentaseAngka = Math.min(100, Math.max(0, angka(persentase)));
    return bulatDuaDesimal((bobotAngka * persentaseAngka) / 100);
}
