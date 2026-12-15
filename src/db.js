/**
 * D1 (SQLite) schema initialization and inspection helpers for auction-quiz-api.
 * Automatically creates the `questions` table matching src/question.json without
 * requiring manual SQL execution in the Cloudflare dashboard.
 */

export const QUESTIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  no INTEGER NOT NULL UNIQUE,
  level TEXT NOT NULL,
  topic TEXT NOT NULL,
  q TEXT NOT NULL,
  options TEXT NOT NULL,
  answer INTEGER NOT NULL,
  explain TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const QUESTIONS_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_questions_no ON questions (no)`;

let schemaInitPromise = null;

export async function ensureQuestionsSchema(db, options = {}) {
  const { force = false } = options;
  if (!db) {
    throw new Error("D1 바인딩(DB)이 연결되어 있지 않습니다.");
  }

  if (force || !schemaInitPromise) {
    schemaInitPromise = db
      .batch([db.prepare(QUESTIONS_TABLE_SQL), db.prepare(QUESTIONS_INDEX_SQL)])
      .catch((err) => {
        schemaInitPromise = null;
        throw err;
      });
  }

  await schemaInitPromise;
}

export async function seedQuestionsToDb(db, questions) {
  await ensureQuestionsSchema(db, { force: true });

  const upsertSql = `
    INSERT INTO questions (id, no, level, topic, q, options, answer, explain, updated_at)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, datetime('now'))
    ON CONFLICT(id) DO UPDATE SET
      no = excluded.no,
      level = excluded.level,
      topic = excluded.topic,
      q = excluded.q,
      options = excluded.options,
      answer = excluded.answer,
      explain = excluded.explain,
      updated_at = datetime('now')
  `;

  const statements = questions.map((item) =>
    db
      .prepare(upsertSql)
      .bind(
        item.id,
        item.no,
        String(item.level ?? ""),
        String(item.topic ?? ""),
        String(item.q ?? ""),
        JSON.stringify(Array.isArray(item.options) ? item.options : []),
        Number(item.answer ?? 0),
        String(item.explain ?? "")
      )
  );

  if (statements.length > 0) {
    await db.batch(statements);
  }

  return statements.length;
}

export async function getQuestionsSchemaStatus(db) {
  if (!db) {
    throw new Error("D1 바인딩(DB)이 연결되어 있지 않습니다.");
  }

  const tableRow = await db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'questions'")
    .first();

  if (!tableRow) {
    return {
      exists: false,
      table: "questions",
      rowCount: 0,
      columns: [],
    };
  }

  const [countRow, pragmaRes] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS count FROM questions").first(),
    db.prepare("PRAGMA table_info(questions)").all(),
  ]);

  const columns = (pragmaRes?.results || []).map((col) => ({
    name: col.name,
    type: col.type,
    notnull: Boolean(col.notnull),
    pk: Boolean(col.pk),
    defaultValue: col.dflt_value ?? null,
  }));

  return {
    exists: true,
    table: "questions",
    rowCount: Number(countRow?.count ?? 0),
    columns,
  };
}

export async function getQuestionsFromDb(db) {
  await ensureQuestionsSchema(db);

  const res = await db
    .prepare(
      "SELECT id, no, level, topic, q, options, answer, explain FROM questions ORDER BY no ASC"
    )
    .all();

  return (res?.results || []).map((row) => {
    let parsedOptions = [];
    try {
      const val = JSON.parse(row.options);
      parsedOptions = Array.isArray(val) ? val : [];
    } catch {
      parsedOptions = [];
    }
    return {
      id: row.id,
      no: Number(row.no),
      level: row.level,
      topic: row.topic,
      q: row.q,
      options: parsedOptions,
      answer: Number(row.answer),
      explain: row.explain,
    };
  });
}
