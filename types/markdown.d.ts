// prompts/*.md を import すると、ファイルの中身が文字列で届く（next.config.ts と vitest.config.mts で設定）
declare module "*.md" {
  const text: string;
  export default text;
}
