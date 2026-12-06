---
name: tdd
description: 「テストを先に書いて作って」「このストーリーを作って」「テストが失敗しています」「テストから作って」と頼まれたとき。ユーザーストーリーを1つ選び、失敗するテストを確かめ、通る最小の実装をして、1つのコミットにする（Section 6.2、7.2）。test-driven development, implement a user story, Vitest.
---

# tdd：テストを先に書いて、1つのストーリーを作る（Section 6.2、7.2）

## 最初に呼ぶスキル
1. Skill ツールで `test-driven-development` を呼ぶ。Red → Green → Refactor の進め方とテストの書き方は、このスキルに従う。
2. Skill ツールで `incremental-implementation` を呼ぶ。ストーリーは1つずつ、小さく作って確かめる。
3. ログイン、Cookie、LLM に送る文、秘密の値に触れるストーリーでは、Skill ツールで `security-and-hardening` を呼ぶ。
4. Cloudflare Workers で動くコード（API、src/lib）を書くときは、Skill ツールで `workers-best-practices` を呼ぶ（getCloudflareContext の使い方、リクエストの値をモジュールの外に置かない、など）。
5. src/lib/llm.ts を書くときは、Claude Code に入っている `claude-api` のスキルで、@anthropic-ai/sdk の書き方を確かめる。

## 進め方
1. **ストーリーを1つだけ選ぶ**：docs/backlog.md の受け入れ条件と、docs/api.md の約束、docs/db.md の表と列、CLAUDE.md の「決めた名前」を読む
2. **Red**：テスト（tests/<名前>.test.ts）を `npm test -- <名前>` で動かし、失敗することを見せる。テストがすでに用意されているときは、それを使う
3. **Green**：テストが通る、いちばん小さな実装をする
4. **確かめる**：`npm test`（全部）、`npx tsc --noEmit`、`npm run lint` の結果を、そのまま見せる
5. **Refactor**：通ったまま、名前や重なりを整え、もう一度 `npm test`
6. **関数を書き足す**：新しく作った関数の名前とファイル（例：hashCode、createSession（src/lib/session.ts））を、CLAUDE.md の「決めた名前」の「関数：」の行に足す。すでにある名前は消さず、後ろに足す。「（Chapter 6・7 で作った関数を、…）」のような最初の書き置きは、関数の一覧に置き換える
7. **コミット**：テストと実装と CLAUDE.md の書き足しを1つのコミットにする（人が「コミットしないで」と頼んだときは、しない）

## このプロジェクトの決まり
- **テストのファイルは、頼まれない限り変えない**。テストが間違っていると思ったら、変える前に人に聞く。テストのときだけ動く書き方をしない
- テストから API を呼ぶときは tests/helpers.ts の `req(method, url, body?, sid?)` を使い、route.ts の関数（GET、POST）を直接呼ぶ
- データベースと LLM は、テストでは本物につながない。`vi.mock("@/src/lib/…")` で src/lib の部品を置き換える
- **テストの名前は、日本語の文にする**（例：「違うコードなら 401 と INVALID_CODE を返す」）。受け入れ条件の1つ1つに、対応するテストを1つ以上作る。人は、テストのコードではなく、名前を docs/backlog.md の受け入れ条件と見比べて確かめる
- **ログインのストーリー（ストーリー1）では、ログインとログアウトの API に加えて、ログインの状態を確かめる関数も作る**。Cookie の sid からセッションを探し、期限内ならセッションの番号とビルを返し、sid が無いか期限が切れていれば null を返す。この関数にもテストを書く。ほかのストーリーの API は、この関数でログインを確かめる
- Cookie の sid には、docs/api.md の属性（HttpOnly、SameSite=Lax、期限）に加えて、**本番（`process.env.NODE_ENV === "production"`）のときだけ Secure を付ける**。手元の http://localhost では Secure の付いた Cookie が送られないため
- エラーは src/lib/errors.ts の `apiError(状態の番号, "CODE", "画面に出す日本語")` で返す
- POST /api/ask は、入力の確かめ（400）を、ログインの確かめ（401）より先に行う（空の質問は、ログインしていなくても 400 にする。Section 6.1 の例のテストも、ログインなしで 400 を確かめる）
- 表、列、API、エラーの code、関数の名前は、CLAUDE.md の「決めた名前」と docs/db.md・docs/api.md に従う。決まっていない名前が要るときは、案を出して人に確かめる。SQL の値は `?` と bind で渡し、データはいつもログインしたビルの分だけにする
- 頼まれていないファイルは変えない（CLAUDE.md の「関数：」の行は、上の手順6として足す）

## 終わりに伝えること
- Red のときの出力（失敗した行）と、Green のときの出力（passed の数）
- 変えたファイルの一覧と、テストのファイルを変えていないこと
- CLAUDE.md の「関数：」の行に足した関数
- 次に作るとよいストーリー
