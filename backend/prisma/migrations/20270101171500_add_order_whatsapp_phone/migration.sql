-- AlterTable
ALTER TABLE `orders` ADD COLUMN `whatsapp_phone` VARCHAR(30) NULL;

-- CreateIndex
CREATE INDEX `orders_whatsapp_phone_idx` ON `orders`(`whatsapp_phone`);
