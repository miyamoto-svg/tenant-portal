import { describe, it, expect } from "vitest";
import { emergencyNotice, EMERGENCY_MESSAGE } from "@/src/lib/emergency";

// ビルの管理センターの電話番号（見本のデータと同じ。buildings.center_phone）
const YURAKU_PHONE = "03-0000-0000";
const OTEMACHI_PHONE = "03-9999-9999";

describe("emergencyNotice（緊急のときに表示する中身を決める）", () => {
  it("緊急度が high なら、有楽町Aビルでは「すぐに管理センターへ電話してください」と 03-0000-0000 を返す", () => {
    expect(emergencyNotice("high", YURAKU_PHONE)).toEqual({
      message: "すぐに管理センターへ電話してください",
      phone: "03-0000-0000",
    });
  });

  it("緊急度が high なら、大手町Aビルでは 03-9999-9999 を返し、ほかのビルの電話番号は返さない", () => {
    const notice = emergencyNotice("high", OTEMACHI_PHONE);

    expect(notice?.phone).toBe("03-9999-9999");
    expect(JSON.stringify(notice)).not.toContain(YURAKU_PHONE);
  });

  it("緊急度が low（例：「土曜日も空調は使えますか？」）なら、何も返さない（null）", () => {
    expect(emergencyNotice("low", YURAKU_PHONE)).toBeNull();
  });

  it("緊急度が medium なら、何も返さない（null）", () => {
    expect(emergencyNotice("medium", YURAKU_PHONE)).toBeNull();
  });

  it("文は、決めた文（EMERGENCY_MESSAGE）と同じ", () => {
    expect(EMERGENCY_MESSAGE).toBe("すぐに管理センターへ電話してください");
  });

  it("ビルに電話番号が登録されていない（null）ときでも、緊急度が high なら文は返し、電話番号は null にする", () => {
    expect(emergencyNotice("high", null)).toEqual({
      message: "すぐに管理センターへ電話してください",
      phone: null,
    });
  });
});
