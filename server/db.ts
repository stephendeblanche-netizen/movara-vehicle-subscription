import { and, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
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

let _db: any = null;
let _pool: mysql.Pool | null = null;

// Create a connection pool with keepalive and retry-friendly settings
function createPool(): mysql.Pool {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL not set");

  const pool = mysql.createPool({
    uri: databaseUrl,
    waitForConnections: true,
    connectionLimit: 5,
    maxIdle: 2,
    idleTimeout: 30000,
    connectTimeout: 10000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
  });

  console.log("[Database] Connection pool created with keepalive enabled");
  return pool;
}

// Lazily create the drizzle instance with a robust connection pool
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _pool = createPool();
      _db = drizzle(_pool);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
      _pool = null;
    }
  }
  return _db;
}

// Retry wrapper for DB operations that may fail due to ECONNRESET
async function withRetry<T>(operation: () => Promise<T>, retries = 2): Promise<T> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      const isTransient =
        error?.code === "ECONNRESET" ||
        error?.code === "PROTOCOL_CONNECTION_LOST" ||
        error?.code === "EPIPE" ||
        error?.message?.includes("ECONNRESET") ||
        error?.message?.includes("Connection lost") ||
        (error?.cause && String(error.cause).includes("ECONNRESET"));

      if (isTransient && attempt < retries) {
        console.warn(`[Database] Transient error (attempt ${attempt + 1}/${retries + 1}), retrying...`, error?.code || error?.message);
        // Reset the connection pool on transient errors
        if (_pool) {
          try { await _pool.end(); } catch { /* ignore */ }
        }
        _pool = null;
        _db = null;
        // Wait briefly before retry
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        // Re-establish connection
        await getDb();
        continue;
      }
      throw error;
    }
  }
  throw new Error("withRetry: should not reach here");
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

  await withRetry(async () => {
    const currentDb = (await getDb())!;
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

    await currentDb.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  return withRetry(async () => {
    const currentDb = (await getDb())!;
    const result = await currentDb.select().from(users).where(eq(users.openId, openId)).limit(1);
    return result.length > 0 ? result[0] : undefined;
  });
}

// ─── Vehicles ─────────────────────────────────────────────────────────────────
export async function listVehicles() {
  const db = await getDb();
  if (!db) return [];
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    return currentDb.select().from(vehicles).where(eq(vehicles.available, true));
  });
}

export async function getVehicleById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    const result = await currentDb.select().from(vehicles).where(eq(vehicles.id, id)).limit(1);
    return result[0];
  });
}

export async function seedVehiclesIfEmpty() {
  const db = await getDb();
  if (!db) return;
  await withRetry(async () => {
    const currentDb = (await getDb())!;
    const existing = await currentDb.select().from(vehicles).limit(1);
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
    await currentDb.insert(vehicles).values(seedData);
  });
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
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    const referenceNumber = generateRef();
    const result = await currentDb.insert(vehicleApplications).values({ userId, referenceNumber, status: "draft" });
    return { id: result[0].insertId as number, referenceNumber };
  });
}

export async function getApplicationByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    const result = await currentDb
      .select()
      .from(vehicleApplications)
      .where(eq(vehicleApplications.userId, userId))
      .orderBy(desc(vehicleApplications.createdAt))
      .limit(1);
    return result[0];
  });
}

export async function getApplicationsByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    return currentDb
      .select()
      .from(vehicleApplications)
      .where(eq(vehicleApplications.userId, userId))
      .orderBy(desc(vehicleApplications.createdAt));
  });
}

export async function cancelApplication(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await withRetry(async () => {
    const currentDb = (await getDb())!;
    await currentDb.update(vehicleApplications).set({ status: "cancelled" }).where(eq(vehicleApplications.id, id));
  });
}

export async function getApplicationById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    const result = await currentDb.select().from(vehicleApplications).where(eq(vehicleApplications.id, id)).limit(1);
    return result[0];
  });
}

export async function updateApplication(id: number, data: Partial<InsertVehicleApplication>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await withRetry(async () => {
    const currentDb = (await getDb())!;
    await currentDb.update(vehicleApplications).set(data).where(eq(vehicleApplications.id, id));
  });
}

export async function submitApplication(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await withRetry(async () => {
    const currentDb = (await getDb())!;
    await currentDb.update(vehicleApplications).set({ status: "submitted", submittedAt: new Date() }).where(eq(vehicleApplications.id, id));
  });
}

// ─── Subscriptions ────────────────────────────────────────────────────────────
export async function getActiveSubscription(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    const result = await currentDb
      .select()
      .from(subscriptions)
      .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, "active")))
      .limit(1);
    return result[0];
  });
}

export async function createSubscription(data: InsertSubscription) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    const result = await currentDb.insert(subscriptions).values(data);
    return result[0].insertId as number;
  });
}

// ─── Payments ─────────────────────────────────────────────────────────────────
export async function getPaymentsByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    return currentDb.select().from(payments).where(eq(payments.userId, userId)).orderBy(desc(payments.dueDate));
  });
}

export async function createPayment(data: InsertPayment) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    const result = await currentDb.insert(payments).values(data);
    return result[0].insertId as number;
  });
}

export async function markPaymentPaid(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await withRetry(async () => {
    const currentDb = (await getDb())!;
    await currentDb.update(payments).set({ status: "paid", paidAt: new Date() }).where(eq(payments.id, id));
  });
}

// ─── Maintenance ──────────────────────────────────────────────────────────────
export async function getMaintenanceByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    return currentDb.select().from(maintenanceRequests).where(eq(maintenanceRequests.userId, userId)).orderBy(desc(maintenanceRequests.createdAt));
  });
}

export async function createMaintenanceRequest(data: InsertMaintenanceRequest) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    const result = await currentDb.insert(maintenanceRequests).values(data);
    return result[0].insertId as number;
  });
}

// ─── Documents ────────────────────────────────────────────────────────────────
export async function getDocumentsByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    return currentDb.select().from(documents).where(eq(documents.userId, userId)).orderBy(desc(documents.uploadedAt));
  });
}

export async function createDocument(data: InsertDocument) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    const result = await currentDb.insert(documents).values(data);
    return result[0].insertId as number;
  });
}

// ─── Support Tickets ──────────────────────────────────────────────────────────
export async function getSupportTicketsByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    return currentDb.select().from(supportTickets).where(eq(supportTickets.userId, userId)).orderBy(desc(supportTickets.createdAt));
  });
}

export async function createSupportTicket(data: InsertSupportTicket) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return withRetry(async () => {
    const currentDb = (await getDb())!;
    const result = await currentDb.insert(supportTickets).values(data);
    return result[0].insertId as number;
  });
}
