import { describe, it, expect } from "vitest";
import { themeColors } from "../theme.config";

describe("Movara Brand Colors", () => {
  it("should have dark navy primary color", () => {
    expect(themeColors.primary.light).toBe("#1B2444");
    expect(themeColors.primary.dark).toBe("#1B2444");
  });

  it("should have gold accent color", () => {
    expect(themeColors.accent.light).toBe("#C9A84C");
    expect(themeColors.accent.dark).toBe("#C9A84C");
  });

  it("should have dark navy background", () => {
    expect(themeColors.background.light).toBe("#0F1629");
    expect(themeColors.background.dark).toBe("#0F1629");
  });

  it("should have navy surface color", () => {
    expect(themeColors.surface.light).toBe("#1B2444");
    expect(themeColors.surface.dark).toBe("#1B2444");
  });

  it("should have light foreground for readability on dark background", () => {
    expect(themeColors.foreground.light).toBe("#F5F6FA");
    expect(themeColors.foreground.dark).toBe("#F5F6FA");
  });

  it("should have muted color for secondary text", () => {
    expect(themeColors.muted.light).toBe("#8B92A8");
    expect(themeColors.muted.dark).toBe("#8B92A8");
  });

  it("should have navy border color", () => {
    expect(themeColors.border.light).toBe("#2A3358");
    expect(themeColors.border.dark).toBe("#2A3358");
  });

  it("should have all required color tokens", () => {
    const requiredTokens = ["primary", "accent", "background", "surface", "foreground", "muted", "border", "success", "warning", "error"];
    requiredTokens.forEach((token) => {
      expect(themeColors).toHaveProperty(token);
      expect((themeColors as any)[token]).toHaveProperty("light");
      expect((themeColors as any)[token]).toHaveProperty("dark");
    });
  });
});
