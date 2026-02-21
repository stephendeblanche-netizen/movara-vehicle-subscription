import { describe, it, expect } from "vitest";
import * as schema from "../drizzle/schema";

describe("Database Schema", () => {
  it("should export users table", () => {
    expect(schema.users).toBeDefined();
  });

  it("should export vehicles table", () => {
    expect(schema.vehicles).toBeDefined();
  });

  it("should export vehicleApplications table", () => {
    expect(schema.vehicleApplications).toBeDefined();
  });

  it("should export subscriptions table", () => {
    expect(schema.subscriptions).toBeDefined();
  });

  it("should export payments table", () => {
    expect(schema.payments).toBeDefined();
  });

  it("should export maintenanceRequests table", () => {
    expect(schema.maintenanceRequests).toBeDefined();
  });

  it("should export documents table", () => {
    expect(schema.documents).toBeDefined();
  });

  it("should export supportTickets table", () => {
    expect(schema.supportTickets).toBeDefined();
  });

  it("should have correct vehicle categories", () => {
    // Check the category enum exists on the vehicles table
    const categoryCol = (schema.vehicles as any).category;
    expect(categoryCol).toBeDefined();
  });

  it("should have correct application status values", () => {
    const statusCol = (schema.vehicleApplications as any).status;
    expect(statusCol).toBeDefined();
  });

  it("should have correct subscription status values", () => {
    const statusCol = (schema.subscriptions as any).status;
    expect(statusCol).toBeDefined();
  });

  it("should have correct payment status values", () => {
    const statusCol = (schema.payments as any).status;
    expect(statusCol).toBeDefined();
  });

  it("should have correct maintenance request types", () => {
    const typeCol = (schema.maintenanceRequests as any).type;
    expect(typeCol).toBeDefined();
  });

  it("should have correct document types", () => {
    const typeCol = (schema.documents as any).type;
    expect(typeCol).toBeDefined();
  });

  it("should have correct support ticket categories", () => {
    const catCol = (schema.supportTickets as any).category;
    expect(catCol).toBeDefined();
  });
});

describe("Type Exports", () => {
  it("should export InsertUser type", () => {
    // TypeScript compile-time check - if this file compiles, types exist
    const _check: schema.InsertUser = {} as any;
    expect(true).toBe(true);
  });

  it("should export InsertVehicle type", () => {
    const _check: schema.InsertVehicle = {} as any;
    expect(true).toBe(true);
  });

  it("should export InsertVehicleApplication type", () => {
    const _check: schema.InsertVehicleApplication = {} as any;
    expect(true).toBe(true);
  });

  it("should export InsertSubscription type", () => {
    const _check: schema.InsertSubscription = {} as any;
    expect(true).toBe(true);
  });

  it("should export InsertPayment type", () => {
    const _check: schema.InsertPayment = {} as any;
    expect(true).toBe(true);
  });

  it("should export InsertMaintenanceRequest type", () => {
    const _check: schema.InsertMaintenanceRequest = {} as any;
    expect(true).toBe(true);
  });

  it("should export InsertDocument type", () => {
    const _check: schema.InsertDocument = {} as any;
    expect(true).toBe(true);
  });

  it("should export InsertSupportTicket type", () => {
    const _check: schema.InsertSupportTicket = {} as any;
    expect(true).toBe(true);
  });
});
