import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSession, SESSION_COOKIE } from "@/src/lib/session";
import { Icon } from "../Icon";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "ログイン | テナントポータル" };

// ログインの画面。すでにログインしているなら、ホームへ移る
export default async function LoginPage() {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  if (await getSession(sid)) redirect("/");

  return (
    <main id="main" className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="grid size-11 place-items-center rounded-lg bg-brand-700 text-white">
            <Icon name="building" className="size-6" />
          </span>
          <p className="mt-4 text-lg font-semibold tracking-tight">テナントポータル</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h1 className="text-xl font-semibold">ログイン</h1>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
