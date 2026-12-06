import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true }, // 「@/」で始まる import を解決する
  plugins: [
    {
      // prompts/*.md を文字列として読み込む（next.config.ts の turbopack.rules と同じ動き）
      name: "markdown-as-text",
      transform(code, id) {
        if (id.endsWith(".md"))
          return `export default ${JSON.stringify(code)};`;
      },
    },
  ],
  test: {
    environment: "node",
  },
});
