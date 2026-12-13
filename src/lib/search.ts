import { getDb } from "@/src/lib/db";

// マニュアルの1ページ（manual_pages の行から、使う列だけ）
export type ManualPage = { page: number; title: string; content: string };

// 返すページの数の上限と、返すのに要る点数
const MAX_PAGES = 3;
const MIN_SCORE = 2;

// 空白・句読点・記号。ここで文を区切り、組には入れない
const SEPARATOR = /[\s\p{P}\p{S}]+/u;
// ひらがなだけの2文字（から、ます など）
const HIRAGANA_ONLY = /^\p{Script=Hiragana}{2}$/u;

// 文を「2文字の組」の集まりにする。
// 全角・半角をそろえ（NFKC）、英字は小文字にする。空白と句読点で区切り、ひらがなだけの組は入れない
export function bigrams(text: string): Set<string> {
  const result = new Set<string>();
  for (const segment of text.normalize("NFKC").toLowerCase().split(SEPARATOR)) {
    const chars = Array.from(segment);
    for (let i = 0; i < chars.length - 1; i++) {
      const pair = chars[i] + chars[i + 1];
      if (!HIRAGANA_ONLY.test(pair)) result.add(pair);
    }
  }
  return result;
}

// 質問の組のうち、ページ（見出しと本文）にもある組の数を点数にし、
// 点数が MIN_SCORE 以上のページを、点数の高い順（同じならページの番号の小さい順）に MAX_PAGES まで返す
export function rankPages(question: string, pages: ManualPage[]): ManualPage[] {
  const asked = bigrams(question);
  if (asked.size === 0) return [];
  return pages
    .map((p) => {
      const inTitle = bigrams(p.title);
      const inContent = bigrams(p.content);
      let score = 0;
      for (const pair of asked) if (inTitle.has(pair) || inContent.has(pair)) score++;
      return { p, score };
    })
    .filter(({ score }) => score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score || a.p.page - b.p.page)
    .slice(0, MAX_PAGES)
    .map(({ p }) => p);
}

// ログインしたビルの manual_pages から、質問に近いページを3つまで探す
export async function searchPages(buildingId: number, question: string): Promise<ManualPage[]> {
  const { results } = await getDb()
    .prepare("SELECT page, title, content FROM manual_pages WHERE building_id = ? ORDER BY page")
    .bind(buildingId)
    .all<ManualPage>();
  return rankPages(question, results);
}
