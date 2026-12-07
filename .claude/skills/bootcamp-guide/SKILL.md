---
name: bootcamp-guide
description: 「どのスキルを使えばいい？」「次に何をすればいい？」「スキルの使い方を教えて」「いまの工程は？」と頼まれたとき。このリポジトリのスキルと教材のセクションの対応を案内する。which skill to use, bootcamp guide, next step.
---

# bootcamp-guide：いま使うスキルを案内する

## すること
人がいるセクション（分からなければ聞く）に合わせて、使うスキルと、そのスキルが作るものを案内する。ファイルは変えない。

| セクション | 使うスキル（日本語の入口） | 中で使うスキル（英語） | 作るもの |
|---|---|---|---|
| 2.2 バックログと MVP | requirements | spec-driven-development、grilling | docs/backlog.md |
| 3.1 画面とモック | mock | frontend-ui-engineering | docs/mock/index.html |
| 4.2 テーブルと API | db-design、api-design | wrangler、api-and-interface-design | docs/db.md、migrations/0001_init.sql、docs/api.md、CLAUDE.md の「決めた名前」 |
| 5.2 AI の回答 | ai-design | security-and-hardening（と claude-api） | prompts/answer.md、src/schemas/answer.ts、docs/ai-tests.md、CLAUDE.md の「決めた名前」 |
| 6.2 ログイン、7.2 MVP | tdd | test-driven-development、incremental-implementation、security-and-hardening、workers-best-practices | テストと実装（ストーリー1つで1コミット）、CLAUDE.md の「関数：」の行 |
| 7.1 エラー | （入口なし。「エラーを調べて」と頼む） | debugging-and-error-recovery | 原因と直し方 |
| 8.1 公開 | （入口なし。教材のページの手順で、自分でコマンドを打つ。公開の前の確認だけ、教材の依頼文で頼む） | — | 本番の D1 と、公開した URL |
| 9.1 2回目のイテレーション | （入口なし。作る機能を自分で決め、「この機能を足して」と直接頼む。tdd を使ってもよい） | — | 自分で決めた機能のテストと実装 |
| 9.3 プレビュー | deploy | shipping-and-launch、wrangler、workers-best-practices | docs/deploy.md |
| 10.2 構成図 | architecture | documentation-and-adrs | docs/architecture.md |

- db-design、api-design、ai-design は、名前の案（おすすめの名前）を出す。人が読んで決め、「CLAUDE.md の『決めた名前』に書き足して」と頼むと、スキルが書き足す

## 伝え方
- スキルは `/名前`（例：`/tdd`）と打つか、頼む文の中で名前を挙げると使われる
- 英語のスキルは、日本語の入口が中で呼ぶ。人が直接呼ぶ必要はない（呼んでもよい）
- 困ったときは、メンターへの質問を整える `ask-mentor`、言葉を言い換える `wait-what-ja` も使える
- スキルが作るのは下書き。読んで、直してから採る
