"use client";

import { useRouter } from "next/navigation";

// 「ログアウト」を押すと DELETE /api/session を呼び、ログインの画面へ移る
export default function LogoutButton() {
  const router = useRouter();

  async function onClick() {
    await fetch("/api/session", { method: "DELETE" }).catch(() => null);
    router.replace("/login");
    router.refresh();
  }

  return (
    <button type="button" onClick={onClick} className="text-sm text-slate-600 underline">
      ログアウト
    </button>
  );
}
