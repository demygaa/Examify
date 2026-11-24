-- CreateTable
CREATE TABLE `PernyataanSoal` (
    `id` VARCHAR(191) NOT NULL,
    `soalId` VARCHAR(191) NOT NULL,
    `urutan` INTEGER NOT NULL,
    `teks` TEXT NOT NULL,
    `isBenar` BOOLEAN NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `PernyataanSoal_soalId_idx`(`soalId`),
    UNIQUE INDEX `PernyataanSoal_soalId_urutan_key`(`soalId`, `urutan`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `PernyataanSoal` ADD CONSTRAINT `PernyataanSoal_soalId_fkey` FOREIGN KEY (`soalId`) REFERENCES `Soal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
