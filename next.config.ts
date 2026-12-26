import type { NextConfig } from "next";

// SchoolDesk is a fully client-side demo, so it is exported as static files.
// Set NEXT_PUBLIC_BASE_PATH (for example "/metaract-schooldesk") when hosting
// under a sub-path such as a GitHub Pages project site.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  ...(basePath ? { basePath } : {}),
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
