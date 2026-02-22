import { describe, it, expect } from "vitest";
import * as fs from "fs";
import * as path from "path";

describe("Document Upload Feature", () => {
  const projectRoot = path.resolve(__dirname, "..");

  describe("Document upload screen", () => {
    const docScreenPath = path.join(projectRoot, "app/apply/documents.tsx");
    const content = fs.readFileSync(docScreenPath, "utf-8");

    it("exists as a screen in the apply flow", () => {
      expect(fs.existsSync(docScreenPath)).toBe(true);
    });

    it("supports all four document types", () => {
      expect(content).toContain("id_document");
      expect(content).toContain("payslip");
      expect(content).toContain("bank_statement");
      expect(content).toContain("proof_of_address");
    });

    it("uses expo-document-picker for file selection", () => {
      expect(content).toContain("expo-document-picker");
      expect(content).toContain("getDocumentAsync");
    });

    it("reads files as base64 for upload", () => {
      expect(content).toContain("base64");
      expect(content).toContain("readAsStringAsync");
    });

    it("has a submit application button", () => {
      expect(content).toContain("Submit Application");
    });

    it("has a skip option for incomplete documents", () => {
      expect(content).toContain("Submit Without All Documents");
    });

    it("requires 3 bank statements", () => {
      expect(content).toContain("maxFiles: 3");
    });

    it("shows step 6 of 6", () => {
      expect(content).toContain("Step 6 of 6");
    });
  });

  describe("Apply layout includes documents route", () => {
    const layoutPath = path.join(projectRoot, "app/apply/_layout.tsx");
    const content = fs.readFileSync(layoutPath, "utf-8");

    it("has a documents screen registered", () => {
      expect(content).toContain('name="documents"');
      expect(content).toContain("Upload Documents");
    });
  });

  describe("Server router has upload endpoint", () => {
    const routerPath = path.join(projectRoot, "server/routers.ts");
    const content = fs.readFileSync(routerPath, "utf-8");

    it("has an upload mutation for documents", () => {
      expect(content).toContain("upload: protectedProcedure");
      expect(content).toContain("base64Data");
      expect(content).toContain("storagePut");
    });

    it("has a listByApplication query", () => {
      expect(content).toContain("listByApplication: protectedProcedure");
    });
  });

  describe("Review screen navigates to documents", () => {
    const reviewPath = path.join(projectRoot, "app/apply/review.tsx");
    const content = fs.readFileSync(reviewPath, "utf-8");

    it("navigates to documents instead of submitting directly", () => {
      expect(content).toContain("/apply/documents");
      expect(content).toContain("Continue to Documents");
    });

    it("shows step 5 of 6", () => {
      expect(content).toContain("Step 5 of 6");
    });
  });

  describe("Step indicators are consistent across all apply screens", () => {
    const screens = [
      { file: "personal.tsx", step: "Step 1 of 6" },
      { file: "address.tsx", step: "Step 2 of 6" },
      { file: "employment.tsx", step: "Step 3 of 6" },
      { file: "vehicle-select.tsx", step: "Step 4 of 6" },
      { file: "review.tsx", step: "Step 5 of 6" },
      { file: "documents.tsx", step: "Step 6 of 6" },
    ];

    screens.forEach(({ file, step }) => {
      it(`${file} shows "${step}"`, () => {
        const content = fs.readFileSync(path.join(projectRoot, "app/apply", file), "utf-8");
        expect(content).toContain(step);
      });
    });
  });
});
