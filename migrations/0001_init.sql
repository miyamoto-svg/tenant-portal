-- Migration number: 0001 	 2026-12-08T10:21:36.895Z
-- 最初の表を作る。表と列の説明は docs/db.md にある
-- buildings・manual_pages・faqs の列は、見本のデータ（scripts/seed.mts）が使うので、名前を変えない

-- ビル（ログインのコードは、そのまま保存せず SHA-256 のハッシュにする）
CREATE TABLE buildings (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  access_code_hash TEXT NOT NULL UNIQUE,
  center_phone TEXT
);

-- ログインしたままにするための記録（どのビルの人がログインしているか）
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  building_id INTEGER NOT NULL REFERENCES buildings(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);
CREATE INDEX idx_sessions_building_id ON sessions(building_id);

-- マニュアルのページ（質問に関係するページを探すのに使う）
CREATE TABLE manual_pages (
  id INTEGER PRIMARY KEY,
  building_id INTEGER NOT NULL REFERENCES buildings(id),
  page INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL
);
CREATE INDEX idx_manual_pages_building_id ON manual_pages(building_id);

-- よくある質問（MVP の画面では使わないが、見本のデータが入れるので作っておく）
CREATE TABLE faqs (
  id INTEGER PRIMARY KEY,
  building_id INTEGER NOT NULL REFERENCES buildings(id),
  category TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_faqs_building_id ON faqs(building_id);

-- テナントの質問と AI の回答の記録
CREATE TABLE inquiries (
  id INTEGER PRIMARY KEY,
  building_id INTEGER NOT NULL REFERENCES buildings(id),
  -- ログインの記録を消したら、ここを空（NULL）にする。質問の記録は残る
  session_id TEXT REFERENCES sessions(id) ON DELETE SET NULL,
  question TEXT NOT NULL,
  answer TEXT,
  urgency TEXT CHECK (urgency IN ('high', 'medium', 'low')),
  category TEXT,
  source_page INTEGER,
  resolved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_inquiries_building_id ON inquiries(building_id);
CREATE INDEX idx_inquiries_session_id ON inquiries(session_id);
