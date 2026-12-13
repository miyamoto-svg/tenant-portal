import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSession, SESSION_COOKIE } from "@/src/lib/session";
import AppHeader from "../AppHeader";
import AskForm from "./AskForm";

export const metadata: Metadata = { title: "相談する | テナントポータル" };

// 相談する（質問して回答を受け取る）。ログインしていなければ、ログインの画面へ移る
export default async function AskPage() {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await getSession(sid);
  if (!session) redirect("/login");

  return (
    <>
      <AppHeader buildingName={session.buildingName} current="ask" />
      <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <AskForm centerPhone={session.centerPhone} />
      </main>
    </>
  );
}
