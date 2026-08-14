import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StackFeed — Hackathons, tech news & events in one feed",
    short_name: "StackFeed",
    description:
      "A TikTok-style feed for engineers: hackathons, tech news, and CS events with deadlines.",
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}