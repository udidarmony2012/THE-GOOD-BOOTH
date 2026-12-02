import type { NextConfig } from "next";

const config: NextConfig = {
  ...(process.env.BOOTH_TEST_BUILD === "1" ? { distDir: ".next-test" } : {}),
  devIndicators: false,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
    ] }];
  },
  turbopack: { root: process.cwd() },
};

export default config;
