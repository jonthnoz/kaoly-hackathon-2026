import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep raw 48 MB CSV/JSONL exports out of Vercel serverless bundles;
  // API routes read only the lean generated JSON indexes in public/data/.
  outputFileTracingExcludes: {
    "*": ["./data/**", "./docs/**", "./plan/**", "./examples/**", "./templates/**"],
  },
  outputFileTracingIncludes: {
    "/api/**": ["./public/data/**"],
  },
};

export default nextConfig;
