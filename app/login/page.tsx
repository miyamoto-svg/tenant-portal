import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSession, SESSION_COOKIE } from "@/src/lib/session";
import LoginForm from "./LoginForm";

// ログインの画面。すでにログインしているなら、質問の画面へ移る
export default async function LoginPage() {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  if (await getSession(sid)) redirect("/");

  return (
    <main className="mx-auto max-w-sm p-6 pt-16">
      <h1 className="mb-2 text-2xl font-bold">テナント入居者ポータル</h1>
      <p className="mb-6 text-slate-600">入居のときにお配りした、ビルのコードを入れてください。</p>
      <LoginForm />
    </main>
  );
}
