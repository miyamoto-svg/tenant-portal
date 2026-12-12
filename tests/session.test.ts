import { describe, it, expect, vi, beforeEach } from "vitest";
import { createHash } from "node:crypto";
import { fakeDb } from "./fake-db";
import { req } from "./helpers";

// データベースと設定の値は、本物の代わりに、テストで決めたものを使う
vi.mock("@/src/lib/db", () => ({ getDb: vi.fn() }));
vi.mock("@/src/lib/config", () => ({ getSessionDays: () => 30 }));

import { getDb } from "@/src/lib/db";
import { getSession } from "@/src/lib/session";
import { POST, DELETE } from "@/app/api/session/route";

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

// 見本のデータと同じ、有楽町Aビルの行
const yuraku = { id: 1, name: "有楽町Aビル" };

// SQLite の datetime('now') と同じ形（UTC の「YYYY-MM-DD HH:MM:SS」）
const sqliteTime = (d: Date) => d.toISOString().slice(0, 19).replace("T", " ");

// エラーの返事から code を取り出す
async function errorCode(res: Response) {
  const body = (await res.json()) as { error: { code: string } };
  return body.error.code;
}

function useDb(answer: Parameters<typeof fakeDb>[0]) {
  const fake = fakeDb(answer);
  vi.mocked(getDb).mockReturnValue(fake.db);
  return fake;
}

// コードの欄に入れたものを、ハッシュで比べて有楽町Aビルを返すデータベース
function useBuildingsDb() {
  return useDb((sql, values) =>
    sql.includes("FROM buildings") && values[0] === sha256("YURAKU-2026") ? yuraku : null,
  );
}

beforeEach(() => {
  vi.unstubAllEnvs();
});

describe("POST /api/session（ログイン）", () => {
  it("YURAKU-2026 なら 200 と「有楽町Aビル」を返す", async () => {
    useBuildingsDb();

    const res = await POST(req("POST", "/api/session", { code: "YURAKU-2026" }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ building_name: "有楽町Aビル" });
  });

  it("コードの前後の空白は除いて比べる", async () => {
    useBuildingsDb();

    const res = await POST(req("POST", "/api/session", { code: "  YURAKU-2026 " }));

    expect(res.status).toBe(200);
  });

  it("ログインできたら、sessions に行を足し、その id を HttpOnly・SameSite=Lax・30日の Cookie（sid）で返す", async () => {
    const fake = useBuildingsDb();

    const res = await POST(req("POST", "/api/session", { code: "YURAKU-2026" }));

    const insert = fake.calls.find((c) => c.sql.includes("INSERT INTO sessions"));
    expect(insert).toBeDefined();
    const sid = insert!.values[0] as string;
    expect(sid.length).toBeGreaterThanOrEqual(32);
    expect(insert!.values[1]).toBe(1);

    const cookie = res.headers.get("set-cookie")!;
    expect(cookie).toContain(`sid=${sid}`);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Max-Age=2592000/); // 30日 × 24時間 × 60分 × 60秒
    expect(cookie).toMatch(/Path=\//);
  });

  it("手元（本番ではない）では、Cookie に Secure を付けない", async () => {
    vi.stubEnv("NODE_ENV", "development");
    useBuildingsDb();

    const res = await POST(req("POST", "/api/session", { code: "YURAKU-2026" }));

    expect(res.headers.get("set-cookie")).not.toMatch(/Secure/i);
  });

  it("本番では、Cookie に Secure を付ける", async () => {
    vi.stubEnv("NODE_ENV", "production");
    useBuildingsDb();

    const res = await POST(req("POST", "/api/session", { code: "YURAKU-2026" }));

    expect(res.headers.get("set-cookie")).toMatch(/Secure/i);
  });

  it("ログインのたびに、違うセッションの id を作る", async () => {
    const fake = useBuildingsDb();

    await POST(req("POST", "/api/session", { code: "YURAKU-2026" }));
    await POST(req("POST", "/api/session", { code: "YURAKU-2026" }));

    const ids = fake.calls.filter((c) => c.sql.includes("INSERT INTO sessions")).map((c) => c.values[0]);
    expect(ids).toHaveLength(2);
    expect(ids[0]).not.toBe(ids[1]);
  });

  it("違うコード（ABC-0000）なら 401 と INVALID_CODE を返し、決めた文を出す", async () => {
    const fake = useBuildingsDb();

    const res = await POST(req("POST", "/api/session", { code: "ABC-0000" }));

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      error: {
        code: "INVALID_CODE",
        message: "コードが正しくありません。入居のときにお配りしたコードをご確認ください",
      },
    });
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(fake.calls.some((c) => c.sql.includes("INSERT INTO sessions"))).toBe(false);
  });

  it("コードが空なら 401 と INVALID_CODE を返す", async () => {
    useBuildingsDb();

    const res = await POST(req("POST", "/api/session", { code: "   " }));

    expect(res.status).toBe(401);
    expect(await errorCode(res)).toBe("INVALID_CODE");
  });

  it("code が無いなら 401 と INVALID_CODE を返す", async () => {
    useBuildingsDb();

    const res = await POST(req("POST", "/api/session", {}));

    expect(res.status).toBe(401);
    expect(await errorCode(res)).toBe("INVALID_CODE");
  });

  it("送ったものが JSON でないなら 401 と INVALID_CODE を返す", async () => {
    useBuildingsDb();
    const bad = new Request("http://localhost/api/session", { method: "POST", body: "code=YURAKU" });

    const res = await POST(bad);

    expect(res.status).toBe(401);
    expect(await errorCode(res)).toBe("INVALID_CODE");
  });

  it("コードは、そのままではなく SHA-256 のハッシュにしてデータベースで探す", async () => {
    const fake = useBuildingsDb();

    await POST(req("POST", "/api/session", { code: "YURAKU-2026" }));

    const select = fake.calls.find((c) => c.sql.includes("FROM buildings"))!;
    expect(select.values).toEqual([sha256("YURAKU-2026")]);
    expect(select.sql).not.toContain("YURAKU-2026");
  });
});

