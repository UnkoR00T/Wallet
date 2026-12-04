CREATE TABLE `asset` (
	`id` text PRIMARY KEY NOT NULL,
	`symbol` text NOT NULL,
	`name` text NOT NULL,
	`price` integer DEFAULT 0 NOT NULL,
	`type` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `asset_symbol_unique` ON `asset` (`symbol`);--> statement-breakpoint
CREATE TABLE `events` (
	`id` text NOT NULL,
	`type` text NOT NULL,
	`target_id` text NOT NULL,
	`payload` text NOT NULL,
	`fingerprint` text
);
--> statement-breakpoint
CREATE TABLE `holding` (
	`asset_id` text,
	`user_id` text,
	`amount` integer DEFAULT 0 NOT NULL,
	`base_price` integer DEFAULT 0,
	`last_update` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`asset_id`) REFERENCES `asset`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`password` text NOT NULL,
	`created_at` integer NOT NULL
);
