// 使い方：npm run seed -- 2026
// seed/buildings.json の3つのビル（ビルの情報、マニュアル、よくある質問）を入れる SQL を、seed/seed.sql に書き出す。
// 引数は、ログインのコードの後ろに付ける文字（2026 なら、YURAKU-2026・OTEMACHI-2026・MARUNOUCHI-2026）。
// 入れるのは wrangler：npx wrangler d1 execute tenant-portal-db --local --file=seed/seed.sql
// 同じ名前のビルにもう一度流すと、コードを付け直し、マニュアルとよくある質問を入れ直す。
//
// マニュアルは、ビルごとに形式が違う元のファイル（PDF・Word・PowerPoint）から文字を取り出し、「ページ」に分けて入れる。
//   PDF        ：1ページを1ページとして入れる（番号は PDF のページ番号）
//   PowerPoint ：1枚のスライドを1ページとして入れる（番号はスライドの番号）
//   Word       ：ページの区切りが無いので、見出し（■ や「１．」で始まる段落）ごとに分け、上から 1, 2, 3… と番号を付ける
// 文字がほとんど無いページ（表紙・図だけのページ）は入れない。
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { unzipSync, strFromU8 } from "fflate";
import { extractText, getDocumentProxy } from "unpdf";

type Building = {
  name: string;
  code_prefix: string;
  center_phone: string;
  manual: string;
  replace: [string, string][];
  faqs: { category: string; question: string; answer: string }[];
};
type Page = { page: number; title: string; content: string };

const suffix = process.argv[2];
if (!suffix) {
  console.error("使い方：npm run seed -- <コードの後ろに付ける文字>（例：npm run seed -- 2026）");
  process.exit(1);
}
const { buildings } = JSON.parse(readFileSync("seed/buildings.json", "utf8")) as { buildings: Building[] };

// 空白をそろえ、短すぎるページを外す
// NFKC で、見た目が同じ別の文字（PDF の「⽤」と「用」、全角の数字など）をそろえる。そろえないと検索で一致しない
const tidy = (s: string) => s.normalize("NFKC").replace(/[ \t\u3000]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
const MIN_CHARS = 40;
// ページの題：日付だけの行（PDF の下の「2007/8/1 3」など）と短すぎる行を飛ばし、「11-② ゴミ分別のお願い」のような見出しの行を優先する
const titleOf = (text: string) => {
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.length >= 3 && !/^\d{4}\/\d{1,2}\/\d{1,2}/.test(l));
  const head = lines.find((l) => /^\d+\s*[-−ー]\s*[①-⑳\d]/.test(l)) ?? lines[0] ?? "";
  return head.replace(/^■/, "").slice(0, 40);
};

async function pdfPages(file: string): Promise<Page[]> {
  const pdf = await getDocumentProxy(new Uint8Array(readFileSync(file)));
  const { text } = await extractText(pdf, { mergePages: false });
  return text.map((t, i) => ({ page: i + 1, title: titleOf(tidy(t)), content: tidy(t) }));
}

function pptxPages(file: string): Page[] {
  const zip = unzipSync(new Uint8Array(readFileSync(file)));
  const slides = Object.keys(zip)
    .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
    .sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
  return slides.map((k) => {
    const xml = strFromU8(zip[k]);
    // 段落（<a:p>）ごとに改行し、文字（<a:t>）をつなぐ
    const paras = xml.split("</a:p>").map((p) => [...p.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join(""));
    const content = tidy(paras.join("\n"));
    return { page: Number(k.match(/\d+/)![0]), title: titleOf(content), content };
  });
}

function docxPages(file: string): Page[] {
  const zip = unzipSync(new Uint8Array(readFileSync(file)));
  const xml = strFromU8(zip["word/document.xml"]);
  const paras = [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)]
    .map((m) => m[0].replace(/<[^>]+>/g, "").trim())
    // 数字だけの段落（図の位置などが文字として出てきたもの）は外す
    .filter((p) => p && !/^\d+$/.test(p));
  const sections: string[][] = [];
  let seenSquare = false;
  // 1つ目の段落は文書の題なので、見出しにしない
  for (const p of paras.slice(1)) {
    const isHead = p.startsWith("■") || (!seenSquare && /^[０-９0-9]+[．.]/.test(p));
    if (p.startsWith("■")) seenSquare = true;
    if (isHead) sections.push([p]);
    else if (sections.length > 0) sections[sections.length - 1].push(p);
  }
  // 短すぎる見出し（中身がほとんど無いもの）は先に外してから、上から 1, 2, 3… と番号を付ける
  return sections
    .map((s) => tidy(s.join("\n")))
    .filter((c) => c.length >= MIN_CHARS)
    .map((c, i) => ({ page: i + 1, title: titleOf(c), content: c }));
}

async function manualPages(b: Building): Promise<Page[]> {
  const pages = b.manual.endsWith(".pdf")
    ? await pdfPages(b.manual)
    : b.manual.endsWith(".pptx")
      ? pptxPages(b.manual)
      : docxPages(b.manual);
  // 伏せる言葉を置き換える（実在の名前・番地・電話番号など）
  const mask = (s: string) => b.replace.reduce((t, [from, to]) => t.split(from.normalize("NFKC")).join(to), s);
  return pages
    .map((p) => ({ ...p, title: mask(p.title), content: mask(p.content) }))
    .filter((p) => p.content.length >= MIN_CHARS)
    // 目次のページ（「・・・」の点線が多いページ）は、どの質問にも少しずつ当たって検索を乱すので入れない
    .filter((p) => (p.content.match(/・{3,}|\.{4,}|…{2,}/g) ?? []).length < 8);
}

// SQL の文字列にする（' は '' と書く）
const q = (v: string | number) => (typeof v === "number" ? String(v) : `'${v.replaceAll("'", "''")}'`);

const sql: string[] = ["-- seed/buildings.json から npm run seed で作ったファイル（手で直さない）"];
const report: string[] = [];
for (const b of buildings) {
  const code = `${b.code_prefix}-${suffix}`;
  // コードは、SHA-256 の16進数で保存する（Chapter 6 で作るログインの処理も、同じ方法で比べる）
  const hash = createHash("sha256").update(code).digest("hex");
  const name = q(b.name);
  const bid = `(SELECT id FROM buildings WHERE name = ${name})`;
  const pages = await manualPages(b);
  sql.push(
    `INSERT INTO buildings (name, access_code_hash, center_phone) SELECT ${name}, ${q(hash)}, ${q(b.center_phone)} WHERE NOT EXISTS (SELECT 1 FROM buildings WHERE name = ${name});`,
    `UPDATE buildings SET access_code_hash = ${q(hash)}, center_phone = ${q(b.center_phone)} WHERE name = ${name};`,
    `DELETE FROM manual_pages WHERE building_id = ${bid};`,
    `DELETE FROM faqs WHERE building_id = ${bid};`,
    ...pages.map(
      (p) =>
        `INSERT INTO manual_pages (building_id, page, title, content) VALUES (${bid}, ${q(p.page)}, ${q(p.title)}, ${q(p.content)});`,
    ),
    ...b.faqs.map(
      (f) =>
        `INSERT INTO faqs (building_id, category, question, answer) VALUES (${bid}, ${q(f.category)}, ${q(f.question)}, ${q(f.answer)});`,
    ),
  );
  report.push(`${b.name}（${code}）：マニュアル ${pages.length} ページ、よくある質問 ${b.faqs.length} 件`);
}

writeFileSync("seed/seed.sql", sql.join("\n") + "\n");
console.log("seed/seed.sql を作りました");
for (const r of report) console.log("  " + r);
