import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cn, dataUrlToBlob, formatTimeAgo, generateId } from "@/lib/utils";

describe("utils", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("cn", () => {
    it("merges Tailwind classes and resolves conflicting utilities", () => {
      expect(cn("px-2 py-1 text-sm", "px-4 font-bold", false && "hidden")).toBe(
        "py-1 text-sm px-4 font-bold"
      );
    });
  });

  describe("formatTimeAgo", () => {
    it("handles recent, invalid, and future timestamps", () => {
      expect(formatTimeAgo("2026-12-10T11:59:45.000Z")).toBe("just now");
      expect(formatTimeAgo("2026-12-10T12:05:00.000Z")).toBe("just now");
      expect(formatTimeAgo("not-a-date")).toBe("just now");
    });

    it("formats minutes, hours, days, and localized dates >= 30 days", () => {
      expect(formatTimeAgo("2026-12-10T11:45:00.000Z")).toBe("15m ago");
      expect(formatTimeAgo("2026-12-10T09:00:00.000Z")).toBe("3h ago");
      expect(formatTimeAgo("2026-12-06T12:00:00.000Z")).toBe("4d ago");
      expect(formatTimeAgo("2026-10-01T12:00:00.000Z")).toContain("Oct");
    });
  });

  describe("dataUrlToBlob", () => {
    it("extracts MIME type and decodes base64 payloads", () => {
      const payload = Buffer.from("meow-iium-test").toString("base64");
      const pngBlob = dataUrlToBlob(`data:image/png;base64,${payload}`);
      expect(pngBlob.type).toBe("image/png");
      expect(pngBlob.size).toBe(14);

      const webpBlob = dataUrlToBlob(`data:image/webp;base64,${payload}`);
      expect(webpBlob.type).toBe("image/webp");
      expect(webpBlob.size).toBe(14);
    });
  });

  describe("generateId", () => {
    it("generates unique non-empty identifiers", () => {
      const a = generateId("cat");
      const b = generateId("cat");
      expect(a).toBeTruthy();
      expect(b).toBeTruthy();
      expect(a).not.toBe(b);
    });
  });
});
