CREATE TABLE `appointments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`bookingCode` varchar(32) NOT NULL,
	`patientUserId` int NOT NULL,
	`serviceId` int NOT NULL,
	`branchId` int NOT NULL,
	`patientName` varchar(180) NOT NULL,
	`patientPhone` varchar(32) NOT NULL,
	`patientEmail` varchar(320),
	`confirmationMethod` enum('phone','email','whatsapp') NOT NULL DEFAULT 'phone',
	`startsAt` timestamp NOT NULL,
	`endsAt` timestamp NOT NULL,
	`status` enum('new','confirmed','completed','cancelled','no_show') NOT NULL DEFAULT 'new',
	`patientNote` varchar(500),
	`internalNote` text,
	`cancellationReason` varchar(500),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `appointments_id` PRIMARY KEY(`id`),
	CONSTRAINT `appointments_booking_code_idx` UNIQUE(`bookingCode`),
	CONSTRAINT `appointments_branch_start_idx` UNIQUE(`branchId`,`startsAt`)
);
--> statement-breakpoint
CREATE TABLE `auditLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`actorUserId` int NOT NULL,
	`action` varchar(120) NOT NULL,
	`targetType` varchar(100) NOT NULL,
	`targetId` varchar(120),
	`summary` text NOT NULL,
	`previousValue` json,
	`nextValue` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `auditLogs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `branches` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(180) NOT NULL,
	`address` text NOT NULL,
	`phone` varchar(32) NOT NULL,
	`mapUrl` varchar(500),
	`isActive` boolean NOT NULL DEFAULT true,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `branches_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `contentEntries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contentKey` varchar(120) NOT NULL,
	`value` json NOT NULL,
	`isVisible` boolean NOT NULL DEFAULT true,
	`updatedByUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `contentEntries_id` PRIMARY KEY(`id`),
	CONSTRAINT `contentEntries_key_idx` UNIQUE(`contentKey`)
);
--> statement-breakpoint
CREATE TABLE `faqs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`category` varchar(100) NOT NULL DEFAULT 'عام',
	`question` text NOT NULL,
	`answer` text NOT NULL,
	`isVisible` boolean NOT NULL DEFAULT false,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `faqs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notificationTemplates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`channel` enum('email','sms','whatsapp') NOT NULL,
	`event` enum('booking_confirmation','reminder','cancellation','reschedule') NOT NULL,
	`isEnabled` boolean NOT NULL DEFAULT false,
	`template` text NOT NULL,
	`updatedByUserId` int,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `notificationTemplates_id` PRIMARY KEY(`id`),
	CONSTRAINT `notification_template_channel_event_idx` UNIQUE(`channel`,`event`)
);
--> statement-breakpoint
CREATE TABLE `scheduleExceptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`branchId` int NOT NULL,
	`date` varchar(10) NOT NULL,
	`type` enum('closed','custom_hours') NOT NULL,
	`startsAtMinute` int,
	`endsAtMinute` int,
	`reason` varchar(240),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `scheduleExceptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `scheduleException_branch_date_idx` UNIQUE(`branchId`,`date`)
);
--> statement-breakpoint
CREATE TABLE `services` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(180) NOT NULL,
	`shortDescription` text NOT NULL,
	`details` text,
	`imageUrl` varchar(500),
	`durationMinutes` int NOT NULL DEFAULT 30,
	`priceCents` int,
	`isVisible` boolean NOT NULL DEFAULT false,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `services_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`phone` varchar(32),
	`loginMethod` varchar(64),
	`role` enum('user','admin','receptionist','content_editor') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
--> statement-breakpoint
CREATE TABLE `workingSchedules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`branchId` int NOT NULL,
	`weekday` int NOT NULL,
	`startsAtMinute` int NOT NULL,
	`endsAtMinute` int NOT NULL,
	`slotMinutes` int NOT NULL DEFAULT 30,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `workingSchedules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `appointments_patient_start_idx` ON `appointments` (`patientUserId`,`startsAt`);--> statement-breakpoint
CREATE INDEX `appointments_status_start_idx` ON `appointments` (`status`,`startsAt`);--> statement-breakpoint
CREATE INDEX `auditLogs_actor_created_idx` ON `auditLogs` (`actorUserId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `workingSchedule_branch_weekday_idx` ON `workingSchedules` (`branchId`,`weekday`);