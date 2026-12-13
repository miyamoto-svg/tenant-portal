import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// データベースは、本物の代わりに、テストで決めたものを使う
vi.mock("@/src/lib/db", () => ({ getDb: vi.fn() }));

import { getDb } from "@/src/lib/db";
import { bigrams, rankPages, searchPages, type ManualPage } from "@/src/lib/search";

// 見本のデータ（seed/seed.sql）から、manual_pages の行を取り出す。
// ビルの id は、seed.sql で足される順（有楽町Aビル=1、大手町Aビル=2、丸の内Aビル=3）
const BUILDING_IDS: Record<string, number> = { 有楽町Aビル: 1, 大手町Aビル: 2, 丸の内Aビル: 3 };
const YURAKU = 1;
const OTEMACHI = 2;

type Row = ManualPage & { building_id: number };

function loadSeedPages(): Row[] {
  const sql = readFileSync(fileURLToPath(new URL("../seed/seed.sql", import.meta.url)), "utf8");
  const pattern =
    /INSERT INTO manual_pages \(building_id, page, title, content\) VALUES \(\(SELECT id FROM buildings WHERE name = '([^']+)'\), (\d+), '((?:[^']|'')*)', '((?:[^']|'')*)'\);/g;
  const unquote = (s: string) => s.replaceAll("''", "'");
  return [...sql.matchAll(pattern)].map((m) => ({
    building_id: BUILDING_IDS[m[1]],
    page: Number(m[2]),
    title: unquote(m[3]),
    content: unquote(m[4]),
  }));
}

const seedPages = loadSeedPages();

// manual_pages を building_id で絞って返す、にせのデータベース（all に対応）。送られた SQL と値は calls に残る
function useManualDb(rows: Row[]) {
  const calls: { sql: string; values: unknown[] }[] = [];
  const db = {
    prepare(sql: string) {
      let values: unknown[] = [];
      const statement = {
        bind(...args: unknown[]) {
          values = args;
          return statement;
        },
        async all() {
          calls.push({ sql, values });
          const results = sql.includes("FROM manual_pages")
            ? rows
                .filter((r) => r.building_id === values[0])
                .map(({ page, title, content }) => ({ page, title, content }))
            : [];
          return { results, success: true, meta: {} };
        },
      };
      return statement;
    },
  };
  vi.mocked(getDb).mockReturnValue(db as unknown as D1Database);
  return calls;
}

const page = (n: number, title: string, content = ""): ManualPage => ({ page: n, title, content });

