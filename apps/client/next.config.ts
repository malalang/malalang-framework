import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@malalang/contracts", "@malalang/supabase"],
};

export default nextConfig;
