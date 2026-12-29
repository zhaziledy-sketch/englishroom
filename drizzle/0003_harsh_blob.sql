CREATE TABLE `full_writing_checks` (
	`id` text PRIMARY KEY NOT NULL,
	`student_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`text` text NOT NULL,
	`status` text NOT NULL,
	`result` text,
	`created` integer NOT NULL,
	`updated` integer NOT NULL
);
