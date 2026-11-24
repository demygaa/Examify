-- CreateTable
CREATE TABLE `BankSoal` (
    `id` VARCHAR(191) NOT NULL,
    `judul` VARCHAR(191) NOT NULL,
    `deskripsi` TEXT NULL,
    `mapelId` VARCHAR(191) NOT NULL,
    `pembuatId` VARCHAR(191) NOT NULL,
    `tingkat` VARCHAR(191) NULL,
    `status` ENUM('DRAFT', 'TERJADWAL', 'BERLANGSUNG', 'SELESAI') NOT NULL DEFAULT 'DRAFT',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    INDEX `BankSoal_pembuatId_status_idx`(`pembuatId`, `status`),
    INDEX `BankSoal_mapelId_idx`(`mapelId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Soal` (
    `id` VARCHAR(191) NOT NULL,
    `bankSoalId` VARCHAR(191) NOT NULL,
    `urutan` INTEGER NOT NULL,
    `tipe` ENUM('PILIHAN_GANDA', 'PILIHAN_GANDA_KOMPLEKS', 'BENAR_SALAH', 'ESAI') NOT NULL,
    `pertanyaan` TEXT NOT NULL,
    `gambarUrl` VARCHAR(500) NULL,
    `bobot` DECIMAL(6, 2) NOT NULL DEFAULT 1,
    `pembahasan` TEXT NULL,
    `kunciEsai` TEXT NULL,
    `rubrik` TEXT NULL,
    `skorParsial` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Soal_bankSoalId_urutan_idx`(`bankSoalId`, `urutan`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OpsiSoal` (
    `id` VARCHAR(191) NOT NULL,
    `soalId` VARCHAR(191) NOT NULL,
    `urutan` INTEGER NOT NULL,
    `label` VARCHAR(2) NOT NULL,
    `teks` TEXT NOT NULL,
    `gambarUrl` VARCHAR(500) NULL,
    `isBenar` BOOLEAN NOT NULL DEFAULT false,

    UNIQUE INDEX `OpsiSoal_soalId_urutan_key`(`soalId`, `urutan`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `BankSoal` ADD CONSTRAINT `BankSoal_mapelId_fkey` FOREIGN KEY (`mapelId`) REFERENCES `MataPelajaran`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BankSoal` ADD CONSTRAINT `BankSoal_pembuatId_fkey` FOREIGN KEY (`pembuatId`) REFERENCES `Karyawan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Soal` ADD CONSTRAINT `Soal_bankSoalId_fkey` FOREIGN KEY (`bankSoalId`) REFERENCES `BankSoal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OpsiSoal` ADD CONSTRAINT `OpsiSoal_soalId_fkey` FOREIGN KEY (`soalId`) REFERENCES `Soal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
