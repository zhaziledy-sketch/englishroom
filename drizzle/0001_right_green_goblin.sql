CREATE TABLE `writing_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`student_id` text NOT NULL,
	`teacher_id` text NOT NULL,
	`session_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`student_name` text NOT NULL,
	`text` text NOT NULL,
	`prompt` text NOT NULL,
	`attempt` integer NOT NULL,
	`created` integer NOT NULL,
	`feedback` text,
	`reviewed` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `writing_student_lesson_attempt` ON `writing_reviews` (`student_id`,`lesson_id`,`attempt`);