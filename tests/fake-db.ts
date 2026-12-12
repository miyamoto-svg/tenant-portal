// テストで使う「にせのデータベース」。本物の D1 にはつながない。
// answer(sql, values) で、SQL ごとに返す行を決める（first のとき。run のときも呼ぶので、足した行を覚えられる）。
// 送られた SQL と値は calls に残る
export type FakeCall = { sql: string; values: unknown[] };

export function fakeDb(answer: (sql: string, values: unknown[]) => unknown = () => null) {
  const calls: FakeCall[] = [];
  const db = {
    prepare(sql: string) {
      let values: unknown[] = [];
      const statement = {
        bind(...args: unknown[]) {
          values = args;
          return statement;
        },
        async first() {
          calls.push({ sql, values });
          return answer(sql, values) ?? null;
        },
        async run() {
          calls.push({ sql, values });
          answer(sql, values);
          return { success: true, meta: {} };
        },
      };
      return statement;
    },
  };
  return { db: db as unknown as D1Database, calls };
}
