import { and, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  documents,
  InsertDocument,
  InsertMaintenanceRequest,
  InsertPayment,
  InsertSubscription,
  InsertSupportTicket,
  InsertUser,
  InsertVehicleApplication,
  maintenanceRequests,
  payments,
  subscriptions,
  supportTickets,
  users,
  vehicleApplications,
  vehicles,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ─── Vehicles ─────────────────────────────────────────────────────────────────
export async function listVehicles() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(vehicles).where(eq(vehicles.available, true));
}

export async function getVehicleById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(vehicles).where(eq(vehicles.id, id)).limit(1);
  return result[0];
}

export async function seedVehiclesIfEmpty() {
  const db = await getDb();
  if (!db) return;
  const existing = await db.select().from(vehicles).limit(1);
  if (existing.length > 0) return;
  const seedData = [
    { make: "Toyota", model: "Corolla Quest", year: 2022, category: "sedan" as const, colour: "Silver", monthlyRate: "3499.00", available: true, description: "Reliable and fuel-efficient sedan, perfect for daily commuting." },
    { make: "Toyota", model: "Corolla Quest", year: 2022, category: "sedan" as const, colour: "White", monthlyRate: "3499.00", available: true, description: "Reliable and fuel-efficient sedan, perfect for daily commuting." },
    { make: "Volkswagen", model: "Polo Vivo", year: 2023, category: "hatchback" as const, colour: "White", monthlyRate: "2999.00", available: true, description: "Compact and economical hatchback, easy to park and manoeuvre." },
    { make: "Volkswagen", model: "Polo Vivo", year: 2023, category: "hatchback" as const, colour: "Red", monthlyRate: "2999.00", available: true, description: "Compact and economical hatchback, easy to park and manoeuvre." },
    { make: "Hyundai", model: "Creta", year: 2023, category: "suv" as const, colour: "Grey", monthlyRate: "4999.00", available: true, description: "Spacious SUV with modern features and excellent ground clearance." },
    { make: "Hyundai", model: "Creta", year: 2023, category: "suv" as const, colour: "Black", monthlyRate: "4999.00", available: true, description: "Spacious SUV with modern features and excellent ground clearance." },
    { make: "Toyota", model: "Hilux SC", year: 2022, category: "bakkie" as const, colour: "White", monthlyRate: "5499.00", available: true, description: "Tough and versatile bakkie, ideal for work and weekend adventures." },
    { make: "Ford", model: "EcoSport", year: 2022, category: "suv" as const, colour: "Blue", monthlyRate: "3799.00", available: true, description: "Compact SUV with a comfortable ride and good boot space." },
    { make: "Renault", model: "Kwid", year: 2023, category: "hatchback" as const, colour: "Orange", monthlyRate: "2499.00", available: true, description: "Budget-friendly city car with surprisingly good features." },
    { make: "Kia", model: "Sportage", year: 2022, category: "suv" as const, colour: "Silver", monthlyRate: "5299.00", available: true, description: "Stylish SUV with a premium interior and advanced safety features." },
  ];
  await db.insert(vehicles).values(seedData);
}

// ─── Applications ─────────────────────────────────────────────────────────────
function generateRef(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let ref = "MV";
  for (let i = 0; i < 8; i++) ref += chars[Math.floor(Math.random() * chars.length)];
  return ref;
}

export async function createApplication(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const referenceNumber = generateRef();
  const result = await db.insert(vehicleApplications).values({ userId, referenceNumber, status: "draft" });
  return { id: result[0].insertId as number, referenceNumber };
}

export async function getApplicationByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(vehicleApplications)
    .where(eq(vehicleApplications.userId, userId))
    .orderBy(desc(vehicleApplications.createdAt))
    .limit(1);
  return result[0];
}

export async function getApplicationsByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(vehicleApplications)
    .where(eq(vehicleApplications.userId, userId))
    .orderBy(desc(vehicleApplications.createdAt));
}

export async function cancelApplication(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(vehicleApplications).set({ status: "cancelled" }).where(eq(vehicleApplications.id, id));
}

export async function getApplicationById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(vehicleApplications).where(eq(vehicleApplications.id, id)).limit(1);
  return result[0];
}

export async function updateApplication(id: number, data: Partial<InsertVehicleApplication>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(vehicleApplications).set(data).where(eq(vehicleApplications.id, id));
}

export async function submitApplication(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(vehicleApplications).set({ status: "submitted", submittedAt: new Date() }).where(eq(vehicleApplications.id, id));
}

// ─── Subscriptions ────────────────────────────────────────────────────────────
export async function getActiveSubscription(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(subscriptions)
    .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, "active")))
    .limit(1);
  return result[0];
}

export async function createSubscription(data: InsertSubscription) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(subscriptions).values(data);
  return result[0].insertId as number;
}

// ─── Payments ─────────────────────────────────────────────────────────────────
export async function getPaymentsByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(payments).where(eq(payments.userId, userId)).orderBy(desc(payments.dueDate));
}

export async function createPayment(data: InsertPayment) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(payments).values(data);
  return result[0].insertId as number;
}

export async function markPaymentPaid(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(payments).set({ status: "paid", paidAt: new Date() }).where(eq(payments.id, id));
}

// ─── Maintenance ──────────────────────────────────────────────────────────────
export async function getMaintenanceByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(maintenanceRequests).where(eq(maintenanceRequests.userId, userId)).orderBy(desc(maintenanceRequests.createdAt));
}

export async function createMaintenanceRequest(data: InsertMaintenanceRequest) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(maintenanceRequests).values(data);
  return result[0].insertId as number;
}

// ─── Documents ────────────────────────────────────────────────────────────────
export async function getDocumentsByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(documents).where(eq(documents.userId, userId)).orderBy(desc(documents.uploadedAt));
}

export async function createDocument(data: InsertDocument) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(documents).values(data);
  return result[0].insertId as number;
}

// ─── Support Tickets ──────────────────────────────────────────────────────────
export async function getSupportTicketsByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(supportTickets).where(eq(supportTickets.userId, userId)).orderBy(desc(supportTickets.createdAt));
}

export async function createSupportTicket(data: InsertSupportTicket) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(supportTickets).values(data);
  return result[0].insertId as number;
}
