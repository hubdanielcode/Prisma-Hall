import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */

  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },

  serverExternalPackages: ["pg"],

  experimental: {
    serverActions: {
      bodySizeLimit: "4.5mb",
    },
  },

  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
