/**
 * D1 (SQLite) schema initialization and inspection helpers for auction-quiz-api.
 * Automatically creates the `questions` table matching src/question.json without
 * requiring manual SQL execution in the Cloudflare dashboard.
 */

export const QUESTION_CATEGORIES = {
  essential: { code: "essential", label: "필수 문제" },
  anyone: { code: "anyone", label: "누구나 문제" },
};

export function getCategoryLabel(category) {
  return category === "anyone"
    ? QUESTION_CATEGORIES.anyone.label
    : QUESTION_CATEGORIES.essential.label;
}

export function normalizeCategoryValue(rawCategory) {
  if (rawCategory === undefined || rawCategory === null) return null;
  const val = String(rawCategory).trim().toLowerCase();
  if (!val || val === "all" || val === "전체") return "all";
  if (val === "essential" || val === "필수" || val === "필수문제" || val === "필수 문제") {
    return "essential";
  }
  if (val === "anyone" || val === "누구나" || val === "누구나문제" || val === "누구나 문제") {
    return "anyone";
  }
  return undefined;
}

export const QUESTIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  no INTEGER NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'essential',
  author_key TEXT NOT NULL DEFAULT 'admin',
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

export const QUESTIONS_CATEGORY_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_questions_category ON questions (category)`;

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

export const QUESTION_REACTIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS question_reactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question_id TEXT NOT NULL,
  user_key TEXT NOT NULL,
  reaction TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(question_id, user_key)
)`;

export const QUESTION_REACTIONS_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_question_reactions_qid ON question_reactions (question_id)`;

export const AI_AUTO_CONFIG_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS ai_auto_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  enabled INTEGER NOT NULL DEFAULT 0,
  interval_hours INTEGER NOT NULL DEFAULT 6,
  interval_minutes INTEGER NOT NULL DEFAULT 360,
  count INTEGER NOT NULL DEFAULT 5,
  category TEXT NOT NULL DEFAULT 'essential',
  topic TEXT NOT NULL DEFAULT '',
  level TEXT NOT NULL DEFAULT '',
  last_run_at TEXT,
  next_run_at TEXT,
  last_status TEXT NOT NULL DEFAULT 'idle',
  last_generated_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const FAVORITES_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS favorites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_key TEXT NOT NULL,
  question_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_key, question_id)
)`;

export const FAVORITES_USER_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_favorites_user_key ON favorites (user_key)`;

export const FAVORITES_QUESTION_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_favorites_question_id ON favorites (question_id)`;

export const QUESTION_COMMENTS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS question_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question_id TEXT NOT NULL,
  user_key TEXT NOT NULL,
  author_name TEXT,
  content TEXT NOT NULL,
  parent_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const QUESTION_COMMENTS_QUESTION_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_question_comments_qid ON question_comments (question_id)`;

let schemaInitPromise = null;

async function migrateQuestionsColumnsIfNeeded(db) {
  const pragmaRes = await db.prepare("PRAGMA table_info(questions)").all();
  const existingCols = new Set((pragmaRes?.results || []).map((col) => col.name));

  const migrations = [];
  if (!existingCols.has("category")) {
    migrations.push(
      db.prepare("ALTER TABLE questions ADD COLUMN category TEXT NOT NULL DEFAULT 'essential'")
    );
  }
  if (!existingCols.has("author_key")) {
    migrations.push(
      db.prepare("ALTER TABLE questions ADD COLUMN author_key TEXT NOT NULL DEFAULT 'admin'")
    );
  }

  if (migrations.length > 0) {
    await db.batch(migrations);
  }
  await db.prepare(QUESTIONS_CATEGORY_INDEX_SQL).run();
}

export async function ensureQuestionsSchema(db, options = {}) {
  const { force = false } = options;
  if (!db) {
    throw new Error("D1 바인딩(DB)이 연결되어 있지 않습니다.");
  }

  if (force || !schemaInitPromise) {
    schemaInitPromise = (async () => {
      await db.batch([
        db.prepare(QUESTIONS_TABLE_SQL),
        db.prepare(QUESTIONS_INDEX_SQL),
        db.prepare(QUESTIONS_CATEGORY_INDEX_SQL),
        db.prepare(SUBMISSIONS_TABLE_SQL),
        db.prepare(SUBMISSIONS_INDEX_SQL),
        db.prepare(QUESTION_REACTIONS_TABLE_SQL),
        db.prepare(QUESTION_REACTIONS_INDEX_SQL),
        db.prepare(AI_AUTO_CONFIG_TABLE_SQL),
        db.prepare(FAVORITES_TABLE_SQL),
        db.prepare(FAVORITES_USER_INDEX_SQL),
        db.prepare(FAVORITES_QUESTION_INDEX_SQL),
        db.prepare(QUESTION_COMMENTS_TABLE_SQL),
        db.prepare(QUESTION_COMMENTS_QUESTION_INDEX_SQL),
      ]);
      await migrateQuestionsColumnsIfNeeded(db);
    })().catch((err) => {
      schemaInitPromise = null;
      throw err;
    });
  }

  await schemaInitPromise;
}

export async function seedQuestionsToDb(db, questions) {
  await ensureQuestionsSchema(db, { force: true });

  const upsertSql = `
    INSERT INTO questions (id, no, category, author_key, level, topic, q, options, answer, explain, updated_at)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, datetime('now'))
    ON CONFLICT(id) DO UPDATE SET
      no = excluded.no,
      category = excluded.category,
      author_key = excluded.author_key,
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
        item.category === "anyone" ? "anyone" : "essential",
        String(item.authorKey ?? "admin"),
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

