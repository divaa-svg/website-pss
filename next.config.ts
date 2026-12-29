import type { NextConfig } from "next";

const ADMIN_PATH = "/m9x7q2z4-r8v3n6w1-p5k2t9";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    const adminSecurityHeaders = [
      { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ];

    return [
      {
        source: ADMIN_PATH,
        headers: adminSecurityHeaders,
      },
      {
        source: `${ADMIN_PATH}/:path*`,
        headers: adminSecurityHeaders,
      },
    ];
  },
};

export default nextConfig;
