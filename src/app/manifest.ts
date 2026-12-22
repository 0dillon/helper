import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Helper",
    short_name: "Helper",
    description: "Post a bill, or swipe to sponsor one.",
    start_url: "/discover",
    display: "standalone",
    background_color: "#f3eeea",
    theme_color: "#f3eeea",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
