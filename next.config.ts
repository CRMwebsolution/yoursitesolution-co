import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/admin", destination: "https://yss-ops.vercel.app/", permanent: false },
    ];
  },
  async rewrites() {
    return [
      { source: "/og/shop-desk.png", destination: "/og/shop-desk" },
    ];
  },
};

export default nextConfig;
