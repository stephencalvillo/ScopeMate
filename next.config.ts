import type { NextConfig } from "next";
import { getClerkProxyUrl } from "./lib/clerk/proxy-url";

const clerkProxyUrl = getClerkProxyUrl();

const nextConfig: NextConfig = {
  ...(clerkProxyUrl && !process.env.NEXT_PUBLIC_CLERK_PROXY_URL
    ? {
        env: {
          NEXT_PUBLIC_CLERK_PROXY_URL: clerkProxyUrl,
        },
      }
    : {}),
  experimental: {
    // Keep a page you just left for 30 seconds, so going back to it is instant.
    // components/navigation/smooth-navigation.tsx refreshes it after a save.
    staleTimes: { dynamic: 30 },
    serverActions: {
      allowedOrigins: [
        "scopebuddy.ai",
        "www.scopebuddy.ai",
        "myscopemate.ai",
        "localhost:3000",
      ],
    },
  },
  async headers() {
    return [
      {
        source: "/adminpanel/preview/:path*",
        headers: [
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.scopebuddy.ai" }],
        destination: "https://scopebuddy.ai/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.myscopemate.ai" }],
        destination: "https://scopebuddy.ai/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "myscopemate.ai" }],
        destination: "https://scopebuddy.ai/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
