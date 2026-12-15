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

export const SUBMISSIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_key TEXT NOT NULL,
  question_id TEXT NOT NULL,
  selected_option TEXT NOT NULL,
  is_correct INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'android',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const SUBMISSIONS_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_submissions_question_id ON submissions (question_id)`;

let schemaInitPromise = null;

export async function ensureQuestionsSchema(db, options = {}) {
  const { force = false } = options;
  if (!db) {
    throw new Error("D1 바인딩(DB)이 연결되어 있지 않습니다.");
  }

  if (force || !schemaInitPromise) {
    schemaInitPromise = db
      .batch([
        db.prepare(QUESTIONS_TABLE_SQL),
        db.prepare(QUESTIONS_INDEX_SQL),
        db.prepare(SUBMISSIONS_TABLE_SQL),
        db.prepare(SUBMISSIONS_INDEX_SQL),
      ])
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

export async function insertQuestionToDb(db, input) {
  await ensureQuestionsSchema(db);

  const maxRow = await db.prepare("SELECT COALESCE(MAX(no), 0) AS maxNo FROM questions").first();
  const nextNo = input.no !== null ? input.no : Number(maxRow?.maxNo ?? 0) + 1;

  let nextId = input.id;
  if (!nextId) {
    let candidateNo = nextNo;
    while (true) {
      const candidateId = `q_${candidateNo}`;
      const existing = await db
        .prepare("SELECT id FROM questions WHERE id = ?1")
        .bind(candidateId)
        .first();
      if (!existing) {
        nextId = candidateId;
        break;
      }
      candidateNo += 1;
    }
  }

  const duplicateCheck = await db
    .prepare("SELECT id, no FROM questions WHERE id = ?1 OR no = ?2 LIMIT 1")
    .bind(nextId, nextNo)
    .first();

  if (duplicateCheck) {
    const err = new Error("이미 존재하는 문항 ID 또는 문항 번호(no)입니다.");
    err.status = 409;
    throw err;
  }

  await db
    .prepare(
      `INSERT INTO questions (id, no, level, topic, q, options, answer, explain, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, datetime('now'), datetime('now'))`
    )
    .bind(
      nextId,
      nextNo,
      input.level,
      input.topic,
      input.q,
      JSON.stringify(input.options),
      input.answer,
      input.explain
    )
    .run();

  const countRow = await db.prepare("SELECT COUNT(*) AS count FROM questions").first();

  return {
    total: Number(countRow?.count ?? 0),
    question: {
      id: nextId,
      no: nextNo,
      level: input.level,
      topic: input.topic,
      q: input.q,
      options: input.options,
      answer: input.answer,
      explain: input.explain,
    },
  };
}

export async function updateQuestionInDb(db, id, patch) {
  await ensureQuestionsSchema(db);

  const existing = await db
    .prepare(
      "SELECT id, no, level, topic, q, options, answer, explain FROM questions WHERE id = ?1"
    )
    .bind(id)
    .first();

  if (!existing) {
    const err = new Error("수정할 문항을 찾을 수 없습니다.");
    err.status = 404;
    throw err;
  }

  let existingOptions = [];
  try {
    const parsed = JSON.parse(existing.options);
    existingOptions = Array.isArray(parsed) ? parsed : [];
  } catch {
    existingOptions = [];
  }

  const nextNo = patch.no !== undefined ? patch.no : Number(existing.no);
  const nextLevel = patch.level !== undefined ? patch.level : existing.level;
  const nextTopic = patch.topic !== undefined ? patch.topic : existing.topic;
  const nextQ = patch.q !== undefined ? patch.q : existing.q;
  const nextOptions = patch.options !== undefined ? patch.options : existingOptions;
  const nextAnswer = patch.answer !== undefined ? patch.answer : Number(existing.answer);
  const nextExplain = patch.explain !== undefined ? patch.explain : existing.explain;

  if (!Number.isInteger(nextAnswer) || nextAnswer < 0 || nextAnswer >= nextOptions.length) {
    const err = new Error(
      `answer는 0 이상 ${nextOptions.length - 1} 이하의 정수 인덱스여야 합니다.`
    );
    err.status = 400;
    throw err;
  }

  if (nextNo !== Number(existing.no)) {
    const conflict = await db
      .prepare("SELECT id FROM questions WHERE no = ?1 AND id != ?2 LIMIT 1")
      .bind(nextNo, id)
      .first();
    if (conflict) {
      const err = new Error("이미 사용 중인 문항 번호(no)입니다.");
      err.status = 409;
      throw err;
    }
  }

  await db
    .prepare(
      `UPDATE questions
       SET no = ?1, level = ?2, topic = ?3, q = ?4, options = ?5, answer = ?6, explain = ?7, updated_at = datetime('now')
       WHERE id = ?8`
    )
    .bind(
      nextNo,
      nextLevel,
      nextTopic,
      nextQ,
      JSON.stringify(nextOptions),
      nextAnswer,
      nextExplain,
      id
    )
    .run();

  return {
    id,
    no: nextNo,
    level: nextLevel,
    topic: nextTopic,
    q: nextQ,
    options: nextOptions,
    answer: nextAnswer,
    explain: nextExplain,
  };
}

export async function resetQuestionsInDb(db, defaultQuestions, options = {}) {
  const { reseed = true } = options;
  await ensureQuestionsSchema(db, { force: true });

  const beforeRow = await db.prepare("SELECT COUNT(*) AS count FROM questions").first();
  const deletedCount = Number(beforeRow?.count ?? 0);

  const statements = [db.prepare("DELETE FROM questions")];

  if (reseed && Array.isArray(defaultQuestions) && defaultQuestions.length > 0) {
    const insertSql = `
      INSERT INTO questions (id, no, level, topic, q, options, answer, explain, created_at, updated_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, datetime('now'), datetime('now'))
    `;
    for (const item of defaultQuestions) {
      statements.push(
        db
          .prepare(insertSql)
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
    }
  }

  await db.batch(statements);

  const afterRow = await db.prepare("SELECT COUNT(*) AS count FROM questions").first();

  return {
    deletedCount,
    reseeded: Boolean(reseed),
    restoredCount: reseed && Array.isArray(defaultQuestions) ? defaultQuestions.length : 0,
    total: Number(afterRow?.count ?? 0),
  };
}

function roundOneDecimal(value) {
  return Math.round(value * 10) / 10;
}

function resolveQuestionForSubmission(rawQuestionId, byId, byNo) {
  const trimmed = String(rawQuestionId ?? "").trim();
  if (!trimmed) return null;

  const exact = byId.get(trimmed);
  if (exact) return exact;

  const qMatch = trimmed.match(/^q[-_]?0*(\d+)$/i);
  if (qMatch) {
    const num = Number(qMatch[1]);
    return byId.get(`q_${num}`) || byNo.get(num) || null;
  }

  const numMatch = trimmed.match(/^0*(\d+)$/);
  if (numMatch) {
    return byNo.get(Number(numMatch[1])) || null;
  }

  return null;
}

function resolveOptionIndex(options, rawSelectedOption) {
  const trimmed = String(rawSelectedOption ?? "").trim();
  if (!trimmed || !Array.isArray(options) || options.length === 0) {
    return -1;
  }

  const exactIndex = options.findIndex((opt) => String(opt ?? "").trim() === trimmed);
  if (exactIndex !== -1) {
    return exactIndex;
  }

  if (/^\d+$/.test(trimmed)) {
    const idx = Number(trimmed);
    if (Number.isInteger(idx) && idx >= 0 && idx < options.length) {
      return idx;
    }
  }

  return -1;
}

export async function getSubmissionAggregatesFromDb(db, options = {}) {
  const { source = null } = options;
  await ensureQuestionsSchema(db);

  let sql = `
    SELECT
      question_id,
      selected_option,
      COUNT(*) AS count,
      SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS correct_count
    FROM submissions
  `;
  const bindings = [];
  if (source === "web" || source === "android") {
    sql += " WHERE source = ?1";
    bindings.push(source);
  }
  sql += " GROUP BY question_id, selected_option";

  const stmt = db.prepare(sql);
  const res = bindings.length > 0 ? await stmt.bind(...bindings).all() : await stmt.all();
  return res?.results || [];
}

export function applyStatsToQuestions(questions, aggregateRows) {
  const byId = new Map();
  const byNo = new Map();
  const accumulatorById = new Map();

  for (const q of questions) {
    byId.set(q.id, q);
    byNo.set(Number(q.no), q);
    accumulatorById.set(q.id, {
      totalSubmissions: 0,
      correctCount: 0,
      optionCounts: new Array(Array.isArray(q.options) ? q.options.length : 0).fill(0),
      unmatchedCount: 0,
    });
  }

  let unmatchedQuestionSubmissions = 0;
  let globalTotalSubmissions = 0;
  let globalCorrectCount = 0;

  for (const row of aggregateRows) {
    const count = Number(row.count ?? 0);
    const correctCount = Number(row.correct_count ?? 0);
    globalTotalSubmissions += count;
    globalCorrectCount += correctCount;

    const targetQuestion = resolveQuestionForSubmission(row.question_id, byId, byNo);
    if (!targetQuestion) {
      unmatchedQuestionSubmissions += count;
      continue;
    }

    const acc = accumulatorById.get(targetQuestion.id);
    acc.totalSubmissions += count;
    acc.correctCount += correctCount;

    const optIdx = resolveOptionIndex(targetQuestion.options, row.selected_option);
    if (optIdx !== -1) {
      acc.optionCounts[optIdx] += count;
    } else {
      acc.unmatchedCount += count;
    }
  }

  let answeredQuestions = 0;
  const enrichedQuestions = questions.map((q) => {
    const acc = accumulatorById.get(q.id);
    const total = acc.totalSubmissions;
    if (total > 0) {
      answeredQuestions += 1;
    }
    const incorrectCount = total - acc.correctCount;
    const correctRate = total > 0 ? roundOneDecimal((acc.correctCount / total) * 100) : 0;

    const optionStats = (Array.isArray(q.options) ? q.options : []).map((text, index) => {
      const count = acc.optionCounts[index] ?? 0;
      const ratio = total > 0 ? roundOneDecimal((count / total) * 100) : 0;
      return {
        index,
        text,
        count,
        ratio,
        isCorrect: Number(q.answer) === index,
      };
    });

    return {
      ...q,
      stats: {
        totalSubmissions: total,
        correctCount: acc.correctCount,
        incorrectCount,
        correctRate,
        optionCounts: acc.optionCounts,
        optionStats,
        unmatchedCount: acc.unmatchedCount,
      },
    };
  });

  const globalIncorrectCount = globalTotalSubmissions - globalCorrectCount;
  const globalCorrectRate =
    globalTotalSubmissions > 0
      ? roundOneDecimal((globalCorrectCount / globalTotalSubmissions) * 100)
      : 0;

  return {
    questions: enrichedQuestions,
    summary: {
      totalQuestions: questions.length,
      answeredQuestions,
      totalSubmissions: globalTotalSubmissions,
      correctCount: globalCorrectCount,
      incorrectCount: globalIncorrectCount,
      correctRate: globalCorrectRate,
      unmatchedQuestionSubmissions,
    },
  };
}

export async function getQuestionsWithStatsFromDb(db, options = {}) {
  const [questions, aggregateRows] = await Promise.all([
    getQuestionsFromDb(db),
    getSubmissionAggregatesFromDb(db, options),
  ]);
  return applyStatsToQuestions(questions, aggregateRows);
}
