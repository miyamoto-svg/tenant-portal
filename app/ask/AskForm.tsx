"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { emergencyNotice } from "@/src/lib/emergency";
import { MAX_QUESTION_LENGTH } from "@/src/schemas/ask";
import type { AskResponse } from "@/src/schemas/answer";
import { Icon } from "../Icon";

const EXAMPLES = ["土曜日も空調は使えますか？", "ゴミの分別を教えてください"];

const URGENCY_LABEL: Record<AskResponse["urgency"], string> = { high: "高", medium: "中", low: "通常" };

// 画面の状態：まだ送っていない／送っている／回答あり／エラー
type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "answered"; question: string; result: AskResponse }
  | { kind: "error"; message: string | null };

// 質問の欄と、回答の表示。centerPhone はログインしたビルの管理センターの電話番号
// children：回答の下に出すもの（よくある質問の一覧）
export default function AskForm({ centerPhone, children }: { centerPhone: string | null; children?: ReactNode }) {
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    setState({ kind: "loading" });
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      if (res.status === 401) {
        router.replace("/login");
        router.refresh();
        return;
      }
      const body = (await res.json().catch(() => null)) as
        | (AskResponse & { error?: undefined })
        | { error?: { message?: string } }
        | null;
      if (res.ok && body && !body.error) {
        setState({ kind: "answered", question: q, result: body as AskResponse });
        return;
      }
      // 400 は送った質問の直し方を出す。それ以外（503 など）は決まった文を出す
      setState({ kind: "error", message: res.status === 400 ? (body?.error?.message ?? null) : null });
    } catch {
      setState({ kind: "error", message: null });
    }
  }

  const loading = state.kind === "loading";

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* 質問 */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:sticky lg:top-6">
        <h1 className="text-xl font-semibold">相談する</h1>
        <form onSubmit={onSubmit} className="mt-5" noValidate>
          <label htmlFor="question" className="block text-sm font-medium text-slate-800">
            ご質問
          </label>
          <textarea
            id="question"
            name="question"
            rows={5}
            maxLength={MAX_QUESTION_LENGTH}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            aria-describedby="question-help"
            placeholder="例：土曜日も空調は使えますか？"
            className="mt-1.5 block w-full resize-y rounded-md border border-slate-300 px-3 py-2.5 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-3 focus:ring-brand-100"
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-sm tabular-nums text-slate-500">
              {question.length} / {MAX_QUESTION_LENGTH}
            </span>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-md bg-brand-700 px-5 py-2.5 text-[15px] font-medium text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Icon name="spinner" className="size-4 animate-spin" />
                  送っています…
                </>
              ) : (
                <>
                  送る
                  <Icon name="send" className="size-4" />
                </>
              )}
            </button>
          </div>
          <p id="question-help" className="mt-3 text-sm text-slate-600">
            お名前や電話番号は書かないでください
          </p>
          <div className="mt-4">
            <p className="text-sm font-medium text-slate-800">質問の例</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    setQuestion(ex);
                    document.getElementById("question")?.focus();
                  }}
                  className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-brand-600 hover:bg-brand-50 hover:text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-600"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>

      {/* 回答 */}
      <div className="space-y-4" aria-live="polite">
        {state.kind === "loading" && <Loading />}
        {state.kind === "error" && <ErrorBox message={state.message} centerPhone={centerPhone} />}
        {state.kind === "answered" && (
          <Answered question={state.question} result={state.result} centerPhone={centerPhone} />
        )}
        {children}
      </div>
    </div>
  );
}

