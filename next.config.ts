import type { NextConfig } from "next";

const PORTFOLIO_API_URL = process.env.PORTFOLIO_API_URL || "http://localhost:8080";

// Halaman lama yang kini digabung ke /portfolio.
const LEGACY_PORTFOLIO_ROUTES = [
  { path: "projects", kind: "project" },
  { path: "experiences", kind: "experience" },
  { path: "tools", kind: "tool" },
];

const nextConfig: NextConfig = {
  experimental: {
    cpus: 2,
  },
  async redirects() {
    return LEGACY_PORTFOLIO_ROUTES.flatMap(({ path, kind }) => [
      { source: `/${path}`, destination: `/portfolio#${path}`, permanent: false },
      {
        source: `/${path}/create`,
        destination: `/portfolio?new=${kind}`,
        permanent: false,
      },
      {
        source: `/${path}/:id/edit`,
        destination: `/portfolio?edit=${kind}&id=:id`,
        permanent: false,
      },
    ]);
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${PORTFOLIO_API_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
