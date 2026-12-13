import { z } from "zod";

// 質問の文字数の上限（前後の空白を除いて数える）
export const MAX_QUESTION_LENGTH = 500;

// POST /api/ask で送るもの（docs/api.md）。前後の空白を除いて1〜500文字
export const AskSchema = z.object({
  question: z.string().trim().min(1).max(MAX_QUESTION_LENGTH),
});

export type AskInput = z.infer<typeof AskSchema>;
