import {
  boolean,
  decimal,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Vehicle Catalog ──────────────────────────────────────────────────────────
export const vehicles = mysqlTable("vehicles", {
  id: int("id").autoincrement().primaryKey(),
  make: varchar("make", { length: 100 }).notNull(),
  model: varchar("model", { length: 100 }).notNull(),
  year: int("year").notNull(),
  category: mysqlEnum("category", ["sedan", "suv", "hatchback", "bakkie", "mpv"]).notNull(),
  colour: varchar("colour", { length: 50 }).notNull(),
  monthlyRate: decimal("monthlyRate", { precision: 10, scale: 2 }).notNull(),
  imageUrl: text("imageUrl"),
  available: boolean("available").default(true).notNull(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Vehicle = typeof vehicles.$inferSelect;
export type InsertVehicle = typeof vehicles.$inferInsert;

// ─── Vehicle Applications ─────────────────────────────────────────────────────
export const vehicleApplications = mysqlTable("vehicle_applications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  referenceNumber: varchar("referenceNumber", { length: 20 }).notNull().unique(),
  status: mysqlEnum("status", ["draft", "submitted", "under_review", "approved", "rejected", "cancelled"])
    .default("draft")
    .notNull(),
  firstName: varchar("firstName", { length: 100 }),
  lastName: varchar("lastName", { length: 100 }),
  idNumber: varchar("idNumber", { length: 20 }),
  dateOfBirth: varchar("dateOfBirth", { length: 20 }),
  phone: varchar("phone", { length: 20 }),
  appEmail: varchar("appEmail", { length: 320 }),
  streetAddress: text("streetAddress"),
  suburb: varchar("suburb", { length: 100 }),
  city: varchar("city", { length: 100 }),
  province: varchar("province", { length: 100 }),
  postalCode: varchar("postalCode", { length: 10 }),
  yearsAtAddress: int("yearsAtAddress"),
  employmentType: mysqlEnum("employmentType", ["employed", "self_employed", "unemployed", "pensioner"]),
  employerName: varchar("employerName", { length: 200 }),
  monthlyIncome: decimal("monthlyIncome", { precision: 10, scale: 2 }),
  payslipUrl: text("payslipUrl"),
  vehicleId: int("vehicleId"),
  preferredColour: varchar("preferredColour", { length: 50 }),
  submittedAt: timestamp("submittedAt"),
  reviewedAt: timestamp("reviewedAt"),
  reviewNotes: text("reviewNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type VehicleApplication = typeof vehicleApplications.$inferSelect;
export type InsertVehicleApplication = typeof vehicleApplications.$inferInsert;

// ─── Subscriptions ────────────────────────────────────────────────────────────
export const subscriptions = mysqlTable("subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  applicationId: int("applicationId").notNull(),
  vehicleId: int("vehicleId").notNull(),
  status: mysqlEnum("status", ["active", "suspended", "cancelled", "completed"])
    .default("active")
    .notNull(),
  assignedMake: varchar("assignedMake", { length: 100 }),
  assignedModel: varchar("assignedModel", { length: 100 }),
  assignedYear: int("assignedYear"),
  assignedColour: varchar("assignedColour", { length: 50 }),
  registrationNumber: varchar("registrationNumber", { length: 20 }),
  vinNumber: varchar("vinNumber", { length: 30 }),
  monthlyPayment: decimal("monthlyPayment", { precision: 10, scale: 2 }).notNull(),
  startDate: timestamp("startDate").notNull(),
  endDate: timestamp("endDate").notNull(),
  nextPaymentDate: timestamp("nextPaymentDate"),
  nextPaymentAmount: decimal("nextPaymentAmount", { precision: 10, scale: 2 }),
  insurerName: varchar("insurerName", { length: 200 }),
  policyNumber: varchar("policyNumber", { length: 100 }),
  coverageType: varchar("coverageType", { length: 100 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = typeof subscriptions.$inferInsert;

// ─── Payments ─────────────────────────────────────────────────────────────────
export const payments = mysqlTable("payments", {
  id: int("id").autoincrement().primaryKey(),
  subscriptionId: int("subscriptionId").notNull(),
  userId: int("userId").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: mysqlEnum("status", ["pending", "paid", "failed", "overdue"]).default("pending").notNull(),
  dueDate: timestamp("dueDate").notNull(),
  paidAt: timestamp("paidAt"),
  paymentMethod: varchar("paymentMethod", { length: 100 }),
  reference: varchar("reference", { length: 100 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = typeof payments.$inferInsert;

// ─── Maintenance Requests ─────────────────────────────────────────────────────
export const maintenanceRequests = mysqlTable("maintenance_requests", {
  id: int("id").autoincrement().primaryKey(),
  subscriptionId: int("subscriptionId").notNull(),
  userId: int("userId").notNull(),
  type: mysqlEnum("type", ["scheduled_service", "repair", "tyre", "battery", "other"]).notNull(),
  description: text("description").notNull(),
  status: mysqlEnum("status", ["open", "in_progress", "completed", "cancelled"]).default("open").notNull(),
  photoUrl: text("photoUrl"),
  scheduledDate: timestamp("scheduledDate"),
  completedAt: timestamp("completedAt"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type MaintenanceRequest = typeof maintenanceRequests.$inferSelect;
export type InsertMaintenanceRequest = typeof maintenanceRequests.$inferInsert;

// ─── Documents ────────────────────────────────────────────────────────────────
export const documents = mysqlTable("documents", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  applicationId: int("applicationId"),
  type: mysqlEnum("type", ["id_document", "payslip", "proof_of_address", "bank_statement", "contract", "other"]).notNull(),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileUrl: text("fileUrl").notNull(),
  status: mysqlEnum("status", ["pending", "verified", "rejected"]).default("pending").notNull(),
  uploadedAt: timestamp("uploadedAt").defaultNow().notNull(),
  reviewedAt: timestamp("reviewedAt"),
  notes: text("notes"),
});

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

// ─── Support Tickets ──────────────────────────────────────────────────────────
export const supportTickets = mysqlTable("support_tickets", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  subject: varchar("subject", { length: 255 }).notNull(),
  description: text("description").notNull(),
  category: mysqlEnum("category", ["billing", "vehicle", "insurance", "maintenance", "account", "other"]).notNull(),
  status: mysqlEnum("status", ["open", "in_progress", "resolved", "closed"]).default("open").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SupportTicket = typeof supportTickets.$inferSelect;
export type InsertSupportTicket = typeof supportTickets.$inferInsert;