describe("DELETE /api/session（ログアウト）", () => {
  it("ログインしているなら、そのセッションの行を消し、204 と期限切れの Cookie を返す", async () => {
    const fake = useDb(() => null);

    const res = await DELETE(req("DELETE", "/api/session", undefined, "abc123"));

    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
    const del = fake.calls.find((c) => c.sql.includes("DELETE FROM sessions"));
    expect(del?.values).toEqual(["abc123"]);
    const cookie = res.headers.get("set-cookie")!;
    expect(cookie).toMatch(/^sid=;/);
    expect(cookie).toMatch(/Max-Age=0/);
  });

  it("ログインしていなくても 204 を返す", async () => {
    const fake = useDb(() => null);

    const res = await DELETE(req("DELETE", "/api/session"));

    expect(res.status).toBe(204);
    expect(fake.calls).toHaveLength(0);
  });
});

describe("getSession（ログインの状態を確かめる）", () => {
  const inDays = (days: number) => sqliteTime(new Date(Date.now() + days * 86_400_000));

  it("期限内のセッションなら、セッションの番号とビルを返す", async () => {
    useDb((sql, values) =>
      sql.includes("FROM sessions") && values[0] === "abc123"
        ? {
            id: "abc123",
            building_id: 1,
            building_name: "有楽町Aビル",
            center_phone: "03-0000-0000",
            expires_at: inDays(10),
          }
        : null,
    );

    const session = await getSession("abc123");

    expect(session).toEqual({
      sessionId: "abc123",
      buildingId: 1,
      buildingName: "有楽町Aビル",
      centerPhone: "03-0000-0000",
    });
  });

  it("sid が無いなら null を返す", async () => {
    useDb(() => null);

    expect(await getSession(undefined)).toBeNull();
    expect(await getSession("")).toBeNull();
  });

  it("セッションが見つからないなら null を返す", async () => {
    useDb(() => null);

    expect(await getSession("not-found")).toBeNull();
  });

  it("期限が切れたセッションなら null を返す", async () => {
    useDb(() => ({
      id: "old",
      building_id: 1,
      building_name: "有楽町Aビル",
      center_phone: "03-0000-0000",
      expires_at: inDays(-1),
    }));

    expect(await getSession("old")).toBeNull();
  });

  it("ログインで作った Cookie の sid で、ログインしたビルが分かる", async () => {
    // ログインで INSERT された行（id, building_id, expires_at）を覚えておき、getSession で返す
    const rows = new Map<string, { building_id: number; expires_at: string }>();
    useDb((sql, values) => {
      if (sql.includes("FROM buildings") && values[0] === sha256("YURAKU-2026")) return yuraku;
      if (sql.includes("INSERT INTO sessions")) {
        rows.set(values[0] as string, { building_id: values[1] as number, expires_at: values[2] as string });
      }
      if (sql.includes("FROM sessions")) {
        const row = rows.get(values[0] as string);
        return row && { id: values[0], ...row, building_name: "有楽町Aビル", center_phone: "03-0000-0000" };
      }
      return null;
    });

    const res = await POST(req("POST", "/api/session", { code: "YURAKU-2026" }));
    const sid = /sid=([^;]+)/.exec(res.headers.get("set-cookie")!)![1];

    const session = await getSession(sid);

    expect(session?.buildingId).toBe(1);
    expect(session?.buildingName).toBe("有楽町Aビル");
  });
});
