-- AlterTable
ALTER TABLE `TahunAjaran`
    ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `updatedAt` DATETIME(3) NULL;

-- Backfill updatedAt untuk data yang sudah ada
UPDATE `TahunAjaran` SET `updatedAt` = NOW() WHERE `updatedAt` IS NULL;

ALTER TABLE `TahunAjaran` MODIFY COLUMN `updatedAt` DATETIME(3) NOT NULL;

-- Data GuruMapel/WaliKelas lama dianggap milik tahun ajaran aktif (atau tahun pertama yang tersedia)
SET @ta_backfill_id = (SELECT `id` FROM `TahunAjaran` WHERE `isActive` = 1 ORDER BY `nama` ASC LIMIT 1);
SET @ta_backfill_id = IFNULL(@ta_backfill_id, (SELECT `id` FROM `TahunAjaran` ORDER BY `nama` ASC LIMIT 1));

-- AlterTable
ALTER TABLE `GuruMapel`
    ADD COLUMN `id` VARCHAR(191) NULL,
    ADD COLUMN `tahunAjaranId` VARCHAR(191) NULL;

UPDATE `GuruMapel`
SET `id` = REPLACE(UUID(), '-', ''),
    `tahunAjaranId` = @ta_backfill_id
WHERE `id` IS NULL;

ALTER TABLE `GuruMapel`
    MODIFY COLUMN `id` VARCHAR(191) NOT NULL,
    MODIFY COLUMN `tahunAjaranId` VARCHAR(191) NOT NULL,
    DROP PRIMARY KEY,
    ADD PRIMARY KEY (`id`),
    ADD UNIQUE INDEX `GuruMapel_karyawanId_mapelId_tahunAjaranId_key`(`karyawanId`, `mapelId`, `tahunAjaranId`),
    ADD INDEX `GuruMapel_tahunAjaranId_idx`(`tahunAjaranId`),
    ADD CONSTRAINT `GuruMapel_tahunAjaranId_fkey` FOREIGN KEY (`tahunAjaranId`) REFERENCES `TahunAjaran`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE `WaliKelas` ADD COLUMN `tahunAjaranId` VARCHAR(191) NULL;

UPDATE `WaliKelas`
SET `tahunAjaranId` = @ta_backfill_id
WHERE `tahunAjaranId` IS NULL;

ALTER TABLE `WaliKelas`
    MODIFY COLUMN `tahunAjaranId` VARCHAR(191) NOT NULL,
    DROP INDEX `WaliKelas_kelasId_key`,
    DROP INDEX `WaliKelas_karyawanId_key`,
    ADD UNIQUE INDEX `WaliKelas_kelasId_tahunAjaranId_key`(`kelasId`, `tahunAjaranId`),
    ADD UNIQUE INDEX `WaliKelas_karyawanId_tahunAjaranId_key`(`karyawanId`, `tahunAjaranId`),
    ADD INDEX `WaliKelas_tahunAjaranId_idx`(`tahunAjaranId`),
    ADD CONSTRAINT `WaliKelas_tahunAjaranId_fkey` FOREIGN KEY (`tahunAjaranId`) REFERENCES `TahunAjaran`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
