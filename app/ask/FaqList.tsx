import type { FaqGroup } from "@/src/lib/faqs";
import { Icon } from "../Icon";

// よくある質問を、分類ごとに一覧で出す。質問を押すと、その下に答えが開く（details と summary）
export default function FaqList({ groups }: { groups: FaqGroup[] }) {
  return (
    <section aria-labelledby="faq-heading" className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <h2 id="faq-heading" className="text-lg font-semibold">
        よくある質問
      </h2>
      {groups.length === 0 ? (
        <p className="mt-3 text-[15px] text-slate-600">よくある質問はまだありません</p>
      ) : (
        <div className="mt-4 space-y-5">
          {groups.map((group, i) => (
            <div key={group.category} role="group" aria-labelledby={`faq-category-${i}`}>
              <h3
                id={`faq-category-${i}`}
                className="inline-flex rounded-full bg-accent-50 px-2.5 py-0.5 text-sm font-semibold text-accent-700"
              >
                {group.category}
              </h3>
              <ul className="mt-2 divide-y divide-slate-200 border-y border-slate-200">
                {group.faqs.map((faq) => (
                  <li key={faq.id}>
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-2 py-3 text-[15px] text-slate-900 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600 [&::-webkit-details-marker]:hidden">
                        <span className="font-semibold text-brand-700" aria-hidden="true">
                          Q
                        </span>
                        <span className="min-w-0 flex-1">{faq.question}</span>
                        <Icon name="chevron" className="size-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
                      </summary>
                      <p className="flex gap-2 pb-3 text-[15px] leading-relaxed text-slate-700">
                        <span className="font-semibold text-accent-700" aria-hidden="true">
                          A
                        </span>
                        <span className="min-w-0 flex-1 whitespace-pre-wrap">{faq.answer}</span>
                      </p>
                    </details>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
