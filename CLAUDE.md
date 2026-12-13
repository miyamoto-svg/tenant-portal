# tenant-portal

ビルの入居者（テナント）が困りごとを質問すると、
そのビルのマニュアルにもとづく答えを返す Web アプリ。

## 言葉
- 返事は日本語で書く。docs/ の文書、コミットメッセージ、画面の文言、コードのコメントも日本語で書く（スキルの本文が英語でも、作るものは日本語）
- 説明は、プログラミングを学び始めた人に分かる言葉で書く。新しい言葉を使うときは、ひとことで意味を添える

## 技術
- Node.js 22.18 以上（おすすめは 24。.node-version に書いてある）
- Next.js（App Router）と TypeScript。Cloudflare Workers で動かす
- データベースは Cloudflare D1（コードからの名前は DB）
- LLM は Claude の API。テストは Vitest（npm test）

## 作業の決まり
- 実装の前にテストを書く。テストのファイルは、頼まれない限り変えない
- 変更は小さく分け、ユーザーストーリー1つごとにコミットする
- 秘密の値は .dev.vars に書き、コードやコミットに入れない
- 設計書は docs/ に置く

## 守ってほしい条件
- 回答の根拠は、そのビルのマニュアルだけにする
- ガス、電気、消防設備の操作手順には答えない

## コマンド
- `npm run dev`：開発用のサーバ（http://localhost:3000）。D1 は、手元の代わりのデータベース（.wrangler/state）を使う
- `npm test`：テスト。1つのファイルだけなら `npm test -- ask`
- `npx tsc --noEmit`：型の確認。`npm run lint`：書き方の確認
- `npm run preview`：Workers と同じ仕組みで、手元で動かす
- `npx wrangler d1 migrations apply tenant-portal-db --local`：migrations/ の SQL で、手元の表を作る
- `npm run seed -- 2026` のあと `npx wrangler d1 execute tenant-portal-db --local --file=seed/seed.sql`：見本のデータ（3つのビル）を入れる。ログインのコードは YURAKU-2026（有楽町Aビル）・OTEMACHI-2026（大手町Aビル）・MARUNOUCHI-2026（丸の内Aビル）
- `npx wrangler d1 execute tenant-portal-db --local --command "SELECT * FROM buildings"`：手元の表の中身を見る
- `npm run cf-typegen`：wrangler.jsonc や .dev.vars の名前を変えたら、型（cloudflare-env.d.ts）を作り直す

## フォルダ
- app/：画面（page.tsx）と API（app/api/**/route.ts）
- src/lib/：API の中で使う部品。データベースは src/lib/db.ts の `getDb()` から使う
- src/schemas/：Zod のスキーマ。prompts/：AI への指示。tests/：テスト
- migrations/：表を作る SQL（D1 のマイグレーション）。docs/：設計書（rfp.md が依頼書）
- wrangler.jsonc：Cloudflare の設定（D1 のバインディングなど）。open-next.config.ts：Next.js を Workers で動かす仕組みの設定

## 見本のデータが使う表と列（変えない）
- scripts/seed.mts が、seed/buildings.json の3つのビルのマニュアル（seed/manuals/ の Word・PowerPoint・PDF から取り出した文字）とよくある質問を、次の表と列に入れる。表を作るときは、この表と列を必ず入れる（列を足すのはよい）
  - buildings(name, access_code_hash, center_phone)
  - manual_pages(building_id, page, title, content)
  - faqs(building_id, category, question, answer)

## 用意してある部品（変えない）
- `getDb()`（src/lib/db.ts）：D1 を使う入口
- `apiError(status, code, message)`（src/lib/errors.ts）：エラーを `{ "error": { "code": "...", "message": "..." } }` の形で返す
- `req(method, url, body?, sid?)`（tests/helpers.ts）：テストから API を呼ぶ

