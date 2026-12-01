import type { NextConfig } from "next";

// Todas las pantallas dependen del usuario que inició sesión (datos dinámicos),
// por eso no se activa cacheComponents.
const nextConfig: NextConfig = {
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
