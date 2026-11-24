/*
  Warnings:

  - A unique constraint covering the columns `[token]` on the table `BankSoal` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `banksoal` ADD COLUMN `mulaiAt` DATETIME(3) NULL,
    ADD COLUMN `selesaiAt` DATETIME(3) NULL,
    ADD COLUMN `token` VARCHAR(10) NULL;

-- CreateTable
CREATE TABLE `PesertaUjian` (
    `id` VARCHAR(191) NOT NULL,
    `bankSoalId` VARCHAR(191) NOT NULL,
    `siswaId` VARCHAR(191) NOT NULL,
    `status` ENUM('BELUM_MULAI', 'MENGERJAKAN', 'SELESAI') NOT NULL DEFAULT 'MENGERJAKAN',
    `mulaiAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `selesaiAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `PesertaUjian_siswaId_idx`(`siswaId`),
    INDEX `PesertaUjian_bankSoalId_status_idx`(`bankSoalId`, `status`),
    UNIQUE INDEX `PesertaUjian_bankSoalId_siswaId_key`(`bankSoalId`, `siswaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `BankSoal_token_key` ON `BankSoal`(`token`);

-- CreateIndex
CREATE INDEX `BankSoal_status_mulaiAt_idx` ON `BankSoal`(`status`, `mulaiAt`);

-- AddForeignKey
ALTER TABLE `PesertaUjian` ADD CONSTRAINT `PesertaUjian_bankSoalId_fkey` FOREIGN KEY (`bankSoalId`) REFERENCES `BankSoal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PesertaUjian` ADD CONSTRAINT `PesertaUjian_siswaId_fkey` FOREIGN KEY (`siswaId`) REFERENCES `Siswa`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
