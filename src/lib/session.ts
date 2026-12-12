import { getDb } from "@/src/lib/db";

// ログインを覚えておく Cookie の名前
export const SESSION_COOKIE = "sid";

// ログインしているときに分かること
export type Session = {
  sessionId: string;
  buildingId: number;
  buildingName: string;
  centerPhone: string | null;
};

// コードを SHA-256 のハッシュ（16進数）にする。表には、このハッシュだけを入れてある（scripts/seed.mts と同じ方法）
export async function hashCode(code: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
  return toHex(new Uint8Array(bytes));
}

// コードに合うビルを探す。見つからなければ null
export async function findBuildingByCode(code: string): Promise<{ id: number; name: string } | null> {
  const hash = await hashCode(code);
  return getDb()
    .prepare("SELECT id, name FROM buildings WHERE access_code_hash = ?")
    .bind(hash)
    .first<{ id: number; name: string }>();
}

// sessions に行を足し、セッションの id を返す。id は推測されにくい長い文字列（32バイトの乱数）
export async function createSession(buildingId: number, days: number): Promise<string> {
  const id = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const expiresAt = toSqliteTime(new Date(Date.now() + days * 86_400_000));
  await getDb()
    .prepare("INSERT INTO sessions (id, building_id, expires_at) VALUES (?, ?, ?)")
    .bind(id, buildingId, expiresAt)
    .run();
  return id;
}

// ログインの状態を確かめる。期限内なら、セッションの番号とビルを返す。
// sid が無い、セッションが見つからない、期限が切れているときは null
export async function getSession(sid: string | undefined): Promise<Session | null> {
  if (!sid) return null;
  const row = await getDb()
    .prepare(
      `SELECT s.id, s.building_id, s.expires_at, b.name AS building_name, b.center_phone
       FROM sessions s JOIN buildings b ON b.id = s.building_id
       WHERE s.id = ?`,
    )
    .bind(sid)
    .first<{
      id: string;
      building_id: number;
      expires_at: string;
      building_name: string;
      center_phone: string | null;
    }>();
  if (!row || fromSqliteTime(row.expires_at) <= Date.now()) return null;
  return {
    sessionId: row.id,
    buildingId: row.building_id,
    buildingName: row.building_name,
    centerPhone: row.center_phone,
  };
}

// セッションの行を消す（ログアウト）
export async function deleteSession(sid: string): Promise<void> {
  await getDb().prepare("DELETE FROM sessions WHERE id = ?").bind(sid).run();
}

// リクエストの Cookie から sid を取り出す。無ければ undefined
export function readSid(request: Request): string | undefined {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) return rest.join("=") || undefined;
  }
  return undefined;
}

// Set-Cookie の文。HttpOnly（画面のプログラムから読めない）、SameSite=Lax。
// Secure（https のときだけ送る）は本番だけ付ける（手元の http://localhost では送られなくなるため）
export function sessionCookie(sid: string, maxAgeSeconds: number): string {
  const parts = [`${SESSION_COOKIE}=${sid}`, "Path=/", `Max-Age=${maxAgeSeconds}`, "HttpOnly", "SameSite=Lax"];
  if (process.env.NODE_ENV === "production") parts.push("Secure");
  return parts.join("; ");
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// SQLite の datetime('now') と同じ形（UTC の「YYYY-MM-DD HH:MM:SS」）にする
function toSqliteTime(d: Date): string {
  return d.toISOString().slice(0, 19).replace("T", " ");
}

// 「YYYY-MM-DD HH:MM:SS」（UTC）を、ミリ秒の数にする
function fromSqliteTime(s: string): number {
  return Date.parse(`${s.replace(" ", "T")}Z`);
}
