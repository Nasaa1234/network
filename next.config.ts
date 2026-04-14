import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /** Static HTML in `out/` for Firebase Hosting (classic). */
  output: "export",
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
