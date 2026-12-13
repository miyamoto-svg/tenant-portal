"use client";

import { useRouter } from "next/navigation";
import { Icon } from "./Icon";

// 「ログアウト」を押すと DELETE /api/session を呼び、ログインの画面へ移る
export default function LogoutButton() {
  const router = useRouter();

  async function onClick() {
    await fetch("/api/session", { method: "DELETE" }).catch(() => null);
    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="ログアウト"
      className="-mr-2 flex items-center gap-2 rounded-md px-2 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-brand-600"
    >
      <Icon name="logout" className="size-[18px]" />
      <span className="hidden sm:inline">ログアウト</span>
    </button>
  );
}
