import { z } from "zod";

// 緊急度。high＝すぐに人が動く、medium＝今日中、low＝それ以外
export const URGENCIES = ["high", "medium", "low"] as const;

// 分類。どれにも当てはまらないときは「その他」
export const CATEGORIES = ["空調", "ゴミ", "入退館", "水回り", "照明", "その他"] as const;

// AI（LLM）から受け取る回答の形（構造化出力）。
// source_title は AI に作らせず、source_page から manual_pages.title を引いて足す。
export const AnswerSchema = z
  .object({
    answer: z.string().min(1),
    urgency: z.enum(URGENCIES),
    category: z.enum(CATEGORIES),
    source_page: z.number().int().nullable(),
  })
  .strict();

export type Answer = z.infer<typeof AnswerSchema>;

// POST /api/ask が返す形（docs/api.md）。AI の回答に source_title を足した5つだけ。
export const AskResponseSchema = AnswerSchema.extend({
  source_title: z.string().nullable(),
}).strict();

export type AskResponse = z.infer<typeof AskResponseSchema>;
