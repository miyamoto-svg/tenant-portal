import { apiError } from "@/src/lib/errors";
import { getSessionDays } from "@/src/lib/config";
import {
  createSession,
  deleteSession,
  findBuildingByCode,
  readSid,
  sessionCookie,
} from "@/src/lib/session";
import { LoginSchema } from "@/src/schemas/session";

const INVALID_CODE_MESSAGE = "コードが正しくありません。入居のときにお配りしたコードをご確認ください";

// POST /api/session：ビルの共通のコードでログインする
export async function POST(request: Request): Promise<Response> {
  // 1. 入力を確かめる（JSON でない・code が無い・空なら 401）
  const body: unknown = await request.json().catch(() => null);
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) return apiError(401, "INVALID_CODE", INVALID_CODE_MESSAGE);

  // 2. コードをハッシュにして、ビルを探す
  const building = await findBuildingByCode(parsed.data.code);
  if (!building) return apiError(401, "INVALID_CODE", INVALID_CODE_MESSAGE);

  // 3. セッションを作り、4. Cookie を付けて返す
  const days = getSessionDays();
  const sid = await createSession(building.id, days);
  return Response.json(
    { building_name: building.name },
    { status: 200, headers: { "Set-Cookie": sessionCookie(sid, days * 86_400) } },
  );
}

// DELETE /api/session：ログアウトする。ログインしていなくても 204
export async function DELETE(request: Request): Promise<Response> {
  const sid = readSid(request);
  if (sid) await deleteSession(sid);
  return new Response(null, {
    status: 204,
    headers: { "Set-Cookie": sessionCookie("", 0) },
  });
}
