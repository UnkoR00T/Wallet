PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_holding` (
	`asset_id` text NOT NULL,
	`user_id` text NOT NULL,
	`amount` integer DEFAULT 0 NOT NULL,
	`base_price` integer DEFAULT 0,
	`last_update` integer NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `asset_id`),
	FOREIGN KEY (`asset_id`) REFERENCES `asset`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_holding`("asset_id", "user_id", "amount", "base_price", "last_update", "created_at") SELECT "asset_id", "user_id", "amount", "base_price", "last_update", "created_at" FROM `holding`;--> statement-breakpoint
DROP TABLE `holding`;--> statement-breakpoint
ALTER TABLE `__new_holding` RENAME TO `holding`;--> statement-breakpoint
PRAGMA foreign_keys=ON;