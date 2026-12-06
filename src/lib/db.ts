import { getCloudflareContext } from "@opennextjs/cloudflare";

// D1 のデータベースを返す。wrangler.jsonc の d1_databases に書いた binding（DB）の名前で受け取る。
// Cloudflare の中でつながるので、データベースの鍵やパスワードは要らない
export function getDb(): D1Database {
  return getCloudflareContext().env.DB;
}
