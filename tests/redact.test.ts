import { describe, it, expect } from "vitest";
import { redactPersonalInfo } from "@/src/lib/redact";

describe("redactPersonalInfo（電話番号とメールアドレスを伏せる）", () => {
  it("携帯電話の番号（090-1234-5678）を [電話番号] にする", () => {
    expect(redactPersonalInfo("090-1234-5678 に折り返してください")).toBe("[電話番号] に折り返してください");
  });

  it("ハイフンの無い番号・固定電話・かっこ付き・全角の番号も伏せる", () => {
    expect(redactPersonalInfo("09012345678です")).toBe("[電話番号]です");
    expect(redactPersonalInfo("03-1234-5678まで")).toBe("[電話番号]まで");
    expect(redactPersonalInfo("(03)1234-5678まで")).toBe("[電話番号]まで");
    expect(redactPersonalInfo("０９０－１２３４－５６７８まで")).toBe("[電話番号]まで");
    expect(redactPersonalInfo("+81-90-1234-5678まで")).toBe("[電話番号]まで");
  });

  it("メールアドレスを [メール] にする", () => {
    expect(redactPersonalInfo("taro.yamada+bill@example.co.jp に送って")).toBe("[メール] に送って");
  });

  it("時刻・階・年・ページの番号など、電話番号でない数字は伏せない", () => {
    const text = "2026年12月の土曜日、9:00~15:00 に地下2階の p.3 を見ました。部屋は 0101 です";
    expect(redactPersonalInfo(text)).toBe(text);
  });
});
