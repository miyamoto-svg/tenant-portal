import type { Answer } from "@/src/schemas/answer";

// 緊急のときに出す文
export const EMERGENCY_MESSAGE = "すぐに管理センターへ電話してください";

// 緊急のときに画面に出す中身
export type EmergencyNotice = {
  message: string;
  phone: string | null; // ログインしたビルの管理センターの電話番号（buildings.center_phone）
};

// 回答の緊急度が high のときだけ、文と、そのビルの管理センターの電話番号を返す。
// medium と low では null（何も出さない）。電話番号は、Session の centerPhone を渡す
export function emergencyNotice(urgency: Answer["urgency"], centerPhone: string | null): EmergencyNotice | null {
  if (urgency !== "high") return null;
  return { message: EMERGENCY_MESSAGE, phone: centerPhone };
}
