---
name: deploy
description: 「公開して」「デプロイして」「本番の準備をして」「プレビューを作って」と頼まれたとき。Cloudflare（Workers、D1、Workers Builds）に公開する手順のチェックリストを docs/deploy.md に作り、人と1つずつ進める（Section 8.1、9.3）。deploy to Cloudflare Workers, D1 remote migration, secrets, preview.
---

# deploy：Cloudflare に公開する（Section 8.1、9.3）

## 最初に呼ぶスキル
1. Skill ツールで `shipping-and-launch` を呼ぶ。使うのは「公開の前のチェックリスト」と「戻し方」だけ（段階的な公開やエラーの予算は、この教材では使わない）。
2. wrangler のコマンド（D1、秘密の値、プレビュー、戻し方）は、Skill ツールで `wrangler` を呼んで確かめる。
3. 公開の前に、Skill ツールで `workers-best-practices` を呼び、Workers で問題になる書き方がないかを見る。

## 読むもの
- wrangler.jsonc（Worker の名前 tenant-portal、D1 のバインディング DB、previews）、migrations/、package.json の scripts
- .dev.vars.example（秘密の値の名前。秘密の値は ANTHROPIC_API_KEY と SESSION_DAYS。NEXTJS_ENV は手元だけの設定で、本番には入れない）

## 作るもの：docs/deploy.md（チェックリスト。終わったものに印を付ける）
コマンドは1つずつ、人に確かめてから実行する。Cloudflare の画面の名前は変わることがあるので、公式ドキュメントで確かめる。

### 1. 公開の前に
- [ ] `npm test`、`npx tsc --noEmit`、`npm run lint` が通る。`npm run preview` で、Workers と同じ仕組みで手元で動く
- [ ] 秘密の値が、コードにもコミットにも入っていない。NEXT_PUBLIC_ が付いた変数に秘密の値がない

### 2. 本番の D1（Section 8.1）
- [ ] `npx wrangler login`
- [ ] `npx wrangler d1 create tenant-portal-db`。「add it on your behalf?」と聞かれたら **No** を選ぶ。表示された database_id を、wrangler.jsonc の d1_databases の、binding が DB のところに書き、コミットして push する
- [ ] database_id を足すと、手元のデータベースも新しい空のものに替わる。手元で、`npx wrangler d1 migrations apply tenant-portal-db --local`、`npm run seed -- 2026`、`npx wrangler d1 execute tenant-portal-db --local --file=seed/seed.sql` をやり直す（本番の見本のデータより先に）
- [ ] `npx wrangler d1 migrations apply tenant-portal-db --remote`
- [ ] 本番用の文字で `npm run seed -- <本番用の文字>`（コードは YURAKU-<本番用の文字> など3つになる）→ `npx wrangler d1 execute tenant-portal-db --remote --file=seed/seed.sql`。本番用の文字と、それで作った seed/seed.sql は、チャットや docs に書かず、コミットしない

### 3. 公開と秘密の値（Section 8.1）
- [ ] ダッシュボードの Workers & Pages で GitHub の tenant-portal をつなぎ、名前を tenant-portal、Build command を `npx opennextjs-cloudflare build`、Deploy command を `npx opennextjs-cloudflare deploy` にする（main への push で本番に公開される）
- [ ] `npx wrangler secret put ANTHROPIC_API_KEY`、`npx wrangler secret put SESSION_DAYS`（30）。値は画面に打ち込み、ファイルに残さない
- [ ] 公開した URL で、MVP の4つのストーリー（ログイン、マニュアルを探す、質問して回答、緊急の表示）を確かめ、本番の D1 の、問い合わせを保存するテーブル（CLAUDE.md の「決めた名前」の名前）に保存されたことを確かめる。2回目のイテレーションの機能は、ここでは確かめない

### 4. プレビュー（main 以外のブランチ。Section 9.3。Section 8.1 の公開では作らない）
プレビューは、本番の設定を引き継がない。wrangler.jsonc の previews に、プレビュー用の設定を書く。
- [ ] `npx wrangler d1 create tenant-portal-db-preview`（聞かれたら No）。previews に、同じバインディングの名前（DB）で書く：`"previews": { "d1_databases": [{ "binding": "DB", "database_name": "tenant-portal-db-preview", "database_id": "<ID>" }] }`
- [ ] プレビュー用の D1 に表を作るため、wrangler.preview-migrations.jsonc を作る（d1_databases に binding PREVIEW_DB、同じ名前と ID、migrations_dir は migrations）。`npx wrangler d1 migrations apply PREVIEW_DB --remote --config wrangler.preview-migrations.jsonc`
- [ ] 見本のデータは開発用の文字（`npm run seed -- 2026`）で作り直してから入れる：`npx wrangler d1 execute PREVIEW_DB --remote --config wrangler.preview-migrations.jsonc --file=seed/seed.sql`
- [ ] `npx wrangler preview base-config secret put ANTHROPIC_API_KEY` と SESSION_DAYS
- [ ] ブランチを push してプルリクエストを作り、プレビューの URL で確かめる。プレビューの URL は誰でも開けるので、本番のデータや本物のコードを使わない

### 5. 戻し方
- [ ] 問題が出たら、`npx wrangler rollback` か、ダッシュボードの Deployments から、前の版に戻せることを確かめておく
- [ ] 表を変えたマイグレーションは、新しいマイグレーションを書いて流す（流したファイルは書き換えない）

## やらないこと
- 秘密の値を、wrangler.jsonc、docs、チャットに書かない
- 本番（--remote）のデータを消すコマンドは、人がはっきり頼んだときだけ実行する