function Answered({
  question,
  result,
  centerPhone,
}: {
  question: string;
  result: AskResponse;
  centerPhone: string | null;
}) {
  const notice = emergencyNotice(result.urgency, centerPhone);
  const high = result.urgency === "high";

  return (
    <>
      {/* 緊急：管理センターの電話番号を、回答より上に大きく出す（ストーリー4） */}
      {notice && (
        <div data-testid="emergency" role="alert" className="rounded-xl border-2 border-red-300 bg-red-50 p-5 sm:p-6">
          <div className="flex items-center gap-2 text-red-800">
            <Icon name="alert" className="size-6 shrink-0" />
            <span className="rounded bg-red-700 px-2 py-0.5 text-sm font-bold text-white">緊急</span>
            <p className="text-base font-semibold">{notice.message}</p>
          </div>
          {notice.phone && (
            <a
              href={`tel:${notice.phone}`}
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-3 ring-1 ring-red-200 hover:ring-red-400 focus-visible:outline-2 focus-visible:outline-red-700"
            >
              <span className="flex items-center gap-3 text-[32px] font-bold leading-none tracking-tight tabular-nums text-red-800 sm:text-4xl">
                <Icon name="phone" className="size-8 shrink-0" />
                {notice.phone}
              </span>
              <span className="rounded-md bg-red-700 px-4 py-2 text-[15px] font-semibold text-white">電話する</span>
            </a>
          )}
        </div>
      )}

      <article className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-6 py-4">
          <h2 className="mr-auto text-base font-semibold">回答</h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            分類：{result.category}
          </span>
          <span
            className={
              high
                ? "inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-800 ring-1 ring-red-200"
                : "inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
            }
          >
            {high && <Icon name="alert" className="size-3.5" />}
            緊急度：{URGENCY_LABEL[result.urgency]}
          </span>
        </div>
        <div className="px-6 py-5">
          <p className="text-sm text-slate-600">{question}</p>
          <p className="mt-3 whitespace-pre-wrap text-base leading-relaxed text-slate-900">{result.answer}</p>
        </div>
        <div className="border-t border-slate-200 px-6 py-5">
          <h3 className="text-sm font-semibold text-slate-800">根拠</h3>
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <Icon name="doc" className="size-[18px] text-accent-600" />
            <span data-testid="source" className="text-[15px]">
              {result.source_page !== null ? (
                <>
                  <span className="font-semibold text-accent-700">p.{result.source_page}</span>{" "}
                  <span className="font-medium">{result.source_title}</span>
                </>
              ) : (
                "なし"
              )}
            </span>
          </div>
        </div>
        {centerPhone && (
          <div className="border-t border-slate-200 px-6 py-3.5 text-sm text-slate-600">
            解決しないときは 管理センター{" "}
            <a href={`tel:${centerPhone}`} className="font-medium text-brand-700 underline-offset-2 hover:underline">
              {centerPhone}
            </a>
          </div>
        )}
      </article>
    </>
  );
}

function Loading() {
  return (
    <article role="status" aria-busy="true" className="rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex items-center gap-2 border-b border-slate-200 px-6 py-4">
        <Icon name="spinner" className="size-[18px] animate-spin text-brand-700" />
        <h2 className="text-base font-semibold">ご利用ガイドを確認しています…</h2>
      </div>
      <div className="animate-pulse px-6 py-5">
        <div className="h-4 w-40 rounded bg-slate-100" />
        <div className="mt-4 space-y-2.5">
          <div className="h-4 rounded bg-slate-200" />
          <div className="h-4 w-11/12 rounded bg-slate-200" />
          <div className="h-4 w-2/3 rounded bg-slate-200" />
        </div>
      </div>
    </article>
  );
}

function ErrorBox({ message, centerPhone }: { message: string | null; centerPhone: string | null }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5">
      <div className="flex gap-3 text-red-800">
        <Icon name="alert" className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="text-[15px] font-semibold">回答を受け取れませんでした</p>
          <p className="mt-1 text-sm">
            {message ?? "時間をおいて、もう一度送ってください。"}
            {centerPhone && (
              <>
                {" "}
                お急ぎの場合は 管理センター{" "}
                <a href={`tel:${centerPhone}`} className="font-semibold underline underline-offset-2">
                  {centerPhone}
                </a>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
