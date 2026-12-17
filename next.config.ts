import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The game server (server/index.ts) owns the HTTP listener; Next renders pages.
};

export default nextConfig;
