import { getDb } from "@/src/lib/db";

// よくある質問の1件（faqs の行から、画面で使う列だけ）
export type Faq = { id: number; question: string; answer: string };

// 1つの分類と、その分類のよくある質問
export type FaqGroup = { category: string; faqs: Faq[] };

type FaqRow = Faq & { category: string };

// 行を分類ごとにまとめる。分類は初めて出てきた順、分類の中は行の順のまま
export function groupFaqs(rows: FaqRow[]): FaqGroup[] {
  const groups = new Map<string, Faq[]>();
  for (const { category, id, question, answer } of rows) {
    const list = groups.get(category) ?? [];
    list.push({ id, question, answer });
    groups.set(category, list);
  }
  return [...groups].map(([category, faqs]) => ({ category, faqs }));
}

// ログインしたビルのよくある質問を、登録した順（id の順）に取り出し、分類ごとにまとめる
export async function listFaqs(buildingId: number): Promise<FaqGroup[]> {
  const { results } = await getDb()
    .prepare("SELECT id, category, question, answer FROM faqs WHERE building_id = ? ORDER BY id")
    .bind(buildingId)
    .all<FaqRow>();
  return groupFaqs(results);
}
