import type { NextConfig } from "next";

// One canonical host for search engines and AI crawlers. www and the Railway
// service URL otherwise serve full duplicate copies of every page. /api is left
// alone so webhooks and API callers are never redirected (a 301 turns POST into GET).
const DUPLICATE_HOSTS = "(www\\.summitautomates\\.com|summitautomates-production\\.up\\.railway\\.app)";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "host", value: DUPLICATE_HOSTS }],
        destination: "https://summitautomates.com/",
        permanent: true,
      },
      {
        source: "/:path((?!api(?:/|$)).+)",
        has: [{ type: "host", value: DUPLICATE_HOSTS }],
        destination: "https://summitautomates.com/:path",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
