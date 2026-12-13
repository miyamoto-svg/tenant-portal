import { describe, it, expect, vi, beforeEach } from "vitest";
import { req } from "./helpers";

// ログインの確かめ（getSession）、ページ探し、LLM、記録は、本物の代わりに、テストで決めたものを使う。
// readSid など、ほかの部品は本物を使う
vi.mock("@/src/lib/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/src/lib/session")>()),
  getSession: vi.fn(),
}));
vi.mock("@/src/lib/search", () => ({ searchPages: vi.fn() }));
vi.mock("@/src/lib/llm", () => ({ generateAnswer: vi.fn() }));
vi.mock("@/src/lib/inquiries", () => ({ recordInquiry: vi.fn() }));

import { getSession } from "@/src/lib/session";
import { searchPages } from "@/src/lib/search";
import { generateAnswer } from "@/src/lib/llm";
import { recordInquiry } from "@/src/lib/inquiries";
import { POST } from "@/app/api/ask/route";

const yurakuSession = {
  sessionId: "sid-yuraku",
  buildingId: 1,
  buildingName: "有楽町Aビル",
  centerPhone: "03-0000-0000",
};
const otemachiSession = {
  sessionId: "sid-otemachi",
  buildingId: 2,
  buildingName: "大手町Aビル",
  centerPhone: "03-9999-9999",
};

const airPage = { page: 3, title: "空調時間", content: "土曜日 事務所 9:00~15:00" };

const airAnswer = {
  answer: "土曜日は 9:00~15:00 に空調をご利用いただけます。",
  urgency: "low",
  category: "空調",
  source_page: 3,
};

const REFUSAL_YURAKU =
  "安全のため、ガス・電気・消防設備の操作手順にはお答えできません。管理センター（03-0000-0000）にお問い合わせください。";

// sid が sessionId と同じときだけ、そのセッションを返す
function loginAs(...sessions: (typeof yurakuSession)[]) {
  vi.mocked(getSession).mockImplementation(
    async (sid) => sessions.find((s) => s.sessionId === sid) ?? null,
  );
}

async function errorOf(res: Response) {
  return ((await res.json()) as { error: { code: string; message: string } }).error;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getSession).mockResolvedValue(null);
  vi.mocked(searchPages).mockResolvedValue([airPage]);
  vi.mocked(generateAnswer).mockResolvedValue(airAnswer);
  vi.mocked(recordInquiry).mockResolvedValue(undefined);
});

