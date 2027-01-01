-- AlterTable
ALTER TABLE `order_items` ADD COLUMN `design_code` VARCHAR(60) NULL,
    ADD COLUMN `design_name` VARCHAR(191) NULL,
    ADD COLUMN `variant_id` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `stock_reservations` ADD COLUMN `group_id` VARCHAR(64) NULL,
    ADD COLUMN `variant_id` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `product_variants` (
    `id` VARCHAR(191) NOT NULL,
    `product_id` VARCHAR(191) NOT NULL,
    `design_code` VARCHAR(60) NOT NULL,
    `name` VARCHAR(191) NULL,
    `image_url` VARCHAR(1000) NULL,
    `stock_qty` INTEGER NOT NULL DEFAULT 0,
    `price_override` DECIMAL(10, 2) NULL,
    `display_order` INTEGER NOT NULL DEFAULT 0,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `product_variants_product_id_idx`(`product_id`),
    INDEX `product_variants_is_active_idx`(`is_active`),
    UNIQUE INDEX `product_variants_product_id_design_code_key`(`product_id`, `design_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `order_items_variant_id_idx` ON `order_items`(`variant_id`);

-- CreateIndex
CREATE INDEX `stock_reservations_group_id_idx` ON `stock_reservations`(`group_id`);

-- CreateIndex
CREATE INDEX `stock_reservations_variant_id_idx` ON `stock_reservations`(`variant_id`);

-- AddForeignKey
ALTER TABLE `product_variants` ADD CONSTRAINT `product_variants_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_reservations` ADD CONSTRAINT `stock_reservations_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
