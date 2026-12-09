-- DropIndex
DROP INDEX `users_email_idx` ON `users`;

-- AlterTable
ALTER TABLE `orders` ADD COLUMN `payment_slip_url` VARCHAR(1000) NULL,
    ADD COLUMN `secondary_phone` VARCHAR(30) NULL,
    ADD COLUMN `stock_allocated` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `transfer_remark` VARCHAR(255) NULL;

-- AlterTable
ALTER TABLE `products` ADD COLUMN `low_stock_threshold` INTEGER NOT NULL DEFAULT 5;

-- CreateTable
CREATE TABLE `stock_movements` (
    `id` VARCHAR(191) NOT NULL,
    `product_id` VARCHAR(191) NOT NULL,
    `change_qty` INTEGER NOT NULL,
    `reason` ENUM('RESTOCK', 'ORDER_CONFIRMED', 'ORDER_CANCELLED', 'MANUAL_ADJUSTMENT') NOT NULL,
    `note` TEXT NULL,
    `user_id` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `stock_movements_product_id_idx`(`product_id`),
    INDEX `stock_movements_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_reservations` (
    `id` VARCHAR(191) NOT NULL,
    `product_id` VARCHAR(191) NOT NULL,
    `qty` INTEGER NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    `extended_count` INTEGER NOT NULL DEFAULT 0,
    `expires_at` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `stock_reservations_product_id_idx`(`product_id`),
    INDEX `stock_reservations_status_expires_at_idx`(`status`, `expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `system_settings` (
    `id` VARCHAR(50) NOT NULL DEFAULT 'default',
    `default_low_stock_alert` INTEGER NOT NULL DEFAULT 5,
    `whatsapp_number` VARCHAR(50) NOT NULL DEFAULT '+94771234567',
    `hide_profit_from_staff` BOOLEAN NOT NULL DEFAULT false,
    `bank_name` VARCHAR(150) NOT NULL DEFAULT 'BOC (Bank of Ceylon)',
    `bank_account_name` VARCHAR(191) NOT NULL DEFAULT 'K P T Premawansha',
    `bank_account_number` VARCHAR(100) NOT NULL DEFAULT '89771480',
    `bank_branch` VARCHAR(150) NOT NULL DEFAULT 'Kesbawa',
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `products_low_stock_threshold_idx` ON `products`(`low_stock_threshold`);

-- AddForeignKey
ALTER TABLE `stock_movements` ADD CONSTRAINT `stock_movements_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_movements` ADD CONSTRAINT `stock_movements_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_reservations` ADD CONSTRAINT `stock_reservations_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
