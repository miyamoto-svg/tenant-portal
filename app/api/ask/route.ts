import { apiError } from "@/src/lib/errors";
import { getSession, readSid } from "@/src/lib/session";
import { redactPersonalInfo } from "@/src/lib/redact";
import { searchPages } from "@/src/lib/search";
import { generateAnswer } from "@/src/lib/llm";
import { recordInquiry } from "@/src/lib/inquiries";
import { AskSchema, MAX_QUESTION_LENGTH } from "@/src/schemas/ask";
import { AnswerSchema, type AskResponse } from "@/src/schemas/answer";

// POST /api/ask：質問を受け取り、そのビルのマニュアルにもとづく回答を返す
export async function POST(request: Request): Promise<Response> {
  // 1. 入力を確かめる（ログインより先。空の質問は、ログインしていなくても 400）
  const body: unknown = await request.json().catch(() => null);
  const parsed = AskSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "INVALID_QUESTION", `質問を1〜${MAX_QUESTION_LENGTH}文字で入力してください`);
  }

  // 2. Cookie のセッションから、ログインしたビルを知る
  const session = await getSession(readSid(request));
  if (!session) {
    return apiError(401, "NOT_LOGGED_IN", "ログインしてください");
  }

  // 3. 電話番号とメールアドレスを伏せる
  const question = redactPersonalInfo(parsed.data.question);

  // 4. そのビルのマニュアルから、近いページを3つまで探す
  const pages = await searchPages(session.buildingId, question);

  // 5. LLM で回答を作る（1回だけ）。使えない・形が違うときは 503
  let raw: unknown;
  try {
    raw = await generateAnswer({ question, pages, centerPhone: session.centerPhone });
  } catch (error) {
    console.error(JSON.stringify({ message: "generateAnswer failed", error: String(error) }));
    return llmUnavailable();
  }
  const answer = AnswerSchema.safeParse(raw);
  if (!answer.success) return llmUnavailable();

  // 根拠のページは、探したページの中にあるものだけ認める（無ければ null）
  const source = pages.find((p) => p.page === answer.data.source_page) ?? null;
  const result = { ...answer.data, source_page: source?.page ?? null };

  // 6. 記録する（伏せたあとの文）。失敗しても、回答は返す
  try {
    await recordInquiry({ buildingId: session.buildingId, sessionId: session.sessionId, question, answer: result });
  } catch (error) {
    console.error(JSON.stringify({ message: "recordInquiry failed", error: String(error) }));
  }

  // 7. 5つの項目だけを返す
  const response: AskResponse = {
    answer: result.answer,
    urgency: result.urgency,
    category: result.category,
    source_page: result.source_page,
    source_title: source?.title ?? null,
  };
  return Response.json(response);
}

function llmUnavailable(): Response {
  return apiError(503, "LLM_UNAVAILABLE", "ただいま回答を作れません。しばらくしてから、もう一度お試しください");
}
