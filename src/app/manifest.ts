import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MEOWIIUM — IIUM Campus Cat Map",
    short_name: "MEOWIIUM",
    description:
      "Interactive 3D map of IIUM Gombak campus cats and feeding stations.",
    start_url: "/",
    display: "standalone",
    background_color: "#0F766E",
    theme_color: "#0F766E",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
