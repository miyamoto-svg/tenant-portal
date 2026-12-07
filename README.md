# tenant-portal-starter

ブートキャンプ Sprint1 の教材用リポジトリです。テナント入居者ポータルを作るための土台が入っています。
GitHub の「Use this template」で、自分のアカウントに `tenant-portal` を作ってから使います（Section 1.2）。

- テンプレートの場所：https://github.com/Salt-2-Bootcamp/tenant-portal-starter
- このリポジトリを直接 clone して作業しないでください。「Use this template」で作った自分のリポジトリを clone します。

## 使う前に
- **Node.js 22.18 以上**（おすすめは 24 の LTS）。`node -v` で確かめます。古いと、Section 4.2 の `wrangler` と `npm run seed` が動きません。
- GitHub のアカウント（Section 1.2）。このテンプレートを開けないときは、参加者ポータルの環境構築のページで「GitHub で参加する」を済ませているかを確かめてください（組織に入ると見られるようになります）。

## 入っているもの

| もの | 中身 |
|---|---|
| アプリの土台 | Cloudflare Workers で動く Next.js（OpenNext の Cloudflare 用の仕組み）。画面と API の中身は、Chapter 6・7 で自分で作る |
| CLAUDE.md | Claude Code が起動するときに読む、このプロジェクトの決まり（日本語で書くこと、見本のデータが使う表と列など）。設計で決めた名前は、「決めた名前」の節に自分で書き足す（Section 4.2、5.2） |
| .claude/settings.json、.claude/hooks/ | 返事を日本語にする設定 |
| .claude/skills/ | スキル（工程ごとの8つ、困ったときの3つ、土台の12） |
| docs/rfp.md | 依頼主からの依頼書 |
| tests/helpers.ts、src/lib/errors.ts | テストから API を呼ぶ関数 req() と、決まった形のエラーを返す apiError()（Section 6.2、7.2 で使う） |
| seed/buildings.json、seed/manuals/、scripts/seed.mts | 見本のデータ（3つのビルと、それぞれのマニュアルの元のファイル：有楽町Aビル＝Word、大手町Aビル＝PowerPoint、丸の内Aビル＝PDF）と、マニュアルから文字を取り出して D1 に入れる SQL を作るスクリプト |
| .dev.vars.example | 手元で使う秘密の値のひな形 |

## スキル

スキルは `.claude/skills/` に入っています。3つの種類があります。

### 工程ごとのスキル（日本語。教材のセクションで使う）
Claude Code で `/名前` と打つか、頼む文の中で名前を挙げると使われます。中で、下の「土台のスキル」を呼びます。

| 名前 | 使うセクション | 作るもの | 中で使う土台のスキル |
|---|---|---|---|
| requirements | 2.2 | docs/backlog.md | spec-driven-development、grilling |
| mock | 3.1 | docs/mock/index.html（MVP の3つの画面を1つのファイルに） | frontend-ui-engineering |
| db-design | 4.2 | docs/db.md、migrations/0001_init.sql、CLAUDE.md の「決めた名前」（頼んだとき） | wrangler |
| api-design | 4.2 | docs/api.md、CLAUDE.md の「決めた名前」（頼んだとき） | api-and-interface-design |
| ai-design | 5.2 | prompts/answer.md、src/schemas/answer.ts、docs/ai-tests.md、CLAUDE.md の「決めた名前」（頼んだとき） | security-and-hardening（と Claude Code に入っている claude-api） |
| tdd | 6.2、7.2（9.1 では使わなくてよい） | 失敗するテスト → 実装 → コミット（作った関数を CLAUDE.md の「決めた名前」に足す） | test-driven-development、incremental-implementation、security-and-hardening、workers-best-practices |
| deploy | 9.3（8.1 の最初の公開は、教材の手順で自分で進める） | docs/deploy.md（プレビューと公開の手順） | shipping-and-launch、wrangler、workers-best-practices |
| architecture | 10.2 | docs/architecture.md | documentation-and-adrs |

### 困ったときのスキル（日本語）
| 名前 | すること |
|---|---|
| bootcamp-guide | いまのセクションで使うスキルを案内する（「どのスキルを使えばいい？」） |
| ask-mentor | メンターに送る質問の文を、教材の「質問の書き方」の形に整える |
| wait-what-ja | 専門用語を、身近な例で言い換える（「専門用語なしで説明して」） |

