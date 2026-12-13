// 数字（半角・全角）と、電話番号の区切り（ハイフンのなかま、空白、かっこ）
const D = "[0-9０-９]";
const SEP = "[-‐‑–—−－ー\\s()（）]";

// 電話番号：0 か +81 で始まり、区切りをはさんで数字が続くもの（例：090-1234-5678、03-1234-5678、09012345678）。
// 前後に数字が続くとき（長い番号の一部）は伏せない
const PHONE = new RegExp(
  `(?<!${D})[(（]?(?:\\+81|＋８１|0|０)${SEP}{0,2}${D}{1,4}${SEP}{0,2}${D}{1,4}${SEP}{0,2}${D}{3,4}(?!${D})`,
  "g",
);

// メールアドレス（例：taro@example.co.jp）
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;

// 電話番号とメールアドレスを、[電話番号] と [メール] に置き換える。
// LLM に送る前と、inquiries に記録する前に使う
export function redactPersonalInfo(text: string): string {
  return text.replace(EMAIL, "[メール]").replace(PHONE, "[電話番号]");
}
