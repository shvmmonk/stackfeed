import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "mlhusercontent.com" },
      { protocol: "https", hostname: "d112y698adiu2z.cloudfront.net" },
    ],
  },
};

export default nextConfig;