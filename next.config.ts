import type { NextConfig } from "next";
const apiBase = process.env.METRIK_API_URL?.replace(/\/+$/, "").replace(/\/api$/, "");
const config: NextConfig = {
  devIndicators: false,
  async rewrites() {
    return { beforeFiles: apiBase ? [{ source: "/api/:path*", destination: `${apiBase}/api/:path*` }] : [] };
  }
};
export default config;
