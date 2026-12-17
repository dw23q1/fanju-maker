import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 全站都是按登录用户动态渲染，暂不启用 Cache Components
  cacheComponents: false,
  serverExternalPackages: ["better-sqlite3"],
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
