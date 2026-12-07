---
name: db-design
description: 「テーブルを設計して」「データベースを設計して」「マイグレーションを作って」と頼まれたとき。D1（SQLite）の表を docs/db.md に書き、表を作る migrations/0001_init.sql を作る（Section 4.2）。database design, tables, D1 migration.
---

# db-design：表を設計して、マイグレーションを作る（Section 4.2）

## 最初に呼ぶスキル
- D1 のマイグレーションのコマンドを書くときは、Skill ツールで `wrangler` を呼んで確かめる。ただし、このスキルではマイグレーションを流さない（流すのは、人が中身を確かめたあと。Section 4.2）。

## 読むもの
- CLAUDE.md の「見本のデータが使う表と列」と「決めた名前」（テーブルと列が、もう書いてあれば）
- scripts/seed.mts（見本のデータを入れる SQL。buildings、manual_pages、faqs の列を使う）
- docs/backlog.md、docs/mock/、wrangler.jsonc（データベース名 tenant-portal-db、バインディング DB）

## 作るもの
1. **migrations/0001_init.sql**：無ければ `npx wrangler d1 migrations create tenant-portal-db init` で作り、CREATE TABLE と CREATE INDEX を書く
2. **docs/db.md**（全体で150行まで）。読むのは、データベースを初めて設計する人。上から次の順に書く
   1. **この文書の読み方**（3〜5行）：まず「あなたに確かめてほしいこと」と「テーブルの一覧」を読むこと。列の表は、名前と「何を入れるか」だけを見ればよいこと。「細かい決まり」は Section 4.3 で学ぶので、今は読み飛ばしてよいこと
   2. **あなたに確かめてほしいこと**：足りないデータがないかを確かめてもらう。MVP のストーリーごとに、アプリが覚えておく必要があるもの（例：ログインしたままにする → どのビルの人がログインしているか）を挙げ、それを入れるテーブルと列を表にする（列：ストーリー、覚えておくもの、テーブルと列）。最後に「足りないものがあれば、テーブルか列を足すように頼んでください」と1行書く
   3. **テーブルの一覧**：1テーブル1行で、何を覚えるテーブルなのかを話し言葉で書く（例：「buildings：ビルの名前、ログインのコード（ハッシュ）、管理センターの電話番号」）
   4. **テーブルごとの列の表**：列は「列の名前 | 何を入れるか | 例」の3つだけ。building_id には「どのビルのものか（buildings の id）」のように書く
   5. **表どうしの関係**（Mermaid の erDiagram）
   6. **細かい決まり（今は読まなくてよい）**：型、NULL を許すか、既定の値、制約、主キー、外部キー、索引、個人情報が入る列とその扱い。表か箇条書きで短く書く
   7. **設計の理由（書きたければ）**：空けておき、「書き残しておきたいことがあれば書く（書かなくてもよい）」と1行添える
   - 文は短くする。専門用語は、使うところで1回だけ言い換える（例：主キー（1行を見分ける番号））。英語の用語や記号だけの説明を並べない

## このプロジェクトの決まり
- **CLAUDE.md の「見本のデータが使う表と列」は、必ず入れる**（buildings、manual_pages、faqs と、その列）。scripts/seed.mts がこの名前を使うので、名前を変えたり、列を消したりしない
- CLAUDE.md の「決めた名前」に、テーブルと列がもう書いてあれば、そのとおりにする。まだ書いていなければ、次の「おすすめの名前」を案として出し、人に選んでもらう
- おすすめの名前（案。人が別の名前にしてもよい。ただし、見本のデータが使う表と列は変えない）
  - buildings(id INTEGER PRIMARY KEY, name TEXT NOT NULL, access_code_hash TEXT NOT NULL UNIQUE, center_phone TEXT)
  - sessions(id TEXT PRIMARY KEY, building_id INTEGER NOT NULL REFERENCES buildings(id), created_at TEXT NOT NULL DEFAULT (datetime('now')), expires_at TEXT NOT NULL)
  - manual_pages(id INTEGER PRIMARY KEY, building_id INTEGER NOT NULL REFERENCES buildings(id), page INTEGER NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL)
  - faqs(id INTEGER PRIMARY KEY, building_id INTEGER NOT NULL REFERENCES buildings(id), category TEXT NOT NULL, question TEXT NOT NULL, answer TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0)
  - inquiries(id INTEGER PRIMARY KEY, building_id INTEGER NOT NULL REFERENCES buildings(id), session_id TEXT REFERENCES sessions(id), question TEXT NOT NULL, answer TEXT, urgency TEXT CHECK (urgency IN ('high','medium','low')), category TEXT, source_page INTEGER, resolved INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')))
  - MVP で使うのは buildings、sessions、manual_pages、inquiries。faqs は、MVP の画面では使わなくても、見本のデータが入れるので、表は作る。2回目のイテレーションで使う表や列は、2回目で作る機能を決めてから足す（いまは作らない）
- 列を足すときは、NULL を許すか、既定の値を付ける（見本のデータを入れる SQL が通るように）
- 型は INTEGER、TEXT、REAL。日時は TEXT（`datetime('now')`）、真偽は INTEGER（0 か 1）。主キーは `id INTEGER PRIMARY KEY`、セッションの id は TEXT
- どのビルのデータかを、building_id で分けられるようにする。よく絞り込む列（building_id、session_id）に索引を付ける
- ビルのコードは、そのまま保存しない（SHA-256 のハッシュ。access_code_hash）

## 確かめること
- docs/db.md の列と、SQL の列が一致している
- CLAUDE.md の「見本のデータが使う表と列」が、すべてある。「決めた名前」にテーブルと列が書いてあれば、それとも一致している
- 終わったら、人に短く伝える：作った2つのファイル、マイグレーションはまだ流していないこと、docs/db.md の「あなたに確かめてほしいこと」から読んでほしいこと。確かめ終わったら流すコマンドは `npx wrangler d1 migrations apply tenant-portal-db --local`
- 「/db-design」だけで呼ばれたとき（頼みごとの文がないとき）も、このファイルのとおりに作る。CLAUDE.md は変えず、マイグレーションは流さない

## 決めた名前を CLAUDE.md に書き足す
- 人が「この案でよい」「CLAUDE.md に書き足して」と言ったら、CLAUDE.md の「決めた名前」の「テーブルと列：」の行を、決めた表と列に置き換える（上の「おすすめの名前」と同じ書き方で、表ごとに1行。型と制約も書く）
- 人が頼まない限り、CLAUDE.md は変えない。ほかの行や節は変えない
- 書き足したら、人に「エディタで CLAUDE.md を開いて、書き足されたことを確かめてください」と伝える

## やらないこと
- マイグレーションを流さない（--local も --remote も）。本番（--remote）は、Section 8.1 で、人が自分で流す
- 流したあとに 0001_init.sql を直すと、手元の表は変わらない。そのときは、人に「.wrangler/state/v3/d1 を消してから、もう一度 apply する（手元だけ）」と伝える