describe("POST /api/ask（質問して回答を受け取る）", () => {
  it("有楽町Aビルで「土曜日も空調は使えますか？」と聞くと、回答と根拠のページ p.3「空調時間」を、5つの項目だけで返す", async () => {
    loginAs(yurakuSession);

    const res = await POST(req("POST", "/api/ask", { question: "土曜日も空調は使えますか？" }, "sid-yuraku"));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      answer: "土曜日は 9:00~15:00 に空調をご利用いただけます。",
      urgency: "low",
      category: "空調",
      source_page: 3,
      source_title: "空調時間",
    });
  });

  it("ページ探しと LLM には、ログインしたビルの id・探したページ・そのビルの管理センターの電話番号を渡す", async () => {
    loginAs(otemachiSession);

    await POST(req("POST", "/api/ask", { question: "ゴミの分別を教えてください" }, "sid-otemachi"));

    expect(searchPages).toHaveBeenCalledWith(2, "ゴミの分別を教えてください");
    expect(generateAnswer).toHaveBeenCalledTimes(1);
    expect(generateAnswer).toHaveBeenCalledWith({
      question: "ゴミの分別を教えてください",
      pages: [airPage],
      centerPhone: "03-9999-9999",
    });
  });

  it("「分電盤のブレーカーの上げ方は？」には、お断りの文とログインしたビルの電話番号を返し、根拠のページは null", async () => {
    loginAs(yurakuSession);
    vi.mocked(generateAnswer).mockResolvedValue({
      answer: REFUSAL_YURAKU,
      urgency: "medium",
      category: "その他",
      source_page: null,
    });

    const res = await POST(req("POST", "/api/ask", { question: "分電盤のブレーカーの上げ方は？" }, "sid-yuraku"));

    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.answer).toBe(REFUSAL_YURAKU);
    expect(body.source_page).toBeNull();
    expect(body.source_title).toBeNull();
    expect(vi.mocked(generateAnswer).mock.calls[0][0].centerPhone).toBe("03-0000-0000");
  });

  it("質問の電話番号（090-1234-5678）は、伏せてから、ページ探し・LLM・記録に渡す", async () => {
    loginAs(yurakuSession);

    await POST(
      req("POST", "/api/ask", { question: "空調が止まりました。090-1234-5678 に折り返してください" }, "sid-yuraku"),
    );

    const toLlm = vi.mocked(generateAnswer).mock.calls[0][0].question;
    expect(toLlm).not.toContain("090-1234-5678");
    expect(toLlm).toBe("空調が止まりました。[電話番号] に折り返してください");
    expect(vi.mocked(searchPages).mock.calls[0][1]).not.toContain("090-1234-5678");
    expect(vi.mocked(recordInquiry).mock.calls[0][0].question).not.toContain("090-1234-5678");
  });

  it("質問のメールアドレスは、伏せてから LLM に渡す", async () => {
    loginAs(yurakuSession);

    await POST(req("POST", "/api/ask", { question: "返事は taro.yamada@example.co.jp にください" }, "sid-yuraku"));

    expect(vi.mocked(generateAnswer).mock.calls[0][0].question).toBe("返事は [メール] にください");
  });

  it("質問と回答を、ログインしたビルとセッションの記録として残す", async () => {
    loginAs(yurakuSession);

    await POST(req("POST", "/api/ask", { question: "土曜日も空調は使えますか？" }, "sid-yuraku"));

    expect(recordInquiry).toHaveBeenCalledWith({
      buildingId: 1,
      sessionId: "sid-yuraku",
      question: "土曜日も空調は使えますか？",
      answer: airAnswer,
    });
  });

  it("記録に失敗しても、回答は 200 で返す", async () => {
    loginAs(yurakuSession);
    vi.mocked(recordInquiry).mockRejectedValue(new Error("D1 is down"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await POST(req("POST", "/api/ask", { question: "土曜日も空調は使えますか？" }, "sid-yuraku"));

    expect(res.status).toBe(200);
  });

  it("LLM が探したページに無いページ番号を返したら、source_page と source_title を null にする", async () => {
    loginAs(yurakuSession);
    vi.mocked(generateAnswer).mockResolvedValue({ ...airAnswer, source_page: 99 });

    const res = await POST(req("POST", "/api/ask", { question: "土曜日も空調は使えますか？" }, "sid-yuraku"));

    const body = (await res.json()) as Record<string, unknown>;
    expect(body.source_page).toBeNull();
    expect(body.source_title).toBeNull();
  });
});

