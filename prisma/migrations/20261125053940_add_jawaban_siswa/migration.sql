-- CreateTable
CREATE TABLE `JawabanSiswa` (
    `id` VARCHAR(191) NOT NULL,
    `pesertaUjianId` VARCHAR(191) NOT NULL,
    `soalId` VARCHAR(191) NOT NULL,
    `teksJawaban` TEXT NULL,
    `ragu` BOOLEAN NOT NULL DEFAULT false,
    `skor` DECIMAL(6, 2) NULL,
    `statusKoreksi` ENUM('BELUM', 'OTOMATIS', 'DIKOREKSI_AI', 'DIVERIFIKASI_GURU') NOT NULL DEFAULT 'BELUM',
    `skorAi` DECIMAL(6, 2) NULL,
    `umpanBalikAi` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `JawabanSiswa_soalId_idx`(`soalId`),
    INDEX `JawabanSiswa_statusKoreksi_idx`(`statusKoreksi`),
    UNIQUE INDEX `JawabanSiswa_pesertaUjianId_soalId_key`(`pesertaUjianId`, `soalId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `JawabanOpsi` (
    `jawabanSiswaId` VARCHAR(191) NOT NULL,
    `opsiId` VARCHAR(191) NOT NULL,

    INDEX `JawabanOpsi_opsiId_idx`(`opsiId`),
    PRIMARY KEY (`jawabanSiswaId`, `opsiId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `JawabanPernyataan` (
    `jawabanSiswaId` VARCHAR(191) NOT NULL,
    `pernyataanId` VARCHAR(191) NOT NULL,
    `jawaban` BOOLEAN NOT NULL,

    INDEX `JawabanPernyataan_pernyataanId_idx`(`pernyataanId`),
    PRIMARY KEY (`jawabanSiswaId`, `pernyataanId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LogPelanggaran` (
    `id` VARCHAR(191) NOT NULL,
    `pesertaUjianId` VARCHAR(191) NOT NULL,
    `jenis` ENUM('PINDAH_TAB', 'KELUAR_FULLSCREEN', 'LAINNYA') NOT NULL,
    `keterangan` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `LogPelanggaran_pesertaUjianId_createdAt_idx`(`pesertaUjianId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `JawabanSiswa` ADD CONSTRAINT `JawabanSiswa_pesertaUjianId_fkey` FOREIGN KEY (`pesertaUjianId`) REFERENCES `PesertaUjian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JawabanSiswa` ADD CONSTRAINT `JawabanSiswa_soalId_fkey` FOREIGN KEY (`soalId`) REFERENCES `Soal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JawabanOpsi` ADD CONSTRAINT `JawabanOpsi_jawabanSiswaId_fkey` FOREIGN KEY (`jawabanSiswaId`) REFERENCES `JawabanSiswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JawabanOpsi` ADD CONSTRAINT `JawabanOpsi_opsiId_fkey` FOREIGN KEY (`opsiId`) REFERENCES `OpsiSoal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JawabanPernyataan` ADD CONSTRAINT `JawabanPernyataan_jawabanSiswaId_fkey` FOREIGN KEY (`jawabanSiswaId`) REFERENCES `JawabanSiswa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `JawabanPernyataan` ADD CONSTRAINT `JawabanPernyataan_pernyataanId_fkey` FOREIGN KEY (`pernyataanId`) REFERENCES `PernyataanSoal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `LogPelanggaran` ADD CONSTRAINT `LogPelanggaran_pesertaUjianId_fkey` FOREIGN KEY (`pesertaUjianId`) REFERENCES `PesertaUjian`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
