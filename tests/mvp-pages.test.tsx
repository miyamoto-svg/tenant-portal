// @vitest-environment jsdom
// ↑ このファイルだけ、ブラウザの画面の代わり（jsdom）の中でテストする

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";

// Next.js の Cookie・画面の移動と、ログインの確かめは、本物の代わりにテストで決めたものを使う
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
  useRouter: vi.fn(),
}));
vi.mock("@/src/lib/session", () => ({ SESSION_COOKIE: "sid", getSession: vi.fn() }));
// よくある質問（ストーリー5）は、このファイルでは確かめないので、空の一覧を返す
vi.mock("@/src/lib/faqs", () => ({ listFaqs: vi.fn(async () => []) }));

import { cookies } from "next/headers";
import { redirect, useRouter } from "next/navigation";
import { getSession, type Session } from "@/src/lib/session";
import Home from "@/app/page";
import AskPage from "@/app/ask/page";

const yurakuSession: Session = {
  sessionId: "s".repeat(32),
  buildingId: 1,
  buildingName: "有楽町Aビル",
  centerPhone: "03-0000-0000",
};

const router = { replace: vi.fn(), refresh: vi.fn(), push: vi.fn() };

function loggedIn(session: Session) {
  vi.mocked(cookies).mockResolvedValue({ get: () => ({ value: session.sessionId }) } as never);
  vi.mocked(getSession).mockResolvedValue(session);
}

// fetch（API を呼ぶ関数）の代わり。決めた状態の番号と中身を返す
function useFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

// 相談する画面を開き、質問を入れて「送る」を押す
async function ask(question: string) {
  render(await AskPage());
  fireEvent.change(screen.getByLabelText("ご質問"), { target: { value: question } });
  fireEvent.click(screen.getByRole("button", { name: "送る" }));
}

const airAnswer = {
  answer: "土曜日は 9:00~15:00 に空調をご利用いただけます。",
  urgency: "low",
  category: "空調",
  source_page: 3,
  source_title: "空調時間",
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(cookies).mockResolvedValue({ get: () => undefined } as never);
  vi.mocked(useRouter).mockReturnValue(router as never);
  vi.mocked(getSession).mockResolvedValue(null);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ホーム（/）", () => {
  it("相談する画面（/ask）への入口と、ログインしたビルの管理センターの電話番号を出す", async () => {
    loggedIn(yurakuSession);

    render(await Home());

    const links = screen.getAllByRole("link");
    expect(links.some((a) => a.getAttribute("href") === "/ask")).toBe(true);
    expect(links.some((a) => a.getAttribute("href") === "tel:03-0000-0000")).toBe(true);
  });

  it("MVP にない画面へのリンクは無い（ホーム・相談する・電話だけ）", async () => {
    loggedIn(yurakuSession);

    render(await Home());

    for (const a of screen.getAllByRole("link")) {
      expect(a.getAttribute("href")).toMatch(/^(\/|\/ask|tel:.+)$/);
    }
  });
});

describe("相談する（/ask）", () => {
  it("ログインしないまま開くなら、ログインの画面（/login）へ移る", async () => {
    await expect(AskPage()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/login");
  });

  it("質問を送ると POST /api/ask に送り、回答・分類・根拠のページ（p.3 空調時間）を出す", async () => {
    loggedIn(yurakuSession);
    const fetchMock = useFetch(200, airAnswer);

    await ask("土曜日も空調は使えますか？");

    expect(await screen.findByText("土曜日は 9:00~15:00 に空調をご利用いただけます。")).toBeDefined();
    expect(screen.getByText("分類：空調")).toBeDefined();
    expect(screen.getByTestId("source").textContent).toBe("p.3 空調時間");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/ask",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ question: "土曜日も空調は使えますか？" }) }),
    );
  });

  it("根拠のページが無い（null）ときは、根拠に「なし」と出す", async () => {
    loggedIn(yurakuSession);
    useFetch(200, { ...airAnswer, source_page: null, source_title: null, category: "その他" });

    await ask("近くのおすすめのランチのお店は？");

    expect((await screen.findByTestId("source")).textContent).toBe("なし");
  });

  it("緊急度が high なら、緊急の文とログインしたビルの電話番号を、回答の上に出す", async () => {
    loggedIn(yurakuSession);
    useFetch(200, { ...airAnswer, answer: "管理センターへご連絡ください。", urgency: "high", category: "水回り" });

    await ask("天井から水が漏れてきて、床が水びたしです");

    const notice = await screen.findByTestId("emergency");
    expect(notice.textContent).toContain("すぐに管理センターへ電話してください");
    expect(notice.querySelector('a[href="tel:03-0000-0000"]')?.textContent).toContain("03-0000-0000");
    const answer = screen.getByText("管理センターへご連絡ください。");
    expect(notice.compareDocumentPosition(answer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("緊急度が low なら、緊急の表示は出さない", async () => {
    loggedIn(yurakuSession);
    useFetch(200, airAnswer);

    await ask("土曜日も空調は使えますか？");

    await screen.findByText("土曜日は 9:00~15:00 に空調をご利用いただけます。");
    expect(screen.queryByTestId("emergency")).toBeNull();
  });

  it("API が 401（ログインが切れた）を返したら、ログインの画面へ移る", async () => {
    loggedIn(yurakuSession);
    useFetch(401, { error: { code: "NOT_LOGGED_IN", message: "ログインしてください" } });

    await ask("土曜日も空調は使えますか？");

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
  });

  it("API が 503 を返したら、エラーの文と管理センターの電話番号を出す", async () => {
    loggedIn(yurakuSession);
    useFetch(503, { error: { code: "LLM_UNAVAILABLE", message: "ただいま回答を作れません" } });

    await ask("土曜日も空調は使えますか？");

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("回答を受け取れませんでした");
    expect(alert.querySelector('a[href="tel:03-0000-0000"]')).not.toBeNull();
  });

  it("質問が空のまま送っても、API を呼ばない", async () => {
    loggedIn(yurakuSession);
    const fetchMock = useFetch(200, airAnswer);

    await ask("   ");

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
