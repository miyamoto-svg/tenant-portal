---
name: deploy
description: 「プレビューを作って」「プレビューの準備をして」「公開の手順をまとめて」「デプロイして」と頼まれたとき。Cloudflare（Workers、D1、Workers Builds）のプレビューと公開の手順のチェックリストを docs/deploy.md に作り、人と1つずつ進める（Section 9.3。Section 8.1 の最初の公開は、教材のページの手順で人が進める）。deploy to Cloudflare Workers, D1 remote migration, secrets, preview.
---

# deploy：プレビューと公開の手順をまとめる（Section 9.3）

## 使う場面
- 教材で使うのは Section 9.3（プレビューの準備）。「プレビューの準備をしてください」と頼まれたら、下の「4. プレビュー」を docs/deploy.md に書き、人と1つずつ進める
- Section 8.1 の最初の公開は、教材のページの手順で、人が自分でコマンドを打って進める。そこでは、このスキルを使わなくてよい。人が公開の手順のまとめを頼んだときだけ、下の1〜3も書く（中身は Section 8.1 と同じ）

## 最初に呼ぶスキル
1. Skill ツールで `shipping-and-launch` を呼ぶ。使うのは「公開の前のチェックリスト」と「戻し方」だけ（段階的な公開やエラーの予算は、この教材では使わない）。
2. wrangler のコマンド（D1、秘密の値、プレビュー、戻し方）は、Skill ツールで `wrangler` を呼んで確かめる。
3. 公開の前に、Skill ツールで `workers-best-practices` を呼び、Workers で問題になる書き方がないかを見る。

## 読むもの
- wrangler.jsonc（Worker の名前 tenant-portal、D1 のバインディング DB、previews）、migrations/、package.json の scripts
- .dev.vars.example（秘密の値の名前。秘密の値は ANTHROPIC_API_KEY だけ。SESSION_DAYS は秘密ではないので、wrangler.jsonc の vars に書いてある。NEXTJS_ENV は手元だけの設定で、本番には入れない）

## 作るもの：docs/deploy.md（チェックリスト。終わったものに印を付ける）
コマンドは1つずつ、人に確かめてから実行する。Cloudflare の画面の名前は変わることがあるので、公式ドキュメントで確かめる。

### 1. 公開の前に
- [ ] `npm test`、`npx tsc --noEmit`、`npm run lint` が通る。`npm run preview` で、Workers と同じ仕組みで手元で動く
- [ ] 秘密の値が、コードにもコミットにも入っていない。NEXT_PUBLIC_ が付いた変数に秘密の値がない

### 2. 本番の D1（Section 8.1）
- [ ] `npx wrangler login`
- [ ] `npx wrangler d1 create tenant-portal-db`。「add it on your behalf?」と聞かれたら **No** を選ぶ。表示された database_id を、wrangler.jsonc の d1_databases の、binding が DB のところに書き、コミットして push する
- [ ] `npx wrangler d1 migrations apply tenant-portal-db --remote`
- [ ] 本番用の文字で `npm run seed -- <本番用の文字>`（コードは YURAKU-<本番用の文字> など3つになる）→ `npx wrangler d1 execute tenant-portal-db --remote --file=seed/seed.sql`。本番用の文字と、それで作った seed/seed.sql は、チャットや docs に書かず、コミットしない
- database_id を足すと、手元のデータベースは新しい空のものに替わる（本番の公開には影響しない）。あとで手元の `npm run dev` を使うときに、`npx wrangler d1 migrations apply tenant-portal-db --local`、`npm run seed -- 2026`、`npx wrangler d1 execute tenant-portal-db --local --file=seed/seed.sql` で入れ直す。本番用の文字で作った seed/seed.sql を、そのまま手元に流さない

### 3. 公開と秘密の値（Section 8.1）
- [ ] ダッシュボードの Workers & Pages で GitHub の tenant-portal をつなぎ、名前を tenant-portal、Build command を `npx opennextjs-cloudflare build`、Deploy command を `npx opennextjs-cloudflare deploy` にする（main への push で本番に公開される）
- [ ] `npx wrangler secret put ANTHROPIC_API_KEY`。値は画面に打ち込み、ファイルに残さない（SESSION_DAYS は wrangler.jsonc の vars にあるので、入れない）
- [ ] 公開した URL で、MVP の4つのストーリー（ログイン、マニュアルを探す、質問して回答、緊急の表示）を確かめ、本番の D1 の、問い合わせを保存するテーブル（CLAUDE.md の「決めた名前」の名前）に保存されたことを確かめる。2回目のイテレーションの機能は、ここでは確かめない

### 4. プレビュー（main 以外のブランチ。Section 9.3。Section 8.1 の公開では作らない）
プレビューは、本番の設定（上の階層の vars、d1_databases、`wrangler secret put` で入れた秘密の値）を引き継がない。wrangler.jsonc の previews に、プレビュー用の設定を書く。SESSION_DAYS は、最初から previews の vars に書いてある（消さない）。
- [ ] `npx wrangler d1 create tenant-portal-db-preview`（聞かれたら No）。previews の中に、いまある vars を残したまま、同じバインディングの名前（DB）で足す：`"previews": { "vars": { "SESSION_DAYS": "30" }, "d1_databases": [{ "binding": "DB", "database_name": "tenant-portal-db-preview", "database_id": "<ID>" }] }`
- [ ] プレビュー用の D1 に表を作るため、wrangler.preview-migrations.jsonc を作る（d1_databases に binding PREVIEW_DB、同じ名前と ID、migrations_dir は migrations）。`npx wrangler d1 migrations apply PREVIEW_DB --remote --config wrangler.preview-migrations.jsonc`
- [ ] 見本のデータは開発用の文字（`npm run seed -- 2026`）で作り直してから入れる：`npx wrangler d1 execute PREVIEW_DB --remote --config wrangler.preview-migrations.jsonc --file=seed/seed.sql`
- [ ] `npx wrangler preview base-config secret put ANTHROPIC_API_KEY`。値は画面に打ち込み、ファイルに残さない（SESSION_DAYS は previews の vars にあるので、入れない）
- [ ] ブランチを push してプルリクエストを作り、プレビューの URL で確かめる。プレビューの URL は誰でも開けるので、本番のデータや本物のコードを使わない

### 5. 戻し方
- [ ] 問題が出たら、`npx wrangler rollback` か、ダッシュボードの Deployments から、前の版に戻せることを確かめておく
- [ ] 表を変えたマイグレーションは、新しいマイグレーションを書いて流す（流したファイルは書き換えない）

## やらないこと
- 秘密の値を、wrangler.jsonc、docs、チャットに書かない
- 本番（--remote）のデータを消すコマンドは、人がはっきり頼んだときだけ実行する
