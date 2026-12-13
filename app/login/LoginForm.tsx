"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "../Icon";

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
    <>
      {error && (
        <div
          role="alert"
          className="mt-5 flex gap-2.5 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
        >
          <Icon name="alert" className="mt-0.5 size-[18px] shrink-0" />
          <p id="code-error">{error}</p>
        </div>
      )}
      <form onSubmit={onSubmit} className="mt-6" noValidate>
        <label htmlFor="code" className="block text-sm font-medium text-slate-800">
          ビルのコード
        </label>
        <div className="relative mt-1.5">
          <Icon
            name="key"
            className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-slate-400"
          />
          <input
            id="code"
            name="code"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="例：YURAKU-2026"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "code-help code-error" : "code-help"}
            className="block w-full rounded-md border border-slate-300 bg-white py-2.5 pl-10 pr-3 font-mono text-[15px] tracking-wide text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-3 focus:ring-brand-100 aria-invalid:border-red-400 aria-invalid:ring-red-100"
          />
        </div>
        <p id="code-help" className="mt-1.5 text-sm text-slate-600">
          入居のときにお配りした、ビルのコードです
        </p>
        <button
          type="submit"
          disabled={sending}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-brand-700 px-4 py-2.5 text-[15px] font-medium text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {sending ? (
            <>
              <Icon name="spinner" className="size-[18px] animate-spin" />
              確認しています…
            </>
          ) : (
            "ログイン"
          )}
        </button>
      </form>
    </>
  );
}
