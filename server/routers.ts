import { z } from "zod";
import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as db from "./db";
import { notifyOwner } from "./_core/notification";
import { storagePut } from "./storage";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  vehicles: router({
    list: publicProcedure.query(async () => {
      await db.seedVehiclesIfEmpty();
      return db.listVehicles();
    }),
    get: publicProcedure.input(z.object({ id: z.number() })).query(({ input }) => db.getVehicleById(input.id)),
  }),

  applications: router({
    create: protectedProcedure.mutation(async ({ ctx }) => {
      return db.createApplication(ctx.user.id);
    }),
    get: protectedProcedure.query(async ({ ctx }) => {
      return db.getApplicationByUserId(ctx.user.id);
    }),
    listAll: protectedProcedure.query(async ({ ctx }) => {
      return db.getApplicationsByUserId(ctx.user.id);
    }),
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        const app = await db.getApplicationById(input.id);
        if (!app || app.userId !== ctx.user.id) return null;
        return app;
      }),
    cancel: protectedProcedure
      .input(z.object({ applicationId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const app = await db.getApplicationById(input.applicationId);
        if (!app) throw new Error("Application not found");
        if (app.userId !== ctx.user.id) throw new Error("Unauthorized");
        if (app.status === "approved") throw new Error("Cannot cancel an approved application");
        if (app.status === "cancelled") throw new Error("Application is already cancelled");
        await db.cancelApplication(input.applicationId);
        return { success: true };
      }),
    updateStep: protectedProcedure
      .input(z.object({
        applicationId: z.number(),
        step: z.enum(["personal", "address", "employment", "vehicle"]),
        data: z.record(z.string(), z.any()),
      }))
      .mutation(async ({ input }) => {
        const app = await db.getApplicationById(input.applicationId);
        if (!app) throw new Error("Application not found");
        const updates: Record<string, any> = {};
        if (input.step === "personal") {
          updates.firstName = input.data.firstName;
          updates.lastName = input.data.lastName;
          updates.idNumber = input.data.idNumber;
          updates.dateOfBirth = input.data.dateOfBirth;
          updates.phone = input.data.phone;
          updates.appEmail = input.data.email;
        } else if (input.step === "address") {
          updates.streetAddress = input.data.streetAddress;
          updates.suburb = input.data.suburb;
          updates.city = input.data.city;
          updates.province = input.data.province;
          updates.postalCode = input.data.postalCode;
          updates.yearsAtAddress = input.data.yearsAtAddress;
        } else if (input.step === "employment") {
          updates.employmentType = input.data.employmentType;
          updates.employerName = input.data.employerName;
          updates.monthlyIncome = input.data.monthlyIncome;
          updates.payslipUrl = input.data.payslipUrl;
        } else if (input.step === "vehicle") {
          updates.vehicleId = input.data.vehicleId;
          updates.preferredColour = input.data.preferredColour;
        }
        await db.updateApplication(input.applicationId, updates);
        return { success: true };
      }),
    submit: protectedProcedure
      .input(z.object({ applicationId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const app = await db.getApplicationById(input.applicationId);
        if (!app) throw new Error("Application not found");
        if (app.userId !== ctx.user.id) throw new Error("Unauthorized");
        await db.submitApplication(input.applicationId);
        await notifyOwner({
          title: "New Vehicle Application Submitted",
          content: `User ${ctx.user.name || ctx.user.email} submitted application ${app.referenceNumber}.`,
        });
        return { success: true, referenceNumber: app.referenceNumber };
      }),
  }),

  subscriptions: router({
    getActive: protectedProcedure.query(async ({ ctx }) => {
      return db.getActiveSubscription(ctx.user.id);
    }),
  }),

  payments: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getPaymentsByUser(ctx.user.id);
    }),
    markPaid: protectedProcedure
      .input(z.object({ paymentId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const userPayments = await db.getPaymentsByUser(ctx.user.id);
        const p = userPayments.find((x: any) => x.id === input.paymentId);
        if (!p) throw new Error("Payment not found");
        await db.markPaymentPaid(input.paymentId);
        return { success: true };
      }),
  }),

  maintenance: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getMaintenanceByUser(ctx.user.id);
    }),
    create: protectedProcedure
      .input(z.object({
        subscriptionId: z.number(),
        type: z.enum(["scheduled_service", "repair", "tyre", "battery", "other"]),
        description: z.string().min(10),
        photoUrl: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.createMaintenanceRequest({
          subscriptionId: input.subscriptionId,
          userId: ctx.user.id,
          type: input.type,
          description: input.description,
          photoUrl: input.photoUrl,
          status: "open",
        });
        return { id, success: true };
      }),
  }),

  documents: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getDocumentsByUser(ctx.user.id);
    }),
    listByApplication: protectedProcedure
      .input(z.object({ applicationId: z.number() }))
      .query(async ({ input, ctx }) => {
        const docs = await db.getDocumentsByUser(ctx.user.id);
        return docs.filter((d: any) => d.applicationId === input.applicationId);
      }),
    upload: protectedProcedure
      .input(z.object({
        type: z.enum(["id_document", "payslip", "proof_of_address", "bank_statement", "contract", "other"]),
        fileName: z.string(),
        base64Data: z.string(),
        mimeType: z.string().default("application/pdf"),
        applicationId: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        // Decode base64 to buffer
        const buffer = Buffer.from(input.base64Data, "base64");
        // Generate unique key
        const suffix = Math.random().toString(36).substring(2, 10);
        const ext = input.fileName.split(".").pop() || "pdf";
        const storageKey = `documents/${ctx.user.id}/${input.type}-${suffix}.${ext}`;
        // Upload to S3
        const { url } = await storagePut(storageKey, buffer, input.mimeType);
        // Save metadata to DB
        const id = await db.createDocument({
          userId: ctx.user.id,
          type: input.type,
          fileName: input.fileName,
          fileUrl: url,
          applicationId: input.applicationId,
          status: "pending",
        });
        return { id, url, success: true };
      }),
    create: protectedProcedure
      .input(z.object({
        type: z.enum(["id_document", "payslip", "proof_of_address", "bank_statement", "contract", "other"]),
        fileName: z.string(),
        fileUrl: z.string(),
        applicationId: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.createDocument({
          userId: ctx.user.id,
          type: input.type,
          fileName: input.fileName,
          fileUrl: input.fileUrl,
          applicationId: input.applicationId,
          status: "pending",
        });
        return { id, success: true };
      }),
  }),

  support: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getSupportTicketsByUser(ctx.user.id);
    }),
    create: protectedProcedure
      .input(z.object({
        subject: z.string().min(5).max(255),
        description: z.string().min(10),
        category: z.enum(["billing", "vehicle", "insurance", "maintenance", "account", "other"]),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.createSupportTicket({
          userId: ctx.user.id,
          subject: input.subject,
          description: input.description,
          category: input.category,
          status: "open",
        });
        return { id, success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
