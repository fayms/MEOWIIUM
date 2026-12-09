export type GraphicsQualityMode = "performance" | "balanced" | "ultra";

export function getTargetPixelRatio(mode: GraphicsQualityMode): number {
  const rawDpr =
    typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  if (mode === "performance") return 1;
  if (mode === "balanced") return Math.min(rawDpr, 1.5);
  return Math.min(rawDpr, 2);
}

export function getDefaultGraphicsQuality(): GraphicsQualityMode {
  if (typeof window !== "undefined") {
    if (
      window.innerWidth < 768 ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return "performance";
    }
  }
  return "balanced";
}
