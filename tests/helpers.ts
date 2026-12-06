// テストから API を呼ぶための小さな関数（Section 6.2、7.2 で使う）
export function req(method: string, url: string, body?: unknown, sid?: string) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (sid) headers.cookie = `sid=${sid}`;
  return new Request(`http://localhost${url}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
