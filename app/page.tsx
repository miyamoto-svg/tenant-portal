import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSession, SESSION_COOKIE } from "@/src/lib/session";
import AppHeader from "./AppHeader";
import { Icon } from "./Icon";

export const metadata: Metadata = { title: "ホーム | テナントポータル" };

// ホーム（ログインのあとの入口）。ログインしていなければ、ログインの画面へ移る
export default async function Home() {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await getSession(sid);
  if (!session) redirect("/login");

  return (
    <>
      <AppHeader buildingName={session.buildingName} current="home" />
      <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">{session.buildingName}</h1>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* 相談の入口 */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-lg bg-accent-50 text-accent-700">
                <Icon name="chat" className="size-5" />
              </span>
              <h2 className="text-lg font-semibold">お困りごとを相談する</h2>
            </div>
            <p className="mt-3 text-[15px] text-slate-700">ビルのご利用ガイドをもとに、24時間お答えします。</p>
            <Link
              href="/ask"
              className="mt-5 flex items-center gap-3 rounded-md border border-slate-300 bg-white py-2 pl-4 pr-2 text-[15px] text-slate-400 hover:border-brand-600 focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              <span className="min-w-0 flex-1 truncate">例：土曜日も空調は使えますか？</span>
              <span className="flex shrink-0 items-center gap-1.5 rounded-md bg-brand-700 px-3.5 py-2 text-sm font-medium text-white">
                相談する
                <Icon name="send" className="size-4" />
              </span>
            </Link>
          </section>

          {/* 管理センター（スマホの幅では、いちばん上に出す） */}
          <section className="order-first rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:order-none">
            <h2 className="text-base font-semibold">管理センター</h2>
            {session.centerPhone ? (
              <a
                href={`tel:${session.centerPhone}`}
                aria-label={`管理センターに電話する ${session.centerPhone}`}
                className="-mx-2 mt-3 flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[32px] font-bold leading-tight tracking-tight tabular-nums text-green-700 hover:bg-green-50 hover:text-green-800 focus-visible:outline-2 focus-visible:outline-green-700"
              >
                <Icon name="phone" className="size-8 shrink-0" />
                {session.centerPhone}
              </a>
            ) : (
              <p className="mt-3 text-[15px] text-slate-600">電話番号は登録されていません</p>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
