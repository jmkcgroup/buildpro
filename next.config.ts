import type { NextConfig } from "next";

process.env.TZ = "Asia/Kolkata";

const nextConfig: NextConfig = {
  output: "standalone",
  // Uploaded files of the backend, served from this site
  async rewrites() {
    return [{ source: "/uploads/:path*", destination: `${process.env.STRAPI_URL ?? "http://localhost:1337"}/uploads/:path*` }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
