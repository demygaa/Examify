ALTER TABLE `BankSoal` DROP COLUMN `tingkat`,
    ADD COLUMN `durasiMenit` INTEGER NOT NULL DEFAULT 60,
    ADD COLUMN `kelasId` VARCHAR(191) NULL,
    ADD COLUMN `semester` ENUM('GANJIL', 'GENAP') NULL,
    ADD COLUMN `tahunAjaranId` VARCHAR(191) NULL,
    MODIFY `status` ENUM('DRAFT', 'SIAP', 'TERJADWAL', 'BERLANGSUNG', 'SELESAI') NOT NULL DEFAULT 'DRAFT';

UPDATE `BankSoal`
SET `kelasId` = 'kls-x-rpl-1',
    `semester` = 'GANJIL',
    `tahunAjaranId` = 'cmwnfmpzu00012wfn783pajnf'
WHERE `kelasId` IS NULL OR `semester` IS NULL OR `tahunAjaranId` IS NULL;

ALTER TABLE `BankSoal`
    MODIFY `kelasId` VARCHAR(191) NOT NULL,
    MODIFY `semester` ENUM('GANJIL', 'GENAP') NOT NULL,
    MODIFY `tahunAjaranId` VARCHAR(191) NOT NULL;

CREATE INDEX `BankSoal_kelasId_tahunAjaranId_idx` ON `BankSoal`(`kelasId`, `tahunAjaranId`);

ALTER TABLE `BankSoal` ADD CONSTRAINT `BankSoal_kelasId_fkey` FOREIGN KEY (`kelasId`) REFERENCES `Kelas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `BankSoal` ADD CONSTRAINT `BankSoal_tahunAjaranId_fkey` FOREIGN KEY (`tahunAjaranId`) REFERENCES `TahunAjaran`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