export async function getQuestionsFromDb(db, options = {}) {
  const { category = null } = options;
  await ensureQuestionsSchema(db);

  let sql =
    "SELECT id, no, category, author_key, level, topic, q, options, answer, explain FROM questions";
  const bindings = [];
  if (category === "essential" || category === "anyone") {
    sql += " WHERE category = ?1";
    bindings.push(category);
  }
  sql += " ORDER BY no ASC";

  const [qRes, rRes, fRes] = await Promise.all([
    bindings.length > 0 ? db.prepare(sql).bind(...bindings).all() : db.prepare(sql).all(),
    db
      .prepare(
        `SELECT
           question_id,
           SUM(CASE WHEN reaction = 'like' THEN 1 ELSE 0 END) AS likes,
           SUM(CASE WHEN reaction = 'dislike' THEN 1 ELSE 0 END) AS dislikes
         FROM question_reactions
         GROUP BY question_id`
      )
      .all(),
    db
      .prepare(
        `SELECT question_id, COUNT(*) AS count
         FROM favorites
         GROUP BY question_id`
      )
      .all(),
  ]);

  const reactionMap = new Map();
  for (const r of rRes?.results || []) {
    reactionMap.set(r.question_id, {
      likes: Number(r.likes ?? 0),
      dislikes: Number(r.dislikes ?? 0),
    });
  }

  const favoriteMap = new Map();
  for (const f of fRes?.results || []) {
    favoriteMap.set(f.question_id, Number(f.count ?? 0));
  }

  return (qRes?.results || []).map((row) => {
    let parsedOptions = [];
    try {
      const val = JSON.parse(row.options);
      parsedOptions = Array.isArray(val) ? val : [];
    } catch {
      parsedOptions = [];
    }
    const normalizedCategory = row.category === "anyone" ? "anyone" : "essential";
    const feedback = reactionMap.get(row.id) || { likes: 0, dislikes: 0 };
    const favoriteCount = favoriteMap.get(row.id) ?? 0;
    return {
      id: row.id,
      no: Number(row.no),
      category: normalizedCategory,
      categoryLabel: getCategoryLabel(normalizedCategory),
      authorKey: row.author_key || "admin",
      level: row.level,
      topic: row.topic,
      q: row.q,
      options: parsedOptions,
      answer: Number(row.answer),
      explain: row.explain,
      feedback,
      favoriteCount,
    };
  });
}

