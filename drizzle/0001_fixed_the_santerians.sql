CREATE TABLE `documents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`applicationId` int,
	`type` enum('id_document','payslip','proof_of_address','bank_statement','contract','other') NOT NULL,
	`fileName` varchar(255) NOT NULL,
	`fileUrl` text NOT NULL,
	`status` enum('pending','verified','rejected') NOT NULL DEFAULT 'pending',
	`uploadedAt` timestamp NOT NULL DEFAULT (now()),
	`reviewedAt` timestamp,
	`notes` text,
	CONSTRAINT `documents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `maintenance_requests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subscriptionId` int NOT NULL,
	`userId` int NOT NULL,
	`type` enum('scheduled_service','repair','tyre','battery','other') NOT NULL,
	`description` text NOT NULL,
	`status` enum('open','in_progress','completed','cancelled') NOT NULL DEFAULT 'open',
	`photoUrl` text,
	`scheduledDate` timestamp,
	`completedAt` timestamp,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `maintenance_requests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subscriptionId` int NOT NULL,
	`userId` int NOT NULL,
	`amount` decimal(10,2) NOT NULL,
	`status` enum('pending','paid','failed','overdue') NOT NULL DEFAULT 'pending',
	`dueDate` timestamp NOT NULL,
	`paidAt` timestamp,
	`paymentMethod` varchar(100),
	`reference` varchar(100),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `payments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`applicationId` int NOT NULL,
	`vehicleId` int NOT NULL,
	`status` enum('active','suspended','cancelled','completed') NOT NULL DEFAULT 'active',
	`assignedMake` varchar(100),
	`assignedModel` varchar(100),
	`assignedYear` int,
	`assignedColour` varchar(50),
	`registrationNumber` varchar(20),
	`vinNumber` varchar(30),
	`monthlyPayment` decimal(10,2) NOT NULL,
	`startDate` timestamp NOT NULL,
	`endDate` timestamp NOT NULL,
	`nextPaymentDate` timestamp,
	`nextPaymentAmount` decimal(10,2),
	`insurerName` varchar(200),
	`policyNumber` varchar(100),
	`coverageType` varchar(100),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `subscriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `support_tickets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`subject` varchar(255) NOT NULL,
	`description` text NOT NULL,
	`category` enum('billing','vehicle','insurance','maintenance','account','other') NOT NULL,
	`status` enum('open','in_progress','resolved','closed') NOT NULL DEFAULT 'open',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `support_tickets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `vehicle_applications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`referenceNumber` varchar(20) NOT NULL,
	`status` enum('draft','submitted','under_review','approved','rejected') NOT NULL DEFAULT 'draft',
	`firstName` varchar(100),
	`lastName` varchar(100),
	`idNumber` varchar(20),
	`dateOfBirth` varchar(20),
	`phone` varchar(20),
	`appEmail` varchar(320),
	`streetAddress` text,
	`suburb` varchar(100),
	`city` varchar(100),
	`province` varchar(100),
	`postalCode` varchar(10),
	`yearsAtAddress` int,
	`employmentType` enum('employed','self_employed','unemployed','pensioner'),
	`employerName` varchar(200),
	`monthlyIncome` decimal(10,2),
	`payslipUrl` text,
	`vehicleId` int,
	`preferredColour` varchar(50),
	`submittedAt` timestamp,
	`reviewedAt` timestamp,
	`reviewNotes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `vehicle_applications_id` PRIMARY KEY(`id`),
	CONSTRAINT `vehicle_applications_referenceNumber_unique` UNIQUE(`referenceNumber`)
);
--> statement-breakpoint
CREATE TABLE `vehicles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`make` varchar(100) NOT NULL,
	`model` varchar(100) NOT NULL,
	`year` int NOT NULL,
	`category` enum('sedan','suv','hatchback','bakkie','mpv') NOT NULL,
	`colour` varchar(50) NOT NULL,
	`monthlyRate` decimal(10,2) NOT NULL,
	`imageUrl` text,
	`available` boolean NOT NULL DEFAULT true,
	`description` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `vehicles_id` PRIMARY KEY(`id`)
);
