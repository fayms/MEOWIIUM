import { describe, expect, it } from "vitest";
import {
  INTERACTION_RADIUS_METERS,
  RADAR_SWEEP_RADIUS_METERS,
  computeBearingDegrees,
  formatDistanceMeters,
  haversineDistanceMeters,
} from "@/lib/geo";

describe("geo utilities", () => {
  it("exports expected explorer radar constants", () => {
    expect(INTERACTION_RADIUS_METERS).toBe(40);
    expect(RADAR_SWEEP_RADIUS_METERS).toBe(150);
  });

  it("computes symmetric Haversine distance on IIUM Gombak campus", () => {
    expect(haversineDistanceMeters(3.2505, 101.7346, 3.2505, 101.7346)).toBe(0);

    // SHAS Mosque to Dar al-Hikmah Library is roughly ~130m - ~250m
    const d1 = haversineDistanceMeters(3.2505, 101.7346, 3.2516, 101.7358);
    const d2 = haversineDistanceMeters(3.2516, 101.7358, 3.2505, 101.7346);
    expect(d1).toBeGreaterThan(120);
    expect(d1).toBeLessThan(260);
    expect(Math.abs(d1 - d2)).toBeLessThan(0.001);
  });

  it("computes cardinal bearings in degrees [0, 360)", () => {
    expect(computeBearingDegrees(3.25, 101.73, 3.26, 101.73)).toBeCloseTo(0, 1);
    expect(computeBearingDegrees(3.25, 101.73, 3.25, 101.74)).toBeCloseTo(90, 1);
    expect(computeBearingDegrees(3.26, 101.73, 3.25, 101.73)).toBeCloseTo(180, 1);
    expect(computeBearingDegrees(3.25, 101.74, 3.25, 101.73)).toBeCloseTo(270, 1);
  });

  it("formats short and long distances cleanly", () => {
    expect(formatDistanceMeters(0.2)).toBe("1m");
    expect(formatDistanceMeters(42.4)).toBe("42m");
    expect(formatDistanceMeters(999)).toBe("999m");
    expect(formatDistanceMeters(1250)).toBe("1.3km");
    expect(formatDistanceMeters(Number.NaN)).toBe("—");
  });
});
