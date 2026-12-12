"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

// コードの欄が1つだけのログインのフォーム。社員ごとの ID やパスワードの欄はない
export default function LoginForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (res.ok) {
        router.replace("/");
        router.refresh();
        return;
      }
      const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(body?.error?.message ?? "ログインできませんでした。時間をおいて、もう一度お試しください");
    } catch {
      setError("通信できませんでした。時間をおいて、もう一度お試しください");
    }
    setSending(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="code" className="mb-1 block font-medium">
          ビルのコード
        </label>
        <input
          id="code"
          name="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          placeholder="例：YURAKU-2026"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "code-error" : undefined}
          className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-lg"
        />
      </div>
      {error && (
        <p id="code-error" role="alert" className="text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={sending}
        className="w-full rounded bg-blue-700 px-4 py-2 font-bold text-white disabled:opacity-60"
      >
        {sending ? "確かめています…" : "ログイン"}
      </button>
    </form>
  );
}
