// @vitest-environment jsdom
// ↑ このファイルだけ、ブラウザの画面の代わり（jsdom）の中でテストする

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";

// Next.js の Cookie・画面の移動と、ログインの確かめは、本物の代わりにテストで決めたものを使う
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("next/navigation", () => ({
  // 本物の redirect は、そこで処理を止める（例外を投げる）ので、同じようにする
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
  useRouter: vi.fn(),
}));
vi.mock("@/src/lib/session", () => ({ SESSION_COOKIE: "sid", getSession: vi.fn() }));

import { cookies } from "next/headers";
import { redirect, useRouter } from "next/navigation";
import { getSession, type Session } from "@/src/lib/session";
import LoginPage from "@/app/login/page";
import Home from "@/app/page";

const yurakuSession: Session = {
  sessionId: "s".repeat(32),
  buildingId: 1,
  buildingName: "有楽町Aビル",
  centerPhone: "03-0000-0000",
};

const router = { replace: vi.fn(), refresh: vi.fn(), push: vi.fn() };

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

// ログインの画面を開き、コードを入れて「ログイン」を押す
async function submitCode(code: string) {
  render(await LoginPage());
  fireEvent.change(screen.getByLabelText("ビルのコード"), { target: { value: code } });
  fireEvent.click(screen.getByRole("button", { name: "ログイン" }));
}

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

describe("ログインの画面", () => {
  it("YURAKU-2026 を入れてログインすると、コードを API に送り、質問の画面（/）に進む", async () => {
    const fetchMock = useFetch(200, { building_name: "有楽町Aビル" });

    await submitCode("YURAKU-2026");

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/session",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ code: "YURAKU-2026" }) }),
    );
  });

  it("違うコード（ABC-0000）を入れると、決めた文を表示し、質問の画面には進まない", async () => {
    useFetch(401, {
      error: {
        code: "INVALID_CODE",
        message: "コードが正しくありません。入居のときにお配りしたコードをご確認ください",
      },
    });

    await submitCode("ABC-0000");

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("コードが正しくありません。入居のときにお配りしたコードをご確認ください");
    expect(router.replace).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("入れる欄はコードの欄の1つだけで、ID やパスワードの欄はない", async () => {
    const { container } = render(await LoginPage());

    expect(container.querySelectorAll("input, textarea, select")).toHaveLength(1);
    expect(screen.getByLabelText("ビルのコード")).toBeDefined();
    expect(container.querySelector('input[type="password"]')).toBeNull();
  });
});

describe("質問の画面（/）", () => {
  it("有楽町Aビルでログインしているなら、「有楽町Aビル」と表示する", async () => {
    vi.mocked(cookies).mockResolvedValue({ get: () => ({ value: yurakuSession.sessionId }) } as never);
    vi.mocked(getSession).mockResolvedValue(yurakuSession);

    render(await Home());

    expect(screen.getByRole("heading", { level: 1, name: "有楽町Aビル" })).toBeDefined();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("ログインしないまま開くなら、ログインの画面（/login）へ移る", async () => {
    vi.mocked(getSession).mockResolvedValue(null);

    await expect(Home()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/login");
  });
});
