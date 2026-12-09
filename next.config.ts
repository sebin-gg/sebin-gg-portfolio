import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // The app has two root layouts — (root) for English and [locale] for
    // hi/ml — so Next cannot compose a global 404 from a single root layout.
    // globalNotFound hands unmatched URLs (and notFound() bubbles that reach
    // the root, e.g. invalid locale segments) to app/global-not-found.tsx,
    // which ships its own full HTML document.
    globalNotFound: true,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/resume.pdf",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, must-revalidate" }],
      },
      {
        // The Indic faces are preloaded on /hi and /ml. public/ defaults to
        // max-age=0, so without this a repeat visit revalidates the font it
        // already has. The -v1 suffix is the cache-busting step: rename the
        // file (and its @font-face src) when the subset changes.
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
