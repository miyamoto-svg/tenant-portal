import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSession, SESSION_COOKIE } from "@/src/lib/session";
import LogoutButton from "./LogoutButton";

// 質問の画面（ホーム）。ログインしていなければ、ログインの画面へ移る。
// 質問の欄と回答の表示は、ストーリー3で足す
export default async function Home() {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await getSession(sid);
  if (!session) redirect("/login");

  return (
    <main className="mx-auto max-w-xl p-6">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-600">テナント入居者ポータル</p>
          <h1 className="text-2xl font-bold">{session.buildingName}</h1>
        </div>
        <LogoutButton />
      </header>
      {session.centerPhone && (
        <p className="text-slate-700">
          管理センター：
          <a href={`tel:${session.centerPhone}`} className="font-bold underline">
            {session.centerPhone}
          </a>
        </p>
      )}
    </main>
  );
}
