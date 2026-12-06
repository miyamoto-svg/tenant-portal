// API のエラーを、このプロジェクトで決めた形で返す
// { "error": { "code": "INVALID_QUESTION", "message": "質問を入力してください" } }
export function apiError(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status });
}
