import { describe, it, expect, vi } from "vitest";

// データベースは、本物の代わりに、テストで決めたものを使う
vi.mock("@/src/lib/db", () => ({ getDb: vi.fn() }));

import { getDb } from "@/src/lib/db";
import { groupFaqs, listFaqs } from "@/src/lib/faqs";

const YURAKU = 1;
const OTEMACHI = 2;

type Row = { id: number; building_id: number; category: string; question: string; answer: string };

// 見本のデータ（seed/buildings.json）と同じ中身。id は登録した順
const seedFaqs: Row[] = [
  { id: 1, building_id: YURAKU, category: "空調", question: "土曜日も空調は使えますか？", answer: "事務所の空調は、土曜日は9:00〜15:00です。日曜日はありません。" },
  { id: 2, building_id: YURAKU, category: "ゴミ", question: "ゴミはどこに出せばいいですか？", answer: "地下2階の塵芥処理室に直接お持ちください。" },
  { id: 3, building_id: YURAKU, category: "入退館", question: "夜遅くにビルに入るには？", answer: "閉館後は1階北側の通用口から、インターホンで係員を呼び出して入ります。" },
  { id: 4, building_id: OTEMACHI, category: "停電", question: "全館停電はいつありますか？", answer: "法定点検のため、毎年1月の最終日曜日に全館停電があります。" },
  { id: 5, building_id: OTEMACHI, category: "共用施設", question: "フィットネスジムは何時まで使えますか？", answer: "平日は7:00〜20:30です（最終受付は20:00）。" },
  { id: 6, building_id: OTEMACHI, category: "ゴミ", question: "ゴミの分け方は？", answer: "ビルの分別表に従って分け、ゴミ処理室に出します。" },
];

// faqs を building_id で絞って id の順に返す、にせのデータベース。送られた SQL と値は calls に残る
function useFaqDb(rows: Row[]) {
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
          const results = sql.includes("FROM faqs")
            ? rows
                .filter((r) => r.building_id === values[0])
                .sort((a, b) => a.id - b.id)
                .map(({ id, category, question, answer }) => ({ id, category, question, answer }))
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

describe("listFaqs（ログインしたビルのよくある質問を、分類ごとにまとめる）", () => {
  it("有楽町Aビルなら、空調・ゴミ・入退館の3つの分類に分け、空調の下に「土曜日も空調は使えますか？」がある", async () => {
    useFaqDb(seedFaqs);

    const groups = await listFaqs(YURAKU);

    expect(groups.map((g) => g.category)).toEqual(["空調", "ゴミ", "入退館"]);
    expect(groups[0].faqs).toEqual([
      { id: 1, question: "土曜日も空調は使えますか？", answer: "事務所の空調は、土曜日は9:00〜15:00です。日曜日はありません。" },
    ]);
  });

  it("大手町Aビルなら、大手町Aビルのよくある質問だけを返す", async () => {
    useFaqDb(seedFaqs);

    const groups = await listFaqs(OTEMACHI);

    const questions = groups.flatMap((g) => g.faqs.map((f) => f.question));
    expect(questions).toContain("フィットネスジムは何時まで使えますか？");
    expect(questions).not.toContain("夜遅くにビルに入るには？");
  });

  it("faqs は、ログインしたビルの id を ? と bind で渡して絞り、id の順に並べる", async () => {
    const calls = useFaqDb(seedFaqs);

    await listFaqs(OTEMACHI);

    expect(calls).toHaveLength(1);
    expect(calls[0].sql).toContain("FROM faqs");
    expect(calls[0].sql).toMatch(/building_id\s*=\s*\?/);
    expect(calls[0].sql).toMatch(/ORDER BY id/i);
    expect(calls[0].values).toEqual([OTEMACHI]);
  });

  it("よくある質問が1件もなければ、空の一覧を返す", async () => {
    useFaqDb([]);

    expect(await listFaqs(3)).toEqual([]);
  });
});

describe("groupFaqs（分類ごとにまとめる）", () => {
  it("分類は初めて出てきた順に並べ、同じ分類の質問は、離れていても1つにまとめて登録した順に並べる", () => {
    const groups = groupFaqs([
      { id: 1, category: "空調", question: "Q1", answer: "A1" },
      { id: 2, category: "ゴミ", question: "Q2", answer: "A2" },
      { id: 3, category: "空調", question: "Q3", answer: "A3" },
    ]);

    expect(groups).toEqual([
      {
        category: "空調",
        faqs: [
          { id: 1, question: "Q1", answer: "A1" },
          { id: 3, question: "Q3", answer: "A3" },
        ],
      },
      { category: "ゴミ", faqs: [{ id: 2, question: "Q2", answer: "A2" }] },
    ]);
  });
});
