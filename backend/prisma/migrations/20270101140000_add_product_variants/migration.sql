-- CreateTable: product_variants (Product Designs / Variants with unique Design IDs)
CREATE TABLE IF NOT EXISTS `product_variants` (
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
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    INDEX `product_variants_product_id_idx`(`product_id`),
    INDEX `product_variants_is_active_idx`(`is_active`),
    UNIQUE INDEX `product_variants_product_id_design_code_key`(`product_id`, `design_code`),
    PRIMARY KEY (`id`),
    CONSTRAINT `product_variants_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AlterTable: order_items (snapshot variant reference + design code & name)
ALTER TABLE `order_items`
    ADD COLUMN `variant_id` VARCHAR(191) NULL AFTER `product_id`,
    ADD COLUMN `design_code` VARCHAR(60) NULL AFTER `variant_id`,
    ADD COLUMN `design_name` VARCHAR(191) NULL AFTER `design_code`,
    ADD INDEX `order_items_variant_id_idx`(`variant_id`),
    ADD CONSTRAINT `order_items_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable: stock_reservations (support batch group_id & per-variant stock holds)
ALTER TABLE `stock_reservations`
    ADD COLUMN `group_id` VARCHAR(64) NULL AFTER `id`,
    ADD COLUMN `variant_id` VARCHAR(191) NULL AFTER `product_id`,
    ADD INDEX `stock_reservations_group_id_idx`(`group_id`),
    ADD INDEX `stock_reservations_variant_id_idx`(`variant_id`),
    ADD CONSTRAINT `stock_reservations_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
