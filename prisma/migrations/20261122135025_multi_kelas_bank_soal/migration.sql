-- DropForeignKey
ALTER TABLE `banksoal` DROP FOREIGN KEY `BankSoal_kelasId_fkey`;

-- AlterTable
ALTER TABLE `banksoal` ADD COLUMN `semuaKelas` BOOLEAN NOT NULL DEFAULT false,
    MODIFY `kelasId` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `BankSoalKelas` (
    `bankSoalId` VARCHAR(191) NOT NULL,
    `kelasId` VARCHAR(191) NOT NULL,

    INDEX `BankSoalKelas_kelasId_idx`(`kelasId`),
    PRIMARY KEY (`bankSoalId`, `kelasId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `BankSoalKelas` (`bankSoalId`, `kelasId`)
SELECT `id`, `kelasId` FROM `BankSoal` WHERE `kelasId` IS NOT NULL;

-- AddForeignKey
ALTER TABLE `BankSoal` ADD CONSTRAINT `BankSoal_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BankSoalKelas` ADD CONSTRAINT `BankSoalKelas_bankSoalId_fkey` FOREIGN KEY (`bankSoalId`) REFERENCES `BankSoal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BankSoalKelas` ADD CONSTRAINT `BankSoalKelas_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
