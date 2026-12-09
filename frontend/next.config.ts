import path from "path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname),
  devIndicators: false,
  reactStrictMode: false,
  experimental: {
    turbopackFileSystemCacheForDev: false,
    optimizePackageImports: [
      "lucide-react",
      "recharts",
      "@tanstack/react-query",
      "@tanstack/react-table",
    ],
  },
  turbopack: {
    rules: {
      // Only run the Tailwind loader on our own stylesheet. Without this
      // condition the rule also matches next/font's generated CSS and breaks
      // the Google Font URLs ("Can't resolve '@vercel/turbopack-next/...'").
      "*.css": {
        condition: { path: /src[\\/]app[\\/]globals\.css$/ },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "shiftspares.lk",
      },
      {
        protocol: "https",
        hostname: "**.shiftspares.lk",
      },
      {
        protocol: "https",
        hostname: "**.r2.dev",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "http",
        hostname: "localhost",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  async rewrites() {
    const backendUrl = process.env.NEXT_PUBLIC_API_URL
      ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/v1\/?$/, "").replace(
        "http://localhost:",
        "http://127.0.0.1:"
      )
      : "http://127.0.0.1:4000";

    // In production the API lives on the same host (https://shiftspares.lk/api) and the
    // web server routes /api/* straight to the backend app. Proxying to our own
    // origin would loop if a request ever reached Next.js, so skip the rewrite.
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
    if (siteUrl && backendUrl.replace(/\/$/, "") === siteUrl) {
      return [];
    }

    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default withNextIntl(nextConfig);


