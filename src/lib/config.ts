import { getCloudflareContext } from "@opennextjs/cloudflare";

// ログインの期限の日数（wrangler.jsonc の vars、手元では .dev.vars の SESSION_DAYS）。
// 数字として読めないときは 30 日にする
export function getSessionDays(): number {
  const days = Number(getCloudflareContext().env.SESSION_DAYS);
  return Number.isInteger(days) && days > 0 ? days : 30;
}