export async function insertQuestionToDb(db, input) {
  await ensureQuestionsSchema(db);

  const maxRow = await db.prepare("SELECT COALESCE(MAX(no), 0) AS maxNo FROM questions").first();
  const nextNo = input.no !== null && input.no !== undefined ? input.no : Number(maxRow?.maxNo ?? 0) + 1;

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

  const category = input.category === "anyone" ? "anyone" : "essential";
  const authorKey = String(input.authorKey ?? (category === "anyone" ? "anonymous" : "admin")).trim() || "admin";

  await db
    .prepare(
      `INSERT INTO questions (id, no, category, author_key, level, topic, q, options, answer, explain, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, datetime('now'), datetime('now'))`
    )
    .bind(
      nextId,
      nextNo,
      category,
      authorKey,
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
      category,
      categoryLabel: getCategoryLabel(category),
      authorKey,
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
      "SELECT id, no, category, author_key, level, topic, q, options, answer, explain FROM questions WHERE id = ?1"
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

  const existingCategory = existing.category === "anyone" ? "anyone" : "essential";
  const nextNo = patch.no !== undefined ? patch.no : Number(existing.no);
  const nextCategory = patch.category !== undefined ? patch.category : existingCategory;
  const nextAuthorKey =
    patch.authorKey !== undefined ? patch.authorKey : existing.author_key || "admin";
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
       SET no = ?1, category = ?2, author_key = ?3, level = ?4, topic = ?5, q = ?6, options = ?7, answer = ?8, explain = ?9, updated_at = datetime('now')
       WHERE id = ?10`
    )
    .bind(
      nextNo,
      nextCategory,
      nextAuthorKey,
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
    category: nextCategory,
    categoryLabel: getCategoryLabel(nextCategory),
    authorKey: nextAuthorKey,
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
      INSERT INTO questions (id, no, category, author_key, level, topic, q, options, answer, explain, created_at, updated_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, datetime('now'), datetime('now'))
    `;
    for (const item of defaultQuestions) {
      statements.push(
        db
          .prepare(insertSql)
          .bind(
            item.id,
            item.no,
            "essential",
            "admin",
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
  let matchedSubmissions = 0;
  let matchedCorrectCount = 0;
  const categoryCounts = { essential: 0, anyone: 0 };

  const enrichedQuestions = questions.map((q) => {
    if (q.category === "anyone") {
      categoryCounts.anyone += 1;
    } else {
      categoryCounts.essential += 1;
    }

    const acc = accumulatorById.get(q.id);
    const total = acc.totalSubmissions;
    if (total > 0) {
      answeredQuestions += 1;
    }
    matchedSubmissions += total;
    matchedCorrectCount += acc.correctCount;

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

  const matchedIncorrectCount = matchedSubmissions - matchedCorrectCount;
  const matchedCorrectRate =
    matchedSubmissions > 0
      ? roundOneDecimal((matchedCorrectCount / matchedSubmissions) * 100)
      : 0;

  return {
    questions: enrichedQuestions,
    summary: {
      totalQuestions: questions.length,
      categoryCounts,
      answeredQuestions,
      totalSubmissions: matchedSubmissions,
      correctCount: matchedCorrectCount,
      incorrectCount: matchedIncorrectCount,
      correctRate: matchedCorrectRate,
      unmatchedQuestionSubmissions,
    },
  };
}

export async function getQuestionsWithStatsFromDb(db, options = {}) {
  const { category = null, source = null } = options;
  const [questions, aggregateRows] = await Promise.all([
    getQuestionsFromDb(db, { category }),
    getSubmissionAggregatesFromDb(db, { source }),
  ]);
  return applyStatsToQuestions(questions, aggregateRows);
}

export async function saveQuestionFeedbackToDb(db, questionId, userKey, rawReaction) {
  await ensureQuestionsSchema(db);

  const trimmedQId = String(questionId ?? "").trim();
  const trimmedUser = String(userKey ?? "").trim();
  const reactionNorm = String(rawReaction ?? "").trim().toLowerCase();

  if (!trimmedQId || !trimmedUser) {
    const err = new Error("questionId와 userKey 값이 필요합니다.");
    err.status = 400;
    throw err;
  }

  let reaction = "like";
  if (
    reactionNorm === "like" ||
    reactionNorm === "good" ||
    reactionNorm === "1" ||
    reactionNorm === "true" ||
    reactionNorm === "좋아요"
  ) {
    reaction = "like";
  } else if (
    reactionNorm === "dislike" ||
    reactionNorm === "bad" ||
    reactionNorm === "0" ||
    reactionNorm === "false" ||
    reactionNorm === "나빠요" ||
    reactionNorm === "싫어요"
  ) {
    reaction = "dislike";
  } else {
    const err = new Error("reaction은 'like'(좋아요) 또는 'dislike'(나빠요)여야 합니다.");
    err.status = 400;
    throw err;
  }

  const qRow = await db
    .prepare("SELECT id, category FROM questions WHERE id = ?1")
    .bind(trimmedQId)
    .first();

  if (!qRow) {
    const err = new Error("해당 문항을 찾을 수 없습니다.");
    err.status = 404;
    throw err;
  }

  await db
    .prepare(
      `INSERT INTO question_reactions (question_id, user_key, reaction, created_at)
       VALUES (?1, ?2, ?3, datetime('now'))
       ON CONFLICT(question_id, user_key) DO UPDATE SET
         reaction = excluded.reaction,
         created_at = datetime('now')`
    )
    .bind(trimmedQId, trimmedUser, reaction)
    .run();

  const countsRow = await db
    .prepare(
      `SELECT
         SUM(CASE WHEN reaction = 'like' THEN 1 ELSE 0 END) AS likes,
         SUM(CASE WHEN reaction = 'dislike' THEN 1 ELSE 0 END) AS dislikes
       FROM question_reactions
       WHERE question_id = ?1`
    )
    .bind(trimmedQId)
    .first();

  const likes = Number(countsRow?.likes ?? 0);
  const dislikes = Number(countsRow?.dislikes ?? 0);

  let currentCategory = qRow.category === "anyone" ? "anyone" : "essential";
  let promoted = false;

  if (currentCategory === "anyone" && likes >= 100) {
    await db
      .prepare(
        "UPDATE questions SET category = 'essential', updated_at = datetime('now') WHERE id = ?1 AND category = 'anyone'"
      )
      .bind(trimmedQId)
      .run();
    currentCategory = "essential";
    promoted = true;
  }

  return {
    questionId: trimmedQId,
    likes,
    dislikes,
    userReaction: reaction,
    promoted,
    category: currentCategory,
    categoryLabel: getCategoryLabel(currentCategory),
  };
}

export async function deleteQuestionFromDb(db, id) {
  await ensureQuestionsSchema(db);

  const trimmedId = String(id ?? "").trim();
  if (!trimmedId) {
    const err = new Error("삭제할 문항 ID가 필요합니다.");
    err.status = 400;
    throw err;
  }

  const existing = await db
    .prepare("SELECT id, no FROM questions WHERE id = ?1")
    .bind(trimmedId)
    .first();

  if (!existing) {
    const err = new Error("삭제할 문항을 찾을 수 없습니다.");
    err.status = 404;
    throw err;
  }

  await db.batch([
    db.prepare("DELETE FROM questions WHERE id = ?1").bind(trimmedId),
    db.prepare("DELETE FROM favorites WHERE question_id = ?1").bind(trimmedId),
    db.prepare("DELETE FROM question_comments WHERE question_id = ?1").bind(trimmedId),
  ]);

  const countRow = await db.prepare("SELECT COUNT(*) AS count FROM questions").first();

  return {
    deleted: true,
    id: trimmedId,
    total: Number(countRow?.count ?? 0),
  };
}

function shuffleArrayInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function shuffleQuestionsAnswersInDb(db, config = {}) {
  const {
    onlyAnswerZero = true,
    excludeZero = true,
    maxNo = null,
  } = config;

  await ensureQuestionsSchema(db);

  const rowsRes = await db
    .prepare("SELECT id, no, options, answer, explain FROM questions ORDER BY no ASC")
    .all();
  const rows = rowsRes?.results || [];

  const distributionBefore = {};
  const distributionAfter = {};

  const targets = [];
  for (const row of rows) {
    const ans = Number(row.answer);
    distributionBefore[ans] = (distributionBefore[ans] || 0) + 1;

    let opts = [];
    try {
      const parsed = JSON.parse(row.options);
      opts = Array.isArray(parsed) ? parsed : [];
    } catch {
      opts = [];
    }

    const matchesFilter =
      opts.length >= 2 &&
      Number.isInteger(ans) &&
      ans >= 0 &&
      ans < opts.length &&
      (!onlyAnswerZero || ans === 0) &&
      (maxNo === null || Number(row.no) <= maxNo);

    if (matchesFilter) {
      targets.push({ row, opts, ans });
    } else {
      distributionAfter[ans] = (distributionAfter[ans] || 0) + 1;
    }
  }

  // Assign balanced target answer slots across allowed indices (default: 1..N-1, i.e. 2~4번)
  const slotPool = [];
  for (let i = 0; i < targets.length; i++) {
    const len = targets[i].opts.length;
    const minIdx = excludeZero && len >= 2 ? 1 : 0;
    const allowedCount = len - minIdx;
    slotPool.push(minIdx + (i % allowedCount));
  }
  shuffleArrayInPlace(slotPool);

  const updateStatements = [];
  for (let i = 0; i < targets.length; i++) {
    const { row, opts, ans } = targets[i];
    const correctText = opts[ans];
    const others = opts.filter((_, idx) => idx !== ans);
    shuffleArrayInPlace(others);

    let newAnswer = slotPool[i];
    if (newAnswer < 0 || newAnswer >= opts.length) {
      newAnswer = opts.length > 1 ? 1 : 0;
    }

    const newOptions = [...others];
    newOptions.splice(newAnswer, 0, correctText);

    let nextExplain = String(row.explain ?? "");
    nextExplain = nextExplain.replace(
      /정답은\s*[1-4]번(입니다|이다|\.)?/g,
      (match, suffix = "") => `정답은 ${newAnswer + 1}번${suffix}`
    );

    distributionAfter[newAnswer] = (distributionAfter[newAnswer] || 0) + 1;

    updateStatements.push(
      db
        .prepare(
          `UPDATE questions
           SET options = ?1, answer = ?2, explain = ?3, updated_at = datetime('now')
           WHERE id = ?4`
        )
        .bind(JSON.stringify(newOptions), newAnswer, nextExplain, row.id)
    );
  }

  const BATCH_SIZE = 50;
  for (let i = 0; i < updateStatements.length; i += BATCH_SIZE) {
    await db.batch(updateStatements.slice(i, i + BATCH_SIZE));
  }

  return {
    totalQuestions: rows.length,
    updatedCount: targets.length,
    skippedCount: rows.length - targets.length,
    distributionBefore,
    distributionAfter,
  };
}

function formatAiAutoConfigRow(row) {
  const category = row?.category === "anyone" ? "anyone" : "essential";
  const intervalMinutes = Number(row?.interval_minutes ?? (Number(row?.interval_hours ?? 6) * 60));
  return {
    enabled: Boolean(row?.enabled),
    intervalMinutes,
    intervalHours: Math.max(1, Math.round(intervalMinutes / 60)),
    count: Number(row?.count ?? 5),
    category,
    categoryLabel: getCategoryLabel(category),
    topic: row?.topic || "",
    level: row?.level || "",
    lastRunAt: row?.last_run_at || null,
    nextRunAt: row?.next_run_at || null,
    lastStatus: row?.last_status || "idle",
    lastGeneratedCount: Number(row?.last_generated_count ?? 0),
    lastError: row?.last_error || null,
    updatedBy: row?.updated_by || null,
    updatedAt: row?.updated_at || null,
  };
}

export async function getAiAutoConfigFromDb(db) {
  await ensureQuestionsSchema(db);
  await db.prepare("INSERT OR IGNORE INTO ai_auto_config (id) VALUES (1)").run();
  
  // Check if interval_minutes column exists, if not add it via migration
  try {
    const pragmaRes = await db.prepare("PRAGMA table_info(ai_auto_config)").all();
    const cols = new Set((pragmaRes?.results || []).map((c) => c.name));
    if (!cols.has("interval_minutes")) {
      await db.prepare("ALTER TABLE ai_auto_config ADD COLUMN interval_minutes INTEGER NOT NULL DEFAULT 360").run();
      await db.prepare("UPDATE ai_auto_config SET interval_minutes = interval_hours * 60 WHERE interval_minutes IS NULL OR interval_minutes = 360").run();
    }
  } catch {
    // ignore
  }

  const row = await db
    .prepare(
      `SELECT id, enabled, interval_hours, interval_minutes, count, category, topic, level,
              last_run_at, next_run_at, last_status, last_generated_count, last_error,
              updated_by, updated_at
       FROM ai_auto_config WHERE id = 1`
    )
    .first();
  return formatAiAutoConfigRow(row);
}

export async function updateAiAutoConfigInDb(db, patch, updatedBy = "admin") {
  const current = await getAiAutoConfigFromDb(db);

  let nextEnabled = current.enabled;
  if (patch.enabled !== undefined) {
    if (typeof patch.enabled === "boolean") {
      nextEnabled = patch.enabled;
    } else if (patch.enabled === 1 || patch.enabled === "1" || patch.enabled === "true") {
      nextEnabled = true;
    } else if (patch.enabled === 0 || patch.enabled === "0" || patch.enabled === "false") {
      nextEnabled = false;
    } else {
      const err = new Error("enabled 값은 boolean(true 또는 false)이어야 합니다.");
      err.status = 400;
      throw err;
    }
  }

  let nextIntervalMinutes = current.intervalMinutes;
  if (patch.intervalMinutes !== undefined) {
    const parsed = Number(patch.intervalMinutes);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10080) {
      const err = new Error("intervalMinutes는 1 이상 10080 이하의 정수(분 단위)여야 합니다.");
      err.status = 400;
      throw err;
    }
    nextIntervalMinutes = parsed;
  } else if (patch.intervalHours !== undefined) {
    const parsed = Number(patch.intervalHours);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 168) {
      const err = new Error("intervalHours는 1 이상 168 이하의 정수여야 합니다.");
      err.status = 400;
      throw err;
    }
    nextIntervalMinutes = parsed * 60;
  }
  const nextIntervalHours = Math.max(1, Math.round(nextIntervalMinutes / 60));

  let nextCount = current.count;
  if (patch.count !== undefined) {
    const parsedCount = Number(patch.count);
    if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 10) {
      const err = new Error("count는 1 이상 10 이하의 정수여야 합니다.");
      err.status = 400;
      throw err;
    }
    nextCount = parsedCount;
  }

  let nextCategory = current.category;
  if (patch.category !== undefined) {
    const normalized = normalizeCategoryValue(patch.category);
    if (normalized !== "essential" && normalized !== "anyone") {
      const err = new Error("category는 essential(필수 문제) 또는 anyone(누구나 문제) 이어야 합니다.");
      err.status = 400;
      throw err;
    }
    nextCategory = normalized;
  }

  const nextTopic =
    patch.topic !== undefined ? String(patch.topic ?? "").trim() : current.topic;
  const nextLevel =
    patch.level !== undefined ? String(patch.level ?? "").trim() : current.level;

  const nowMs = Date.now();
  const intervalMs = nextIntervalMinutes * 60 * 1000;
  const intervalChanged =
    (patch.intervalMinutes !== undefined && nextIntervalMinutes !== current.intervalMinutes) ||
    (patch.intervalHours !== undefined && nextIntervalMinutes !== current.intervalMinutes);
  const baseMs = current.lastRunAt ? Date.parse(current.lastRunAt) : nowMs;
  const expectedTargetMs = (Number.isFinite(baseMs) ? baseMs : nowMs) + intervalMs;
  const currentNextMs = current.nextRunAt ? Date.parse(current.nextRunAt) : NaN;
  const isStaleNextRun =
    Number.isFinite(currentNextMs) && currentNextMs > expectedTargetMs + 60 * 1000;

  let nextRunAt = current.nextRunAt;
  if (!nextEnabled) {
    nextRunAt = null;
  } else if (!current.enabled || !current.nextRunAt) {
    nextRunAt = new Date(nowMs + intervalMs).toISOString();
  } else if (intervalChanged || isStaleNextRun) {
    nextRunAt = new Date(Math.max(expectedTargetMs, nowMs)).toISOString();
  }

  await db
    .prepare(
      `UPDATE ai_auto_config
       SET enabled = ?1,
           interval_hours = ?2,
           interval_minutes = ?3,
           count = ?4,
           category = ?5,
           topic = ?6,
           level = ?7,
           next_run_at = ?8,
           updated_by = ?9,
           updated_at = datetime('now')
       WHERE id = 1`
    )
    .bind(
      nextEnabled ? 1 : 0,
      nextIntervalHours,
      nextIntervalMinutes,
      nextCount,
      nextCategory,
      nextTopic,
      nextLevel,
      nextRunAt,
      String(updatedBy || "admin")
    )
    .run();

  return getAiAutoConfigFromDb(db);
}

export async function tryAcquireAiAutoRunLock(db) {
  const current = await getAiAutoConfigFromDb(db);
  if (current.lastStatus === "running" && current.updatedAt) {
    const updatedMs = Date.parse(
      current.updatedAt.endsWith("Z") ? current.updatedAt : `${current.updatedAt.replace(" ", "T")}Z`
    );
    if (Number.isFinite(updatedMs) && Date.now() - updatedMs < 10 * 60 * 1000) {
      return { acquired: false, config: current };
    }
  }

  await db
    .prepare(
      `UPDATE ai_auto_config
       SET last_status = 'running', updated_at = datetime('now')
       WHERE id = 1`
    )
    .run();

  return { acquired: true, config: current };
}

export async function recordAiAutoRunResultInDb(db, result) {
  const {
    lastRunAt,
    nextRunAt,
    lastStatus,
    lastGeneratedCount = 0,
    lastError = null,
  } = result;

  await db
    .prepare(
      `UPDATE ai_auto_config
       SET last_run_at = ?1,
           next_run_at = ?2,
           last_status = ?3,
           last_generated_count = ?4,
           last_error = ?5,
           updated_at = datetime('now')
       WHERE id = 1`
    )
    .bind(
      lastRunAt,
      nextRunAt,
      lastStatus,
      Number(lastGeneratedCount) || 0,
      lastError ? String(lastError) : null
    )
    .run();

  return getAiAutoConfigFromDb(db);
}

export async function getUserFavoritesFromDb(db, userKey) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    return [];
  }

  const res = await db
    .prepare(
      `SELECT question_id
       FROM favorites
       WHERE user_key = ?1
       ORDER BY created_at ASC, id ASC`
    )
    .bind(trimmedUser)
    .all();

  return (res?.results || []).map((row) => String(row.question_id));
}

export async function setQuestionFavoriteInDb(db, questionId, userKey, isFavorite) {
  await ensureQuestionsSchema(db);

  const trimmedQId = String(questionId ?? "").trim();
  const trimmedUser = String(userKey ?? "").trim();

  if (!trimmedQId || !trimmedUser) {
    const err = new Error("questionId와 사용자 인증 정보(userKey)가 필요합니다.");
    err.status = 400;
    throw err;
  }

  const qRow = await db
    .prepare("SELECT id FROM questions WHERE id = ?1")
    .bind(trimmedQId)
    .first();

  if (!qRow) {
    const err = new Error("해당 문항을 찾을 수 없습니다.");
    err.status = 404;
    throw err;
  }

  if (isFavorite) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO favorites (user_key, question_id, created_at)
         VALUES (?1, ?2, datetime('now'))`
      )
      .bind(trimmedUser, trimmedQId)
      .run();
  } else {
    await db
      .prepare("DELETE FROM favorites WHERE user_key = ?1 AND question_id = ?2")
      .bind(trimmedUser, trimmedQId)
      .run();
  }

  const countRow = await db
    .prepare("SELECT COUNT(*) AS count FROM favorites WHERE question_id = ?1")
    .bind(trimmedQId)
    .first();

  return {
    questionId: trimmedQId,
    isFavorite: Boolean(isFavorite),
    favoriteCount: Number(countRow?.count ?? 0),
  };
}

export async function getCommentsForQuestionFromDb(db, questionId) {
  await ensureQuestionsSchema(db);
  const trimmedQId = String(questionId ?? "").trim();
  if (!trimmedQId) {
    return [];
  }

  const res = await db
    .prepare(
      `SELECT id, question_id, user_key, author_name, content, parent_id, created_at
       FROM question_comments
       WHERE question_id = ?1
       ORDER BY created_at ASC, id ASC`
    )
    .bind(trimmedQId)
    .all();

  const rawRows = res?.results || [];
  const map = new Map();
  const rootComments = [];

  for (const r of rawRows) {
    const item = {
      id: Number(r.id),
      questionId: String(r.question_id),
      userKey: String(r.user_key),
      authorName: r.author_name ? String(r.author_name) : null,
      content: String(r.content),
      parentId: r.parent_id !== null && r.parent_id !== undefined ? Number(r.parent_id) : null,
      createdAt: String(r.created_at),
      replies: [],
    };
    map.set(item.id, item);
  }

  for (const item of map.values()) {
    if (item.parentId && map.has(item.parentId)) {
      map.get(item.parentId).replies.push(item);
    } else {
      rootComments.push(item);
    }
  }

  return rootComments;
}

export async function addCommentToDb(db, questionId, userKey, content, options = {}) {
  await ensureQuestionsSchema(db);
  const trimmedQId = String(questionId ?? "").trim();
  const trimmedUser = String(userKey ?? "").trim();
  const text = String(content ?? "").trim();
  const parentId = options.parentId !== undefined && options.parentId !== null && String(options.parentId).trim() !== ""
    ? Number(options.parentId)
    : null;
  const authorName = options.authorName ? String(options.authorName).trim() : null;

  if (!trimmedQId || !trimmedUser || !text) {
    const err = new Error("questionId, userKey, content 값이 필요합니다.");
    err.status = 400;
    throw err;
  }

  const qRow = await db.prepare("SELECT id FROM questions WHERE id = ?1").bind(trimmedQId).first();
  if (!qRow) {
    const err = new Error("해당 문항을 찾을 수 없습니다.");
    err.status = 404;
    throw err;
  }

  if (parentId !== null) {
    const parentRow = await db.prepare("SELECT id FROM question_comments WHERE id = ?1 AND question_id = ?2").bind(parentId, trimmedQId).first();
    if (!parentRow) {
      const err = new Error("상위 답변(부모 댓글)을 찾을 수 없습니다.");
      err.status = 404;
      throw err;
    }
  }

  const res = await db
    .prepare(
      `INSERT INTO question_comments (question_id, user_key, author_name, content, parent_id, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, datetime('now'))`
    )
    .bind(trimmedQId, trimmedUser, authorName, text, parentId)
    .run();

  const newId = res.meta?.last_row_id;
  const created = await db
    .prepare("SELECT id, question_id, user_key, author_name, content, parent_id, created_at FROM question_comments WHERE id = ?1")
    .bind(newId)
    .first();

  return {
    id: Number(created.id),
    questionId: String(created.question_id),
    userKey: String(created.user_key),
    authorName: created.author_name ? String(created.author_name) : null,
    content: String(created.content),
    parentId: created.parent_id !== null ? Number(created.parent_id) : null,
    createdAt: String(created.created_at),
  };
}

export async function deleteCommentFromDb(db, commentId, userKey, isAdmin = false) {
  await ensureQuestionsSchema(db);
  const cId = Number(commentId);
  const trimmedUser = String(userKey ?? "").trim();
  if (!Number.isInteger(cId) || cId <= 0) {
    const err = new Error("유효한 댓글 ID가 필요합니다.");
    err.status = 400;
    throw err;
  }

  const comment = await db.prepare("SELECT id, user_key FROM question_comments WHERE id = ?1").bind(cId).first();
  if (!comment) {
    const err = new Error("댓글을 찾을 수 없습니다.");
    err.status = 404;
    throw err;
  }

  if (!isAdmin && comment.user_key !== trimmedUser) {
    const err = new Error("댓글을 삭제할 권한이 없습니다.");
    err.status = 403;
    throw err;
  }

  await db.batch([
    db.prepare("DELETE FROM question_comments WHERE id = ?1").bind(cId),
    db.prepare("DELETE FROM question_comments WHERE parent_id = ?1").bind(cId),
  ]);

  return { deleted: true, id: cId };
}

export async function gradeQuizSetInDb(db, { userKey, answers, source = "android" }) {
  await ensureQuestionsSchema(db);

  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    const err = new Error("userKey(또는 로그인 토큰) 값이 필요합니다.");
    err.status = 400;
    throw err;
  }

  if (!Array.isArray(answers) || answers.length === 0) {
    const err = new Error("answers 배열에 채점할 답안을 1개 이상 전달해야 합니다.");
    err.status = 400;
    throw err;
  }

  const qRes = await db
    .prepare("SELECT id, no, options, answer FROM questions")
    .all();

  const byId = new Map();
  const byNo = new Map();
  for (const row of qRes?.results || []) {
    let parsedOptions = [];
    try {
      const val = JSON.parse(row.options);
      parsedOptions = Array.isArray(val) ? val : [];
    } catch {
      parsedOptions = [];
    }
    const qObj = {
      id: row.id,
      no: Number(row.no),
      options: parsedOptions,
      answer: Number(row.answer),
    };
    byId.set(qObj.id, qObj);
    byNo.set(qObj.no, qObj);
  }

  const results = [];
  const insertStatements = [];
  let answeredCount = 0;
  let correctCount = 0;

  for (const item of answers) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      const err = new Error("answers 배열의 각 항목은 객체여야 합니다.");
      err.status = 400;
      throw err;
    }

    const rawQuestionId = String(item.questionId ?? item.question_id ?? "").trim();
    if (!rawQuestionId) {
      const err = new Error("answers 항목에 questionId 값이 필요합니다.");
      err.status = 400;
      throw err;
    }

    const targetQuestion = resolveQuestionForSubmission(rawQuestionId, byId, byNo);
    if (!targetQuestion) {
      const err = new Error(`존재하지 않는 문항입니다: ${rawQuestionId}`);
      err.status = 404;
      throw err;
    }

    const options = targetQuestion.options;
    const correctIndex = targetQuestion.answer;

    const rawSelectedIndex = item.selectedIndex ?? item.selected_index;
    const rawSelectedOption = String(item.selectedOption ?? item.selected_option ?? "").trim();

    let selectedIndex = null;
    if (rawSelectedIndex !== undefined && rawSelectedIndex !== null && String(rawSelectedIndex).trim() !== "") {
      const parsedIdx = Number(rawSelectedIndex);
      if (!Number.isInteger(parsedIdx) || parsedIdx < 0 || parsedIdx >= options.length) {
        const err = new Error(`유효하지 않은 selectedIndex입니다 (${targetQuestion.id}).`);
        err.status = 400;
        throw err;
      }
      selectedIndex = parsedIdx;
    } else if (rawSelectedOption) {
      const resolvedIdx = resolveOptionIndex(options, rawSelectedOption);
      if (resolvedIdx !== -1) {
        selectedIndex = resolvedIdx;
      }
    }

    const isAnswered = selectedIndex !== null || rawSelectedOption.length > 0;
    const isCorrect = selectedIndex !== null && selectedIndex === correctIndex;

    if (isAnswered) {
      answeredCount += 1;
      if (isCorrect) {
        correctCount += 1;
      }
      const optionValueForDb =
        rawSelectedOption || String(options[selectedIndex] ?? selectedIndex);

      insertStatements.push(
        db
          .prepare(
            `INSERT INTO submissions (user_key, question_id, selected_option, is_correct, source)
             VALUES (?1, ?2, ?3, ?4, ?5)`
          )
          .bind(trimmedUser, targetQuestion.id, optionValueForDb, isCorrect ? 1 : 0, source)
      );
    }

    results.push({
      questionId: targetQuestion.id,
      selectedIndex,
      correctIndex,
      isCorrect,
    });
  }

  const BATCH_SIZE = 50;
  for (let i = 0; i < insertStatements.length; i += BATCH_SIZE) {
    await db.batch(insertStatements.slice(i, i + BATCH_SIZE));
  }

  const total = answers.length;
  const wrongCount = total - correctCount;
  const scoreRate = total > 0 ? roundOneDecimal((correctCount / total) * 100) : 0;

  return {
    total,
    answeredCount,
    correctCount,
    wrongCount,
    scoreRate,
    results,
  };
}
