import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // These load WASM or do their own file resolution, so leave them unbundled.
  serverExternalPackages: ["@electric-sql/pglite", "happy-dom", "mammoth"],
};

export default nextConfig;
