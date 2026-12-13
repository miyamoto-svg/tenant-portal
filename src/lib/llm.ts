import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import systemPrompt from "@/prompts/answer.md";
import { AnswerSchema } from "@/src/schemas/answer";
import type { ManualPage } from "@/src/lib/search";

// 使う Claude のモデル（速く答えるため Haiku。ここ1か所で決める）
export const MODEL = "claude-haiku-5-5";

export type AnswerInput = {
  question: string; // 個人情報を伏せたあとの質問
  pages: ManualPage[]; // searchPages で探したページ（0〜3つ）
  centerPhone: string | null; // そのビルの管理センターの電話番号
};

// < > & を文字に置き換える。質問やマニュアルの中の文で、タグを閉じたり作ったりできないようにする
function escapeXml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// title="…" の中に入れる文。" も置き換える
function escapeAttr(text: string): string {
  return escapeXml(text).replace(/"/g, "&quot;");
}

// LLM に送る利用者のメッセージ（prompts/answer.md で決めたタグの形）
export function buildUserMessage({ question, pages, centerPhone }: AnswerInput): string {
  const manuals = pages.map(
    (p) => `<manual page="${p.page}" title="${escapeAttr(p.title)}">${escapeXml(p.content)}</manual>`,
  );
  return [
    ...manuals,
    `<center_phone>${escapeXml(centerPhone ?? "")}</center_phone>`,
    `<question>${escapeXml(question)}</question>`,
  ].join("\n");
}

// Claude に1回だけ聞いて、回答の JSON を返す。形が正しいかは、呼ぶ側が AnswerSchema で確かめる。
// API が使えない、文が返らない、JSON として読めないときは、エラーを投げる
export async function generateAnswer(input: AnswerInput): Promise<unknown> {
  const client = new Anthropic({
    apiKey: getCloudflareContext().env.ANTHROPIC_API_KEY,
    timeout: 20_000, // ミリ秒
    maxRetries: 1,
  });
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: "user", content: buildUserMessage(input) }],
    output_config: { effort: "low", format: zodOutputFormat(AnswerSchema) },
  });
  if (response.stop_reason !== "end_turn") {
    throw new Error(`LLM stopped: ${response.stop_reason}`);
  }
  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("LLM returned no text");
  return JSON.parse(text.text) as unknown;
}
