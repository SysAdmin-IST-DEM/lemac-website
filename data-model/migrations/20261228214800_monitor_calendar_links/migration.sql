-- CreateTable
CREATE TABLE `monitor_calendar_links` (
    `user_id` INTEGER NOT NULL,
    `token` CHAR(64) NOT NULL,
    `expires_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `monitor_calendar_links_token_key`(`token`),
    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `monitor_calendar_links` ADD CONSTRAINT `monitor_calendar_links_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE CASCADE ON UPDATE RESTRICT;