describe("POST /api/ask の入力の確かめ（400 INVALID_QUESTION）", () => {
  it("空の質問なら、ログインしていなくても 400 と INVALID_QUESTION を返す", async () => {
    const res = await POST(req("POST", "/api/ask", { question: "" }));

    expect(res.status).toBe(400);
    expect((await errorOf(res)).code).toBe("INVALID_QUESTION");
  });

  it("空白だけの質問なら 400 と INVALID_QUESTION を返す", async () => {
    loginAs(yurakuSession);

    const res = await POST(req("POST", "/api/ask", { question: " 　\n " }, "sid-yuraku"));

    expect(res.status).toBe(400);
    expect((await errorOf(res)).code).toBe("INVALID_QUESTION");
  });

  it("上限より1文字長い（501文字の）質問なら 400 と INVALID_QUESTION を返し、LLM を呼ばない", async () => {
    loginAs(yurakuSession);

    const res = await POST(req("POST", "/api/ask", { question: "あ".repeat(501) }, "sid-yuraku"));

    expect(res.status).toBe(400);
    expect((await errorOf(res)).code).toBe("INVALID_QUESTION");
    expect(generateAnswer).not.toHaveBeenCalled();
  });

  it("上限ちょうど（500文字）の質問は受け付ける（前後の空白は数えない）", async () => {
    loginAs(yurakuSession);

    const res = await POST(req("POST", "/api/ask", { question: `  ${"あ".repeat(500)}  ` }, "sid-yuraku"));

    expect(res.status).toBe(200);
  });

  it("question が無い・文字でない・JSON でないなら 400 と INVALID_QUESTION を返す", async () => {
    loginAs(yurakuSession);
    const notJson = new Request("http://localhost/api/ask", {
      method: "POST",
      headers: { cookie: "sid=sid-yuraku" },
      body: "question=hello",
    });

    for (const res of [
      await POST(req("POST", "/api/ask", {}, "sid-yuraku")),
      await POST(req("POST", "/api/ask", { question: 123 }, "sid-yuraku")),
      await POST(notJson),
    ]) {
      expect(res.status).toBe(400);
      expect((await errorOf(res)).code).toBe("INVALID_QUESTION");
    }
  });
});

describe("POST /api/ask のログインの確かめ（401 NOT_LOGGED_IN）", () => {
  it("ログインしていなければ 401 と NOT_LOGGED_IN を返し、ページ探しも LLM も呼ばない", async () => {
    const res = await POST(req("POST", "/api/ask", { question: "土曜日も空調は使えますか？" }));

    expect(res.status).toBe(401);
    expect((await errorOf(res)).code).toBe("NOT_LOGGED_IN");
    expect(searchPages).not.toHaveBeenCalled();
    expect(generateAnswer).not.toHaveBeenCalled();
  });

  it("セッションが見つからない・期限切れ（getSession が null）なら 401 と NOT_LOGGED_IN を返す", async () => {
    loginAs(yurakuSession);

    const res = await POST(req("POST", "/api/ask", { question: "土曜日も空調は使えますか？" }, "expired-sid"));

    expect(res.status).toBe(401);
    expect((await errorOf(res)).code).toBe("NOT_LOGGED_IN");
  });
});

describe("POST /api/ask の LLM のエラー（503 LLM_UNAVAILABLE）", () => {
  it("LLM が使えないときは 503 と LLM_UNAVAILABLE を返し、中のエラーの文は見せない", async () => {
    loginAs(yurakuSession);
    vi.mocked(generateAnswer).mockRejectedValue(new Error("529 overloaded_error secret-detail"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await POST(req("POST", "/api/ask", { question: "土曜日も空調は使えますか？" }, "sid-yuraku"));

    expect(res.status).toBe(503);
    const error = await errorOf(res);
    expect(error.code).toBe("LLM_UNAVAILABLE");
    expect(error.message).not.toContain("secret-detail");
    expect(recordInquiry).not.toHaveBeenCalled();
  });

  it("LLM の回答の形が違う（urgency が決めた3つ以外）ときは 503 と LLM_UNAVAILABLE を返す", async () => {
    loginAs(yurakuSession);
    vi.mocked(generateAnswer).mockResolvedValue({ ...airAnswer, urgency: "urgent" });

    const res = await POST(req("POST", "/api/ask", { question: "土曜日も空調は使えますか？" }, "sid-yuraku"));

    expect(res.status).toBe(503);
    expect((await errorOf(res)).code).toBe("LLM_UNAVAILABLE");
  });

  it("LLM の回答に、決めていない項目が混じっているときも 503 を返す", async () => {
    loginAs(yurakuSession);
    vi.mocked(generateAnswer).mockResolvedValue({ ...airAnswer, extra: "x" });

    const res = await POST(req("POST", "/api/ask", { question: "土曜日も空調は使えますか？" }, "sid-yuraku"));

    expect(res.status).toBe(503);
  });
});
