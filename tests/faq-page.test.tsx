// @vitest-environment jsdom
// ↑ このファイルだけ、ブラウザの画面の代わり（jsdom）の中でテストする

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";

// Next.js の Cookie・画面の移動、ログインの確かめ、よくある質問の取り出しは、本物の代わりにテストで決めたものを使う
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
  useRouter: vi.fn(() => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() })),
}));
vi.mock("@/src/lib/session", () => ({ SESSION_COOKIE: "sid", getSession: vi.fn() }));
vi.mock("@/src/lib/faqs", () => ({ listFaqs: vi.fn() }));

import { cookies } from "next/headers";
import { getSession, type Session } from "@/src/lib/session";
import { listFaqs, type FaqGroup } from "@/src/lib/faqs";
import AskPage from "@/app/ask/page";

const yuraku: Session = { sessionId: "s".repeat(32), buildingId: 1, buildingName: "有楽町Aビル", centerPhone: "03-0000-0000" };
const otemachi: Session = { sessionId: "t".repeat(32), buildingId: 2, buildingName: "大手町Aビル", centerPhone: "03-9999-9999" };

// ビルの id ごとの、よくある質問（見本のデータと同じ中身）
const FAQS: Record<number, FaqGroup[]> = {
  1: [
    { category: "空調", faqs: [{ id: 1, question: "土曜日も空調は使えますか？", answer: "事務所の空調は、土曜日は9:00〜15:00です。日曜日はありません。" }] },
    { category: "ゴミ", faqs: [{ id: 2, question: "ゴミはどこに出せばいいですか？", answer: "地下2階の塵芥処理室に直接お持ちください。" }] },
    { category: "入退館", faqs: [{ id: 3, question: "夜遅くにビルに入るには？", answer: "閉館後は1階北側の通用口から、インターホンで係員を呼び出して入ります。" }] },
  ],
  2: [
    { category: "停電", faqs: [{ id: 4, question: "全館停電はいつありますか？", answer: "法定点検のため、毎年1月の最終日曜日に全館停電があります。" }] },
    { category: "共用施設", faqs: [{ id: 5, question: "フィットネスジムは何時まで使えますか？", answer: "平日は7:00〜20:30です（最終受付は20:00）。" }] },
    { category: "ゴミ", faqs: [{ id: 6, question: "ゴミの分け方は？", answer: "ビルの分別表に従って分け、ゴミ処理室に出します。" }] },
  ],
  3: [],
};

function loggedIn(session: Session) {
  vi.mocked(cookies).mockResolvedValue({ get: () => ({ value: session.sessionId }) } as never);
  vi.mocked(getSession).mockResolvedValue(session);
}

// 相談する画面の「よくある質問」の部分
async function openFaqs() {
  render(await AskPage());
  return screen.getByRole("region", { name: "よくある質問" });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listFaqs).mockImplementation(async (buildingId: number) => FAQS[buildingId] ?? []);
});

afterEach(() => {
  cleanup();
});

describe("相談する（/ask）のよくある質問", () => {
  it("有楽町Aビルなら、空調・ゴミ・入退館の分類の見出しがあり、空調の下に「土曜日も空調は使えますか？」がある", async () => {
    loggedIn(yuraku);

    const faqs = await openFaqs();

    const headings = within(faqs).getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(headings).toEqual(["空調", "ゴミ", "入退館"]);
    const air = within(faqs).getByRole("group", { name: "空調" });
    expect(within(air).getByText("土曜日も空調は使えますか？")).toBeDefined();
    expect(listFaqs).toHaveBeenCalledWith(1);
  });

  it("質問を押すと、その下に答えが開く", async () => {
    loggedIn(yuraku);

    const faqs = await openFaqs();

    const summary = within(faqs).getByText("土曜日も空調は使えますか？");
    const details = summary.closest("details")!;
    expect(details.open).toBe(false);
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    expect(within(details).getByText("事務所の空調は、土曜日は9:00〜15:00です。日曜日はありません。")).toBeDefined();
  });

  it("大手町Aビルなら、大手町Aビルのよくある質問だけを出し、有楽町Aビルの質問は出さない", async () => {
    loggedIn(otemachi);

    const faqs = await openFaqs();

    expect(within(faqs).getByText("フィットネスジムは何時まで使えますか？")).toBeDefined();
    expect(within(faqs).queryByText("夜遅くにビルに入るには？")).toBeNull();
    expect(listFaqs).toHaveBeenCalledWith(2);
  });

  it("よくある質問が1件もないビルなら、「よくある質問はまだありません」と出す", async () => {
    loggedIn({ ...yuraku, buildingId: 3, buildingName: "丸の内Aビル" });

    const faqs = await openFaqs();

    expect(within(faqs).getByText("よくある質問はまだありません")).toBeDefined();
  });
});
