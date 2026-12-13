import { getDb } from "@/src/lib/db";
import type { Answer } from "@/src/schemas/answer";

// 質問と回答を inquiries に記録する。question は、個人情報を伏せたあとの文を渡す
export async function recordInquiry(input: {
  buildingId: number;
  sessionId: string;
  question: string;
  answer: Answer;
}): Promise<void> {
  const { buildingId, sessionId, question, answer } = input;
  await getDb()
    .prepare(
      `INSERT INTO inquiries (building_id, session_id, question, answer, urgency, category, source_page)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(buildingId, sessionId, question, answer.answer, answer.urgency, answer.category, answer.source_page)
    .run();
}