describe("searchPages（質問に近いマニュアルのページを探す）", () => {
  it("見本のデータが読めている（3つのビルのページがある）", () => {
    expect(seedPages.filter((r) => r.building_id === YURAKU).length).toBeGreaterThan(0);
    expect(seedPages.filter((r) => r.building_id === OTEMACHI).length).toBeGreaterThan(0);
    expect(seedPages.filter((r) => r.building_id === 3).length).toBeGreaterThan(0);
  });

  it("有楽町Aビルで「土曜日も空調は使えますか？」と聞くと、いちばん近いページは p.3「空調時間」", async () => {
    useManualDb(seedPages);

    const pages = await searchPages(YURAKU, "土曜日も空調は使えますか？");

    expect(pages[0]).toMatchObject({ page: 3, title: "空調時間" });
  });

  it("大手町Aビルで「ゴミの分別を教えてください」と聞くと、いちばん近いページは p.23「11-2 ゴミ分別のお願い」", async () => {
    useManualDb(seedPages);

    const pages = await searchPages(OTEMACHI, "ゴミの分別を教えてください");

    expect(pages[0]).toMatchObject({ page: 23, title: "11-2 ゴミ分別のお願い" });
  });

  it("有楽町Aビルで「ゴミの分別を教えてください」と聞くと、有楽町Aビルのページだけを返す", async () => {
    useManualDb(seedPages);

    const pages = await searchPages(YURAKU, "ゴミの分別を教えてください");

    // 有楽町Aビルの p.16「ゴミ・廃棄物」は、質問と共通する組が「ゴミ」の1点だけなので、0件でもよい
    const yurakuPages = seedPages.filter((r) => r.building_id === YURAKU);
    for (const p of pages) {
      expect(yurakuPages).toContainEqual({ building_id: YURAKU, ...p });
    }
    expect(pages.some((p) => p.title === "11-2 ゴミ分別のお願い")).toBe(false);
  });

  it("有楽町Aビルで「紙ゴミのリサイクル」と聞くと、有楽町Aビルの p.16「ゴミ・廃棄物」を返す", async () => {
    useManualDb(seedPages);

    const pages = await searchPages(YURAKU, "紙ゴミのリサイクル");

    expect(pages[0]).toMatchObject({ page: 16, title: "ゴミ・廃棄物" });
  });

  it("manual_pages は、ログインしたビルの id を ? と bind で渡して絞る", async () => {
    const calls = useManualDb(seedPages);

    await searchPages(OTEMACHI, "ゴミの分別を教えてください");

    expect(calls).toHaveLength(1);
    expect(calls[0].sql).toContain("FROM manual_pages");
    expect(calls[0].sql).toMatch(/building_id\s*=\s*\?/);
    expect(calls[0].values).toEqual([OTEMACHI]);
  });

  it("近いページが無ければ、空の一覧を返す", async () => {
    useManualDb(seedPages);

    expect(await searchPages(YURAKU, "ありがとうございます")).toEqual([]);
  });
});

describe("rankPages（点数の高い順に並べる）", () => {
  it("点数の高い順に、3ページまで返す", () => {
    // 質問の組：空調・調時・時間・間延・延長・長申・申請・請書
    const pages = [
      page(1, "空調"), // 1点 → 返さない
      page(2, "空調時間"), // 空調・調時・時間 = 3点
      page(3, "空調時間延長"), // 空調・調時・時間・間延・延長 = 5点
      page(4, "時間延長"), // 時間・間延・延長 = 3点
      page(5, "延長申請"), // 延長・長申・申請 = 3点
      page(6, "空調時間延長申請書"), // 8点
    ];

    const ranked = rankPages("空調時間延長申請書", pages);

    expect(ranked.map((p) => p.page)).toEqual([6, 3, 2]);
  });

  it("ひらがなだけの組（から、ます など）は数えない", () => {
    const pages = [page(1, "ご案内", "これからおしらせします。よろしくおねがいします")];

    expect(rankPages("これからよろしくおねがいします", pages)).toEqual([]);
  });

  it("点数が2に届かないページは返さず、2ならば返す", () => {
    const pages = [page(1, "空調"), page(2, "空調時")];

    const ranked = rankPages("空調時間", pages);

    expect(ranked.map((p) => p.page)).toEqual([2]);
  });

  it("見出しも本文も、点数に数える", () => {
    // 見出しだけなら 空調 の1点。本文の 時間 も数えて2点になる
    const pages = [page(1, "空調", "時間")];

    expect(rankPages("空調時間", pages).map((p) => p.page)).toEqual([1]);
  });

  it("同じ点数なら、ページの番号の小さい順", () => {
    const pages = [page(5, "空調時間"), page(2, "空調時間")];

    expect(rankPages("空調時間", pages).map((p) => p.page)).toEqual([2, 5]);
  });
});

describe("bigrams（2文字の組を作る）", () => {
  it("空白と句読点は組に入れず、そこで区切る（前後の文字をつないだ組は作らない）", () => {
    expect([...bigrams("空調、時間。 案内")].sort()).toEqual(["時間", "案内", "空調"].sort());
  });

  it("ひらがなだけの組は入れず、漢字やカタカナがまじる組は入れる", () => {
    expect([...bigrams("ゴミの分別")].sort()).toEqual(["の分", "ゴミ", "ミの", "分別"].sort());
    expect([...bigrams("ですか")]).toEqual([]);
  });
});
