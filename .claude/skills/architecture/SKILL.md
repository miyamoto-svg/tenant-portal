---
name: architecture
description: 「構成図を作って」「全体像の図を描いて」「アーキテクチャを説明して」と頼まれたとき。アプリ全体を読んで、構成図（Mermaid）、部品の役割、データの流れ、秘密の値の置き場所を docs/architecture.md にまとめる（Section 10.2）。architecture diagram, Mermaid, data flow.
---

# architecture：構成図を作る（Section 10.2）

## 最初に呼ぶスキル
- Skill ツールで `documentation-and-adrs` を呼ぶ。図と文書を、コードとずれないように保つ考え方と、「なぜその技術を選んだか」を残す形（ADR）は、このスキルに従う（技術を選んだ理由は Section 10.3 でも扱う）。

## 読むもの
- app/（画面と API）、src/lib/、src/schemas/、prompts/、wrangler.jsonc
- docs/api.md、docs/db.md、docs/deploy.md（あれば）

## 作るもの：docs/architecture.md
1. **構成図**（Mermaid の flowchart）：テナントのブラウザ、Cloudflare Workers（Next.js を OpenNext で動かしたもの）、D1（tenant-portal-db）、Claude の API、GitHub と Workers Builds（本番とプレビュー）。線には、流れるもの（HTTPS、Cookie の sid、バインディング DB、API キー）を書く
2. **部品の表**：部品、役割、動く場所（ブラウザ、Workers、D1、外のサービス）、関係するファイル
3. **質問して回答の流れ**（Mermaid の sequenceDiagram）：ブラウザ → POST /api/ask → 入力の確かめ → セッション（D1）→ 個人情報を伏せる → マニュアルを探す（D1）→ Claude の API → 記録（D1）→ 回答
4. **秘密の値とデータの置き場所**：ANTHROPIC_API_KEY は手元は .dev.vars、本番は Cloudflare の秘密の値。読むのはサーバ（Workers）だけ。データベースは鍵を使わず、バインディング（DB）でつながる

## このプロジェクトの決まり
- コードを読んで、実際にある部品とつながりだけを書く。ないものを足さない
- 図は1枚に詰め込みすぎない（部品は10個くらいまで）
- 今後の変更の候補（ベクトル検索、担当者の画面など）は、図の外に「これから」として短く書く

## 確かめること
- 図の部品の名前が、コードやファイルの名前と一致している
- 秘密の値が、図にも文にも、値として書かれていない
- 人に伝える：Mermaid の図は GitHub で見ると描かれる（エディタによっては、標準のプレビューでは描かれない）
