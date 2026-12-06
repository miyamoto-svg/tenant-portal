import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ログインした人ごとに中身が変わる画面が多いので、Cache Components は使わない
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      // prompts/*.md を、文字列として import できるようにする（src/lib/llm.ts で使う）
      "*.md": { type: "text" },
    },
  },
};

export default nextConfig;

import("@opennextjs/cloudflare").then((m) => m.initOpenNextCloudflareForDev());
