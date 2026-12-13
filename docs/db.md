# データベースの設計（下書き）

## この文書の読み方
- まず「あなたに確かめてほしいこと」と「テーブルの一覧」を読んでください。
- 列の表は、「列の名前」と「何を入れるか」だけを見れば十分です。
- 「細かい決まり」は Section 4.3 で学ぶので、今は読み飛ばしてかまいません。
- 表を作る SQL は migrations/0001_init.sql にあります（まだ流していません）。

## あなたに確かめてほしいこと
MVP のストーリーごとに、アプリが覚えておく必要があるものと、それを入れる場所です。

| ストーリー | 覚えておくもの | テーブルと列 |
|---|---|---|
| 1 ログイン | ビルの名前（画面に「有楽町Aビル」と出す） | buildings.name |
| 1 ログイン | ログインのコード（ハッシュにしたもの） | buildings.access_code_hash |
| 1 ログイン | どのビルの人がログインしているか | sessions.building_id |
| 1 ログイン | ログインがいつまで使えるか | sessions.expires_at |
| 2 ページを探す | マニュアルの各ページの番号・題・本文 | manual_pages.page、title、content |
| 2 ページを探す | そのページがどのビルのものか | manual_pages.building_id |
| 3 回答 | 送られた質問の文（電話番号などは伏せたあと） | inquiries.question |
| 3 回答 | AI の回答の文と、根拠のページ | inquiries.answer、source_page |
| 3 回答 | お答えできないときに出す電話番号 | buildings.center_phone |
| 4 緊急 | 緊急度（高・中・低） | inquiries.urgency |
| 4 緊急 | そのビルの管理センターの電話番号 | buildings.center_phone |

特に見てほしいところ：
- **全館停電のお知らせ**は、モックでは画面に直接書いてあり、表には入れていません。MVP のストーリーに無いためです。ビルごとにお知らせを登録したい場合は、表（例：notices）を足す必要があります。
- **質問の記録（inquiries）**は、MVP の画面では見せません。2回目の候補（B・C・D の案）で使えるように、いまから残しておく案です。残すときは、電話番号などを伏せた文だけを入れます。

足りないものがあれば、テーブルか列を足すように頼んでください。

## テーブルの一覧
- **buildings**：ビルの名前、ログインのコード（ハッシュ）、管理センターの電話番号
- **sessions**：ログインしたままにするための記録。だれ（どのビル）が、いつまでログインしているか
- **manual_pages**：ビルごとのマニュアルを、1ページずつ分けたもの
- **faqs**：ビルごとのよくある質問と答え（見本のデータが入れる。ストーリー 5 で、相談する画面に分類ごとに表示する）
- **inquiries**：テナントが送った質問と、AI の回答の記録

## テーブルごとの列

### buildings（ビル）
| 列の名前 | 何を入れるか | 例 |
|---|---|---|
| id | ビルの番号（自動で付く） | 1 |
| name | ビルの名前 | 有楽町Aビル |
| access_code_hash | ログインのコードをハッシュ（元に戻せない形）にしたもの | 3f2a…（64文字） |
| center_phone | 管理センターの電話番号 | 03-0000-0000 |

### sessions（ログインの記録）
| 列の名前 | 何を入れるか | 例 |
|---|---|---|
| id | ログインごとの、推測されにくい長い文字列 | 9b1c…e7 |
| building_id | どのビルのものか（buildings の id） | 1 |
| created_at | ログインした日時 | 2026-12-08 10:00:00 |
| expires_at | ログインが切れる日時（SESSION_DAYS 日後） | 2027-01-07 10:00:00 |

### manual_pages（マニュアルのページ）
| 列の名前 | 何を入れるか | 例 |
|---|---|---|
| id | 行の番号（自動で付く） | 12 |
| building_id | どのビルのものか（buildings の id） | 1 |
| page | マニュアルのページ番号 | 3 |
| title | ページの題 | 空調時間 |
| content | ページの本文 | 平日 8:00~20:00、土曜 9:00~15:00 … |

### faqs（よくある質問）
| 列の名前 | 何を入れるか | 例 |
|---|---|---|
| id | 行の番号（自動で付く） | 5 |
| building_id | どのビルのものか（buildings の id） | 2 |
| category | 分類 | ゴミ |
| question | 質問 | 粗大ゴミはどう出せばよいですか？ |
| answer | 答え | 管理センターに事前にご連絡ください。 |
| views | 見られた回数 | 0 |

### inquiries（質問と回答の記録）
| 列の名前 | 何を入れるか | 例 |
|---|---|---|
| id | 行の番号（自動で付く） | 101 |
| building_id | どのビルのものか（buildings の id） | 1 |
| session_id | どのログインから送られたか（sessions の id）。ログインの記録を消すと空になる | 9b1c…e7 |
| question | 質問の文（電話番号などは伏せたあと） | 土曜日も空調は使えますか？ |
| answer | AI の回答の文 | 土曜日は 9:00~15:00 にご利用いただけます。 |
| urgency | 緊急度（high・medium・low） | low |
| category | 質問の分類 | 空調 |
| source_page | 根拠にしたページ番号 | 3 |
| resolved | 解決したか（1＝した、0＝まだ） | 0 |
| created_at | 質問した日時 | 2026-12-08 10:05:00 |

## 表どうしの関係
```mermaid
erDiagram
  buildings ||--o{ sessions : "ログイン"
  buildings ||--o{ manual_pages : "マニュアル"
  buildings ||--o{ faqs : "よくある質問"
  buildings ||--o{ inquiries : "質問"
  sessions |o--o{ inquiries : "送った質問"
```
1つのビルに、ログインの記録・マニュアルのページ・よくある質問・質問の記録が、それぞれたくさんつながります。

## 細かい決まり（今は読まなくてよい）
- 型：数は INTEGER、文字は TEXT。日時は TEXT（`datetime('now')`、世界標準時）。真偽は INTEGER（0 か 1）
- 主キー（1行を見分ける番号）：各表の id。sessions だけ TEXT、ほかは INTEGER（自動で番号が付く）
- 外部キー（ほかの表の id を指す列）：building_id → buildings.id、inquiries.session_id → sessions.id
- inquiries.session_id は ON DELETE SET NULL：期限が切れたログインの記録（sessions の行）を消すと、それを指す質問の記録の session_id は空（NULL）になる。質問の記録は消えずに残り、building_id でビルごとに絞れる
- NULL（空っぽ）を許す列：buildings.center_phone、inquiries の session_id・answer・urgency・category・source_page。ほかは必ず入れる
- 既定の値（入れなかったときの値）：created_at は今の日時、faqs.views と inquiries.resolved は 0
- 制約：buildings.access_code_hash は重ならない（UNIQUE）。inquiries.urgency は high・medium・low のどれか
- 索引（探すのを速くする目次）：sessions・manual_pages・faqs・inquiries の building_id、inquiries.session_id
- 見せるデータは、いつも building_id で、ログインしたビルの分だけに絞る
- 個人情報が入るかもしれない列：inquiries.question・answer。質問の文の電話番号などは、保存する前と AI に送る前に伏せる
- ログインのコードは保存しない。SHA-256 のハッシュ（16進数）だけを access_code_hash に入れる
- buildings・manual_pages・faqs の名前と列は、scripts/seed.mts が使うので変えない

## 設計の理由（書きたければ）
書き残しておきたいことがあれば書く（書かなくてもよい）。