エラーが出たときは、「エラーを調べて」と頼むと、土台のスキル debugging-and-error-recovery が使われます（Section 7.1）。

### 土台のスキル（英語。そのまま取り込んだもの）
ベストプラクティスとして広く使われているスキルを、元の版のまま取り込んでいます。説明文（description）の先頭にだけ、日本語の頼み方を足しています。本文は英語ですが、返事と作るファイルは日本語になります（.claude/settings.json と .claude/hooks/ で、日本語で答えるようにしています）。

| 出どころ | スキル |
|---|---|
| Addy Osmani（addyosmani/agent-skills、MIT） | spec-driven-development、frontend-ui-engineering、api-and-interface-design、security-and-hardening、test-driven-development、incremental-implementation、debugging-and-error-recovery、shipping-and-launch、documentation-and-adrs |
| Matt Pocock（mattpocock/skills、MIT） | grilling（grill-me の中身） |
| Cloudflare（cloudflare/skills、Apache-2.0） | wrangler、workers-best-practices |

出どころ、版（コミット）、ライセンスは THIRD_PARTY_NOTICES.md にあります。土台のスキルの中身は書き換えないでください。

## 手元で動かす（Section 1.2、7.2）

```sh
npm install
cp -n .dev.vars.example .dev.vars     # Section 5.2 で作った人は、そのまま（-n は、すでにあれば上書きしない）
npm test                               # テストの道具が動くことを確かめる
npm run dev                            # http://localhost:3000
```

データベース（D1）は、手元では本物の代わりのものが `.wrangler/state` にできます。
Section 4.2 で migrations/0001_init.sql を作ったあとで、次のように表とデータを入れます。`npm run seed -- 2026` の 2026 は、ログインのコードの後ろに付く文字です（YURAKU-2026、OTEMACHI-2026、MARUNOUCHI-2026 の3つになります）。
マニュアルは、PDF は1ページ、PowerPoint は1枚のスライド、Word は見出し（■）ごとを1ページとして入れます。

```sh
npx wrangler d1 migrations apply tenant-portal-db --local
npm run seed -- 2026
npx wrangler d1 execute tenant-portal-db --local --file=seed/seed.sql
```

## よく使うコマンド

| コマンド | すること |
|---|---|
| `npm run dev` | 開発用のサーバを起動する |
| `npm test` | テストを動かす（`npm test -- ask` で1つのファイルだけ） |
| `npx tsc --noEmit` | 型を確かめる |
| `npm run lint` | 書き方を確かめる |
| `npm run preview` | Workers と同じ仕組みで、手元で動かす |
| `npm run deploy` | 手元から Cloudflare に公開する（Section 8.1 の準備のあと） |
| `npm run cf-typegen` | wrangler.jsonc を変えたあとで、型（cloudflare-env.d.ts）を作り直す |

## 気をつけること

- `.dev.vars` は GitHub に送りません（.gitignore に入っています）。
- wrangler.jsonc の D1 に `database_id` を足すと（Section 8.1）、手元のデータベースも新しいものに替わります。
  足したあとで、上の `migrations apply --local` と見本のデータの手順を、もう一度行います。
- `seed/*.sql` には、ビルのコードのハッシュが入るので、GitHub に送りません（.gitignore に入っています）。

## うまくいかないとき
| 出たもの | 直し方 |
|---|---|
| `Wrangler requires at least Node.js v22.12.0` | Node.js が古いです。22.18 以上（おすすめは 24）を入れ直し、ターミナルを開き直します |
| `Unknown file extension ".mts"`（npm run seed） | 同じく Node.js が古いです。22.18 以上を入れます |
| `npm install` のあとに `… vulnerabilities` | 開発用の道具の中の知らせです。`npm audit fix --force` は打たないでください（土台の版が大きく変わり、動かなくなります） |
| `No migrations to apply!` | 表はもうできています。0001_init.sql を流したあとに書き換えたときは、手元のデータベース（.wrangler/state/v3/d1）を消してから、もう一度流します（手元だけ） |
| `table … has no column named …`（見本のデータを入れるとき） | migrations/0001_init.sql の列の名前が、CLAUDE.md の「見本のデータが使う表と列」と違います。名前をそろえてから、上の手順で流し直します |