## 決めた名前（自分で書き足す）
ここは、設計で決めた名前を書き足していく場所です。書いた名前は、そのあとの Claude Code の作業で、毎回そのとおりに使われます。
- テーブルと列（docs/db.md、migrations/0001_init.sql）：
  - buildings(id INTEGER PRIMARY KEY, name TEXT NOT NULL, access_code_hash TEXT NOT NULL UNIQUE, center_phone TEXT)
  - sessions(id TEXT PRIMARY KEY, building_id INTEGER NOT NULL REFERENCES buildings(id), created_at TEXT NOT NULL DEFAULT (datetime('now')), expires_at TEXT NOT NULL)
  - manual_pages(id INTEGER PRIMARY KEY, building_id INTEGER NOT NULL REFERENCES buildings(id), page INTEGER NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL)
  - faqs(id INTEGER PRIMARY KEY, building_id INTEGER NOT NULL REFERENCES buildings(id), category TEXT NOT NULL, question TEXT NOT NULL, answer TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0)
  - inquiries(id INTEGER PRIMARY KEY, building_id INTEGER NOT NULL REFERENCES buildings(id), session_id TEXT REFERENCES sessions(id) ON DELETE SET NULL, question TEXT NOT NULL, answer TEXT, urgency TEXT CHECK (urgency IN ('high','medium','low')), category TEXT, source_page INTEGER, resolved INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')))
- API と返す形、エラーの code（docs/api.md）：
  - POST /api/session：送る { "code": string } → 200 { "building_name": string } と Set-Cookie（sid。HttpOnly、SameSite=Lax、期限 SESSION_DAYS 日）。コードが違う・空なら 401 INVALID_CODE
  - DELETE /api/session：送るものなし → 204（中身なし）。Cookie も消す。ログインしていなくても 204
  - POST /api/ask：送る { "question": string }（前後の空白を除いて1〜500文字。src/schemas/ask.ts の AskSchema）→ 200 { "answer": string, "urgency": "high" | "medium" | "low", "category": string, "source_page": number | null, "source_title": string | null } の5つだけ（source_title は根拠のページの manual_pages.title。根拠がなければ source_page と一緒に null）。400 INVALID_QUESTION、401 NOT_LOGGED_IN、503 LLM_UNAVAILABLE
  - エラーの code：INVALID_CODE（401。ログインのコードが違う、または空）、NOT_LOGGED_IN（401。ログインしていない、セッションがない、期限切れ）、INVALID_QUESTION（400。質問が空、または長すぎる）、LLM_UNAVAILABLE（503。LLM が使えない、または回答の形が読み取れない）、TOO_MANY_REQUESTS（429。回数の上限。取り決めだけで、MVP では作らない）
  - エラーはすべて apiError で { "error": { "code", "message" } } の形。ビルの id は送るものに入れず、Cookie のセッションから決める
- AI の回答の形：AnswerSchema（src/schemas/answer.ts。answer: string、urgency: "high" | "medium" | "low"、category: "空調" | "ゴミ" | "入退館" | "水回り" | "照明" | "その他"、source_page: number | null）と型 Answer。API の返す形は AskResponseSchema（AnswerSchema に source_title: string | null を足す）と型 AskResponse
- 関数：
  - src/lib/session.ts：SESSION_COOKIE（"sid"）、型 Session（sessionId、buildingId、buildingName、centerPhone）、hashCode、findBuildingByCode、createSession、getSession（ログインの状態を確かめる。期限内なら Session、sid が無い・見つからない・期限切れなら null。ほかの API はこれでログインを確かめる）、deleteSession、readSid（Request の Cookie から sid）、sessionCookie（Set-Cookie の文）
  - src/lib/config.ts：getSessionDays
  - src/schemas/session.ts：LoginSchema（POST /api/session の { code }）
  - tests/fake-db.ts：fakeDb（テスト用のにせの D1）
  - src/lib/search.ts：型 ManualPage（page、title、content）、bigrams（文を2文字の組にする。空白・句読点で区切り、ひらがなだけの組は除く）、rankPages（点数2以上を、点数の高い順に3ページまで）、searchPages（buildingId と質問から、そのビルの manual_pages を探す。ストーリー3の POST /api/ask で使う）
  - src/schemas/ask.ts：AskSchema（POST /api/ask の { question }）、MAX_QUESTION_LENGTH（500）
  - src/lib/redact.ts：redactPersonalInfo（電話番号を [電話番号]、メールアドレスを [メール] に伏せる）
  - src/lib/llm.ts：MODEL（"claude-haiku-5-5"）、型 AnswerInput（question、pages、centerPhone）、buildUserMessage（LLM に送る文。manual・center_phone・question のタグで包む）、generateAnswer（Claude を1回呼び、回答の JSON を返す。形の確かめは呼ぶ側で AnswerSchema）
  - src/lib/inquiries.ts：recordInquiry（質問と回答を inquiries に記録する）
  - src/lib/faqs.ts：型 Faq（id、question、answer）、型 FaqGroup（category、faqs）、groupFaqs（行を分類ごとにまとめる。分類は初めて出てきた順）、listFaqs（buildingId から、そのビルの faqs を id の順に取り出して分類ごとにまとめる。ストーリー5 の相談する画面で使う。API は作らず、画面のサーバ側から呼ぶ）
  - app/ask/FaqList.tsx：よくある質問の一覧の画面の部品（分類ごとの見出しと、押すと答えが開く質問）
  - src/lib/emergency.ts：EMERGENCY_MESSAGE（「すぐに管理センターへ電話してください」）、型 EmergencyNotice（message、phone）、emergencyNotice（urgency と centerPhone から、high のときだけ文と電話番号を返す。medium・low は null）

## コードの決まり
- SQL の値は `getDb().prepare("SELECT ... WHERE building_id = ?").bind(id)` のように `?` で渡す。文字列をつなげて SQL を作らない
- 見せるデータは、いつもログインしたビルの分だけにする（building_id で絞る）
- API のエラーは `apiError(状態の番号, "CODE", "画面に出す日本語")` で、`{ "error": { "code": "...", "message": "..." } }` の形で返す
- 入力は Zod で確かめてから使う
- 表、列、API、エラーの code、関数の名前は、CLAUDE.md の「決めた名前」と docs/ の設計書（db.md、api.md）に従う
- Claude のモデルは claude-haiku-5-5 を使う（速く答えるため。Opus は使わない）。モデル名は src/lib/llm.ts の1か所の定数にする。LLM は1回の質問につき1回だけ呼ぶ
- 秘密の値は、サーバで動くコードで `getCloudflareContext().env` から読む。"use client" のファイルでは使わない
- テストでは、データベースと LLM を本物につながず、`vi.mock` で src/lib の部品を置き換える

## スキル（.claude/skills）
- 工程ごとのスキル（日本語）：requirements、mock、db-design、api-design、ai-design、tdd、deploy、architecture。依頼文の中でスキルの名前を挙げるか、`/名前` と打って使う
- 困ったときのスキル（日本語）：bootcamp-guide（いま使うスキルの案内）、ask-mentor（メンターへの質問を整える）、wait-what-ja（言葉の言い換え）
- 工程ごとのスキルが中で呼ぶスキル（英語。Addy Osmani、Matt Pocock、Cloudflare のもの）：grilling、spec-driven-development、frontend-ui-engineering、api-and-interface-design、security-and-hardening、test-driven-development、incremental-implementation、debugging-and-error-recovery、shipping-and-launch、documentation-and-adrs、wrangler、workers-best-practices。出どころとライセンスは THIRD_PARTY_NOTICES.md
- 英語のスキルを読んだあとも、返事と作るファイルは日本語で書く
- スキルが作るのは下書きなので、読んで直してから採る

## Next.js の注意書き
@AGENTS.md
