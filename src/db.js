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
  study_info TEXT NOT NULL DEFAULT '',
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
  quiz_day INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const SUBMISSIONS_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_submissions_question_id ON submissions (question_id)`;

export const SUBMISSIONS_USER_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_submissions_user_key ON submissions (user_key, question_id, id DESC)`;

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
  model TEXT NOT NULL DEFAULT 'gemini-2.5-flash',
  last_run_at TEXT,
  next_run_at TEXT,
  last_status TEXT NOT NULL DEFAULT 'idle',
  last_generated_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const STUDY_INFO_AUTO_CONFIG_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS study_info_auto_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  enabled INTEGER NOT NULL DEFAULT 0,
  interval_hours INTEGER NOT NULL DEFAULT 6,
  interval_minutes INTEGER NOT NULL DEFAULT 360,
  batch_size INTEGER NOT NULL DEFAULT 5,
  model TEXT NOT NULL DEFAULT 'gemini-2.5-flash',
  last_run_at TEXT,
  next_run_at TEXT,
  last_status TEXT NOT NULL DEFAULT 'idle',
  last_updated_count INTEGER NOT NULL DEFAULT 0,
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

export const USER_RANKS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS user_ranks (
  user_key TEXT PRIMARY KEY,
  display_name TEXT,
  total_points INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  total_answered INTEGER NOT NULL DEFAULT 0,
  total_correct INTEGER NOT NULL DEFAULT 0,
  last_goal_date TEXT,
  last_active_date TEXT,
  start_day INTEGER,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const USER_RANKS_POINTS_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_user_ranks_points ON user_ranks (total_points DESC, updated_at ASC)`;

export const USER_DAILY_PROGRESS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS user_daily_progress (
  user_key TEXT NOT NULL,
  activity_date TEXT NOT NULL,
  answered_count INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  base_points INTEGER NOT NULL DEFAULT 0,
  bonus_points INTEGER NOT NULL DEFAULT 0,
  comment_count INTEGER NOT NULL DEFAULT 0,
  comment_points INTEGER NOT NULL DEFAULT 0,
  daily_goal_completed INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_key, activity_date)
)`;

export const USER_PROFILES_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS user_profiles (
  user_key TEXT PRIMARY KEY,
  nickname TEXT,
  nickname_normalized TEXT,
  email TEXT,
  provider TEXT,
  needs_nickname_setup INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const USER_PROFILES_NICKNAME_UNIQUE_INDEX_SQL = `
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_profiles_nickname_unique
ON user_profiles (nickname_normalized)
WHERE nickname_normalized IS NOT NULL`;

export const USER_NOTIFICATION_SETTINGS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS user_notification_settings (
  user_key TEXT PRIMARY KEY,
  notifications_enabled INTEGER NOT NULL DEFAULT 0,
  topics_json TEXT NOT NULL DEFAULT '{}',
  permission_status TEXT NOT NULL DEFAULT 'default',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const USER_FCM_TOKENS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS user_fcm_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_key TEXT NOT NULL,
  fcm_token TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL DEFAULT 'web',
  device_label TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const USER_FCM_TOKENS_USER_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_user_fcm_tokens_user_key
ON user_fcm_tokens (user_key, is_active, updated_at DESC)`;

let schemaInitPromise = null;

async function migrateUserDailyProgressColumnsIfNeeded(db) {
  const pragmaRes = await db.prepare("PRAGMA table_info(user_daily_progress)").all();
  const existingCols = new Set((pragmaRes?.results || []).map((col) => col.name));
  const migrations = [];
  if (!existingCols.has("comment_count")) {
    migrations.push(
      db.prepare("ALTER TABLE user_daily_progress ADD COLUMN comment_count INTEGER NOT NULL DEFAULT 0")
    );
  }
  if (!existingCols.has("comment_points")) {
    migrations.push(
      db.prepare("ALTER TABLE user_daily_progress ADD COLUMN comment_points INTEGER NOT NULL DEFAULT 0")
    );
  }
  if (migrations.length > 0) {
    await db.batch(migrations);
  }
}

async function migrateUserRanksColumnsIfNeeded(db) {
  const pragmaRes = await db.prepare("PRAGMA table_info(user_ranks)").all();
  const existingCols = new Set((pragmaRes?.results || []).map((col) => col.name));
  if (!existingCols.has("start_day")) {
    await db.prepare("ALTER TABLE user_ranks ADD COLUMN start_day INTEGER").run();
  }
}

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
  if (!existingCols.has("study_info")) {
    migrations.push(
      db.prepare("ALTER TABLE questions ADD COLUMN study_info TEXT NOT NULL DEFAULT ''")
    );
  }

  if (migrations.length > 0) {
    await db.batch(migrations);
  }
  await db.prepare(QUESTIONS_CATEGORY_INDEX_SQL).run();
}

async function migrateSubmissionsColumnsIfNeeded(db) {
  const pragmaRes = await db.prepare("PRAGMA table_info(submissions)").all();
  const existingCols = new Set((pragmaRes?.results || []).map((col) => col.name));
  if (!existingCols.has("quiz_day")) {
    await db.prepare("ALTER TABLE submissions ADD COLUMN quiz_day INTEGER").run();
  }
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
        db.prepare(SUBMISSIONS_USER_INDEX_SQL),
        db.prepare(QUESTION_REACTIONS_TABLE_SQL),
        db.prepare(QUESTION_REACTIONS_INDEX_SQL),
        db.prepare(AI_AUTO_CONFIG_TABLE_SQL),
        db.prepare(STUDY_INFO_AUTO_CONFIG_TABLE_SQL),
        db.prepare(FAVORITES_TABLE_SQL),
        db.prepare(FAVORITES_USER_INDEX_SQL),
        db.prepare(FAVORITES_QUESTION_INDEX_SQL),
        db.prepare(QUESTION_COMMENTS_TABLE_SQL),
        db.prepare(QUESTION_COMMENTS_QUESTION_INDEX_SQL),
        db.prepare(USER_RANKS_TABLE_SQL),
        db.prepare(USER_RANKS_POINTS_INDEX_SQL),
        db.prepare(USER_DAILY_PROGRESS_TABLE_SQL),
        db.prepare(USER_PROFILES_TABLE_SQL),
        db.prepare(USER_PROFILES_NICKNAME_UNIQUE_INDEX_SQL),
        db.prepare(USER_NOTIFICATION_SETTINGS_TABLE_SQL),
        db.prepare(USER_FCM_TOKENS_TABLE_SQL),
        db.prepare(USER_FCM_TOKENS_USER_INDEX_SQL),
      ]);
      await migrateQuestionsColumnsIfNeeded(db);
      await migrateSubmissionsColumnsIfNeeded(db);
      await migrateUserDailyProgressColumnsIfNeeded(db);
      await migrateUserRanksColumnsIfNeeded(db);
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
    INSERT INTO questions (id, no, category, author_key, level, topic, q, options, answer, explain, study_info, updated_at)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, datetime('now'))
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
      study_info = CASE
        WHEN excluded.study_info != '' THEN excluded.study_info
        ELSE questions.study_info
      END,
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
        String(item.explain ?? ""),
        String(item.studyInfo ?? item.study_info ?? "").trim()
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

function escapeLikePattern(value) {
  return String(value ?? "").replace(/[\\%_]/g, "\\$&");
}

export async function getQuestionsFromDb(db, options = {}) {
  const {
    category = null,
    search = "",
    topic = "",
    level = "",
    authorKey = "",
    sort = "no_asc",
  } = options;
  await ensureQuestionsSchema(db);

  let sql =
    "SELECT id, no, category, author_key, level, topic, q, options, answer, explain, study_info FROM questions";
  const conditions = [];
  const bindings = [];

  if (category === "essential" || category === "anyone") {
    bindings.push(category);
    conditions.push(`category = ?${bindings.length}`);
  }

  const trimmedSearch = String(search ?? "").trim();
  if (trimmedSearch) {
    const pattern = `%${escapeLikePattern(trimmedSearch)}%`;
    bindings.push(pattern);
    const p = `?${bindings.length}`;
    conditions.push(
      `(LOWER(id) LIKE LOWER(${p}) ESCAPE '\\' OR CAST(no AS TEXT) LIKE ${p} ESCAPE '\\' OR LOWER(q) LIKE LOWER(${p}) ESCAPE '\\' OR LOWER(topic) LIKE LOWER(${p}) ESCAPE '\\' OR LOWER(options) LIKE LOWER(${p}) ESCAPE '\\' OR LOWER(explain) LIKE LOWER(${p}) ESCAPE '\\' OR LOWER(author_key) LIKE LOWER(${p}) ESCAPE '\\')`
    );
  }

  const trimmedTopic = String(topic ?? "").trim();
  if (trimmedTopic) {
    bindings.push(`%${escapeLikePattern(trimmedTopic)}%`);
    conditions.push(`LOWER(topic) LIKE LOWER(?${bindings.length}) ESCAPE '\\'`);
  }

  const trimmedLevel = String(level ?? "").trim();
  if (trimmedLevel) {
    bindings.push(trimmedLevel);
    conditions.push(`LOWER(level) = LOWER(?${bindings.length})`);
  }

  const trimmedAuthorKey = String(authorKey ?? "").trim();
  if (trimmedAuthorKey) {
    bindings.push(trimmedAuthorKey);
    conditions.push(`LOWER(author_key) = LOWER(?${bindings.length})`);
  }

  if (conditions.length > 0) {
    sql += ` WHERE ${conditions.join(" AND ")}`;
  }

  if (sort === "no_desc") {
    sql += " ORDER BY no DESC, id DESC";
  } else if (sort === "newest") {
    sql += " ORDER BY updated_at DESC, no DESC, id DESC";
  } else if (sort === "difficulty_asc" || sort === "difficulty_desc") {
    const dir = sort === "difficulty_desc" ? "DESC" : "ASC";
    sql += ` ORDER BY CASE
      WHEN LOWER(TRIM(level)) IN ('하', '초', '초급', '입문', '쉬움', 'easy', 'low') THEN 1
      WHEN LOWER(TRIM(level)) IN ('상', '고', '고급', '심화', '어려움', 'hard', 'high') THEN 3
      ELSE 2
    END ${dir}, no ASC, id ASC`;
  } else {
    sql += " ORDER BY no ASC, id ASC";
  }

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
      studyInfo: String(row.study_info ?? ""),
      feedback,
      favoriteCount,
    };
  });
}

export async function getQuestionByIdFromDb(db, id) {
  await ensureQuestionsSchema(db);
  const trimmedId = String(id ?? "").trim();
  if (!trimmedId) return null;

  const row = await db
    .prepare(
      "SELECT id, no, category, author_key, level, topic, q, options, answer, explain, study_info FROM questions WHERE id = ?1 LIMIT 1"
    )
    .bind(trimmedId)
    .first();

  if (!row) return null;

  let parsedOptions = [];
  try {
    const val = JSON.parse(row.options);
    parsedOptions = Array.isArray(val) ? val : [];
  } catch {
    parsedOptions = [];
  }
  const normalizedCategory = row.category === "anyone" ? "anyone" : "essential";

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
    studyInfo: String(row.study_info ?? ""),
  };
}

export async function getQuestionsMissingStudyInfoFromDb(db, limit = 10) {
  await ensureQuestionsSchema(db);
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 20);
  const res = await db
    .prepare(
      `SELECT id, no, category, author_key, level, topic, q, options, answer, explain, study_info
       FROM questions
       WHERE TRIM(COALESCE(study_info, '')) = ''
       ORDER BY no ASC, id ASC
       LIMIT ?1`
    )
    .bind(safeLimit)
    .all();

  return (res?.results || []).map((row) => {
    let parsedOptions = [];
    try {
      const val = JSON.parse(row.options);
      parsedOptions = Array.isArray(val) ? val : [];
    } catch {
      parsedOptions = [];
    }
    const normalizedCategory = row.category === "anyone" ? "anyone" : "essential";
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
      studyInfo: String(row.study_info ?? ""),
    };
  });
}

export async function updateQuestionStudyInfoBatchInDb(db, entries) {
  await ensureQuestionsSchema(db);
  const validEntries = (Array.isArray(entries) ? entries : [])
    .map((entry) => ({
      id: String(entry?.id ?? "").trim(),
      studyInfo: String(entry?.studyInfo ?? "").trim(),
    }))
    .filter((entry) => entry.id && entry.studyInfo);

  if (validEntries.length === 0) return 0;

  const statements = validEntries.map((entry) =>
    db
      .prepare("UPDATE questions SET study_info = ?1, updated_at = datetime('now') WHERE id = ?2")
      .bind(entry.studyInfo, entry.id)
  );

  const BATCH_SIZE = 50;
  for (let i = 0; i < statements.length; i += BATCH_SIZE) {
    await db.batch(statements.slice(i, i + BATCH_SIZE));
  }

  return validEntries.length;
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
  const studyInfo = String(input.studyInfo ?? input.study_info ?? "").trim();

  await db
    .prepare(
      `INSERT INTO questions (id, no, category, author_key, level, topic, q, options, answer, explain, study_info, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, datetime('now'), datetime('now'))`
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
      input.explain,
      studyInfo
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
      studyInfo,
    },
  };
}

export async function updateQuestionInDb(db, id, patch) {
  await ensureQuestionsSchema(db);

  const existing = await db
    .prepare(
      "SELECT id, no, category, author_key, level, topic, q, options, answer, explain, study_info FROM questions WHERE id = ?1"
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
  const nextStudyInfo =
    patch.studyInfo !== undefined
      ? String(patch.studyInfo ?? "").trim()
      : patch.study_info !== undefined
        ? String(patch.study_info ?? "").trim()
        : String(existing.study_info ?? "").trim();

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
       SET no = ?1, category = ?2, author_key = ?3, level = ?4, topic = ?5, q = ?6, options = ?7, answer = ?8, explain = ?9, study_info = ?10, updated_at = datetime('now')
       WHERE id = ?11`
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
      nextStudyInfo,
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
    studyInfo: nextStudyInfo,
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
      INSERT INTO questions (id, no, category, author_key, level, topic, q, options, answer, explain, study_info, created_at, updated_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, datetime('now'), datetime('now'))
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
            String(item.explain ?? ""),
            String(item.studyInfo ?? item.study_info ?? "")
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
  const {
    category = null,
    source = null,
    search = "",
    topic = "",
    level = "",
    authorKey = "",
    sort = "no_asc",
  } = options;
  const [questions, aggregateRows] = await Promise.all([
    getQuestionsFromDb(db, { category, search, topic, level, authorKey, sort }),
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
  const model = String(row?.model || "gemini-2.5-flash").trim() || "gemini-2.5-flash";
  return {
    enabled: Boolean(row?.enabled),
    intervalMinutes,
    intervalHours: Math.max(1, Math.round(intervalMinutes / 60)),
    count: Number(row?.count ?? 5),
    category,
    categoryLabel: getCategoryLabel(category),
    topic: row?.topic || "",
    level: row?.level || "",
    model,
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
    if (!cols.has("model")) {
      await db.prepare("ALTER TABLE ai_auto_config ADD COLUMN model TEXT NOT NULL DEFAULT 'gemini-2.5-flash'").run();
    }
  } catch {
    // ignore
  }

  const row = await db
    .prepare(
      `SELECT id, enabled, interval_hours, interval_minutes, count, category, topic, level, model,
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

  let nextModel = current.model;
  if (patch.model !== undefined) {
    const rawModel = String(patch.model ?? "").trim();
    if (!rawModel) {
      const err = new Error("model(AI 모델) 값은 비어 있을 수 없습니다.");
      err.status = 400;
      throw err;
    }
    nextModel = rawModel;
  }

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
           model = ?8,
           next_run_at = ?9,
           updated_by = ?10,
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
      nextModel,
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

function formatStudyInfoAutoConfigRow(row) {
  const intervalMinutes = Number(row?.interval_minutes ?? (Number(row?.interval_hours ?? 6) * 60));
  const batchSize = Number(row?.batch_size ?? 5);
  const model = String(row?.model || "gemini-2.5-flash").trim() || "gemini-2.5-flash";
  return {
    enabled: Boolean(row?.enabled),
    intervalMinutes,
    intervalHours: Math.max(1, Math.round(intervalMinutes / 60)),
    batchSize,
    count: batchSize,
    model,
    lastRunAt: row?.last_run_at || null,
    nextRunAt: row?.next_run_at || null,
    lastStatus: row?.last_status || "idle",
    lastUpdatedCount: Number(row?.last_updated_count ?? 0),
    lastError: row?.last_error || null,
    updatedBy: row?.updated_by || null,
    updatedAt: row?.updated_at || null,
  };
}

export async function getStudyInfoStatsFromDb(db) {
  await ensureQuestionsSchema(db);
  const row = await db
    .prepare(
      `SELECT
         COUNT(*) AS total_questions,
         SUM(CASE WHEN TRIM(COALESCE(study_info, '')) = '' THEN 1 ELSE 0 END) AS missing_count,
         SUM(CASE WHEN TRIM(COALESCE(study_info, '')) != '' THEN 1 ELSE 0 END) AS filled_count
       FROM questions`
    )
    .first();
  return {
    totalQuestions: Number(row?.total_questions ?? 0),
    missingCount: Number(row?.missing_count ?? 0),
    filledCount: Number(row?.filled_count ?? 0),
  };
}

export async function getStudyInfoAutoConfigFromDb(db) {
  await ensureQuestionsSchema(db);
  await db.prepare("INSERT OR IGNORE INTO study_info_auto_config (id) VALUES (1)").run();

  const row = await db
    .prepare(
      `SELECT id, enabled, interval_hours, interval_minutes, batch_size, model,
              last_run_at, next_run_at, last_status, last_updated_count, last_error,
              updated_by, updated_at
       FROM study_info_auto_config WHERE id = 1`
    )
    .first();
  return formatStudyInfoAutoConfigRow(row);
}

export async function updateStudyInfoAutoConfigInDb(db, patch, updatedBy = "admin") {
  const current = await getStudyInfoAutoConfigFromDb(db);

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

  let nextBatchSize = current.batchSize;
  const rawBatch =
    patch.batchSize !== undefined
      ? patch.batchSize
      : patch.count !== undefined
        ? patch.count
        : undefined;
  if (rawBatch !== undefined) {
    const parsedBatch = Number(rawBatch);
    if (!Number.isInteger(parsedBatch) || parsedBatch < 1 || parsedBatch > 20) {
      const err = new Error("batchSize(또는 count)는 1 이상 20 이하의 정수여야 합니다.");
      err.status = 400;
      throw err;
    }
    nextBatchSize = parsedBatch;
  }

  let nextModel = current.model;
  if (patch.model !== undefined) {
    const rawModel = String(patch.model ?? "").trim();
    if (!rawModel) {
      const err = new Error("model(AI 모델) 값은 비어 있을 수 없습니다.");
      err.status = 400;
      throw err;
    }
    nextModel = rawModel;
  }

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
      `UPDATE study_info_auto_config
       SET enabled = ?1,
           interval_hours = ?2,
           interval_minutes = ?3,
           batch_size = ?4,
           model = ?5,
           next_run_at = ?6,
           updated_by = ?7,
           updated_at = datetime('now')
       WHERE id = 1`
    )
    .bind(
      nextEnabled ? 1 : 0,
      nextIntervalHours,
      nextIntervalMinutes,
      nextBatchSize,
      nextModel,
      nextRunAt,
      String(updatedBy || "admin")
    )
    .run();

  return getStudyInfoAutoConfigFromDb(db);
}

export async function tryAcquireStudyInfoAutoRunLock(db) {
  const current = await getStudyInfoAutoConfigFromDb(db);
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
      `UPDATE study_info_auto_config
       SET last_status = 'running', updated_at = datetime('now')
       WHERE id = 1`
    )
    .run();

  return { acquired: true, config: current };
}

export async function recordStudyInfoAutoRunResultInDb(db, result) {
  const {
    lastRunAt,
    nextRunAt,
    lastStatus,
    lastUpdatedCount = 0,
    lastError = null,
  } = result;

  await db
    .prepare(
      `UPDATE study_info_auto_config
       SET last_run_at = ?1,
           next_run_at = ?2,
           last_status = ?3,
           last_updated_count = ?4,
           last_error = ?5,
           updated_at = datetime('now')
       WHERE id = 1`
    )
    .bind(
      lastRunAt,
      nextRunAt,
      lastStatus,
      Number(lastUpdatedCount) || 0,
      lastError ? String(lastError) : null
    )
    .run();

  return getStudyInfoAutoConfigFromDb(db);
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
      `SELECT qc.id, qc.question_id, qc.user_key, qc.author_name, qc.content, qc.parent_id, qc.created_at,
              up.nickname AS profile_nickname
       FROM question_comments qc
       LEFT JOIN user_profiles up ON up.user_key = qc.user_key
       WHERE qc.question_id = ?1
       ORDER BY qc.created_at ASC, qc.id ASC`
    )
    .bind(trimmedQId)
    .all();

  const rawRows = res?.results || [];
  const map = new Map();
  const rootComments = [];

  for (const r of rawRows) {
    const profileNickname = r.profile_nickname ? String(r.profile_nickname).trim() : null;
    const rawAuthor = r.author_name ? String(r.author_name).trim() : null;
    const displayAuthor =
      profileNickname || (rawAuthor ? maskDisplayName(rawAuthor, r.user_key) : null);
    const item = {
      id: Number(r.id),
      questionId: String(r.question_id),
      userKey: String(r.user_key),
      nickname: profileNickname,
      authorName: displayAuthor,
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
  const fallbackAuthorName = options.authorName ? String(options.authorName).trim() : null;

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

  const profileRow = await db
    .prepare("SELECT nickname FROM user_profiles WHERE user_key = ?1 LIMIT 1")
    .bind(trimmedUser)
    .first();
  const profileNickname = profileRow?.nickname ? String(profileRow.nickname).trim() : null;
  const authorName = profileNickname || fallbackAuthorName;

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

  const rawCreatedAuthor = created.author_name ? String(created.author_name).trim() : null;
  return {
    id: Number(created.id),
    questionId: String(created.question_id),
    userKey: String(created.user_key),
    nickname: profileNickname,
    authorName:
      profileNickname || (rawCreatedAuthor ? maskDisplayName(rawCreatedAuthor, created.user_key) : null),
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

export async function gradeQuizSetInDb(db, { userKey, answers, source = "android", quizDay = null }) {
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

  const parsedQuizDay = Number(quizDay);
  const normalizedQuizDay =
    Number.isInteger(parsedQuizDay) && parsedQuizDay >= 1 && parsedQuizDay <= 365
      ? parsedQuizDay
      : null;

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
            `INSERT INTO submissions (user_key, question_id, selected_option, is_correct, source, quiz_day)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)`
          )
          .bind(
            trimmedUser,
            targetQuestion.id,
            optionValueForDb,
            isCorrect ? 1 : 0,
            source,
            normalizedQuizDay
          )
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

const REQUEST_TIER_DEFINITIONS = [
  ["임차인 (후순위)", "임차인"],
  ["임차인 (소액우선변제)", "임차인"],
  ["임차인 (대항력)", "임차인"],
  ["임차인 (우선변제)", "임차인"],
  ["임차인 (임차권 등기)", "임차인"],
  ["임차인 (전세권 포함)", "임차인"],
  ["전세권자 (배당요구 X)", "전세권자"],
  ["전세권자 (선순위)", "전세권자"],
  ["전세권자 (배당요구 O)", "전세권자"],
  ["전세권자 (경매신청)", "전세권자"],
  ["소유권자 (지분소유자)", "소유권자"],
  ["소유권자 (가등기권자)", "소유권자"],
  ["소유권자 (공유물분할청구권자)", "소유권자"],
  ["소유권자 (경매신청인)", "소유권자"],
  ["소유권자 (가처분권자)", "소유권자"],
  ["유치권자 (유치권신고자)", "유치권자"],
  ["유치권자 (가짜 유치권자)", "유치권자"],
  ["유치권자 (일반 유치권자)", "유치권자"],
  ["근저당권자 (후순위)", "근저당권자"],
  ["근저당권자 (선순위)", "근저당권자"],
  ["임대인", "최상위 권리 및 소유"],
  ["건물주", "최상위 권리 및 소유"],
  ["당해세채권자 (국가)", "최상위 권리 및 소유"],
];

function getRequestTierDifficultyProfile(index) {
  if (index < 6) {
    return { easy: 4, medium: 1, hard: 0, recommendedLevels: ["하", "중"], primaryOrder: ["easy", "medium", "hard"], description: "기초 권리분석 문제 위주로 출제됩니다." };
  }
  if (index < 11) {
    return { easy: 2, medium: 3, hard: 0, recommendedLevels: ["중", "하"], primaryOrder: ["medium", "easy", "hard"], description: "기본 권리분석과 응용 문제가 출제됩니다." };
  }
  if (index < 17) {
    return { easy: 0, medium: 3, hard: 2, recommendedLevels: ["중", "상"], primaryOrder: ["medium", "hard", "easy"], description: "중급과 심화 권리분석 문제가 출제됩니다." };
  }
  if (index < 22) {
    return { easy: 0, medium: 1, hard: 4, recommendedLevels: ["상", "중"], primaryOrder: ["hard", "medium", "easy"], description: "고난도 권리분석 문제 위주로 출제됩니다." };
  }
  return { easy: 0, medium: 0, hard: 5, recommendedLevels: ["상"], primaryOrder: ["hard", "medium", "easy"], description: "최고 난이도의 실전 권리분석 문제로 출제됩니다." };
}

export const RANK_TIERS = REQUEST_TIER_DEFINITIONS.map(([label, group], index) => ({
  key: `lv${index + 1}`,
  label: `Lv${index + 1} ${label}`,
  group,
  minPoints: index * 1000,
  maxPoints: index < REQUEST_TIER_DEFINITIONS.length - 1 ? (index + 1) * 1000 - 1 : null,
  difficultyProfile: getRequestTierDifficultyProfile(index),
}));

export function normalizeDifficultyLevel(rawLevel) {
  const norm = String(rawLevel ?? "").trim().toLowerCase();
  if (["하", "초", "초급", "입문", "쉬움", "easy", "low"].includes(norm)) {
    return "easy";
  }
  if (["상", "고", "고급", "심화", "어려움", "hard", "high"].includes(norm)) {
    return "hard";
  }
  return "medium";
}

export function getDifficultyProfileForTier(tierKey) {
  const tier = RANK_TIERS.find((t) => t.key === String(tierKey ?? "").trim().toLowerCase()) || RANK_TIERS[0];
  return {
    tier,
    profile: tier.difficultyProfile,
  };
}

function scaleMixToCount(profile, count) {
  const keys = ["easy", "medium", "hard"];
  const totalWeight = keys.reduce((sum, k) => sum + Number(profile[k] || 0), 0) || 5;
  if (count === totalWeight) {
    return { easy: profile.easy, medium: profile.medium, hard: profile.hard };
  }

  const raw = keys.map((key) => {
    const exact = (Number(profile[key] || 0) / totalWeight) * count;
    return { key, floor: Math.floor(exact), frac: exact - Math.floor(exact) };
  });
  let remaining = count - raw.reduce((sum, r) => sum + r.floor, 0);
  raw.sort((a, b) => b.frac - a.frac || profile.primaryOrder.indexOf(a.key) - profile.primaryOrder.indexOf(b.key));
  for (let i = 0; i < raw.length && remaining > 0; i += 1) {
    raw[i].floor += 1;
    remaining -= 1;
  }

  const result = { easy: 0, medium: 0, hard: 0 };
  for (const r of raw) result[r.key] = r.floor;
  return result;
}

export async function getUserSolvedMapFromDb(db, userKey) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) return new Map();
  const res = await db
    .prepare(
      `SELECT question_id, MAX(id) AS last_submission_id, COUNT(*) AS attempts
       FROM submissions
       WHERE user_key = ?1
       GROUP BY question_id`
    )
    .bind(trimmedUser)
    .all();

  const map = new Map();
  for (const row of res?.results || []) {
    map.set(String(row.question_id), {
      lastSubmissionId: Number(row.last_submission_id ?? 0),
      attempts: Number(row.attempts ?? 0),
    });
  }
  return map;
}

export async function getUserLatestSelectionsFromDb(db, userKey) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) return new Map();

  const res = await db
    .prepare(
      `SELECT question_id, selected_option, is_correct, source, created_at
       FROM submissions
       WHERE user_key = ?1
       ORDER BY id DESC`
    )
    .bind(trimmedUser)
    .all();

  const map = new Map();
  for (const row of res?.results || []) {
    const questionId = String(row.question_id ?? "");
    if (questionId && !map.has(questionId)) {
      map.set(questionId, {
        selectedOption: String(row.selected_option ?? ""),
        isCorrect: Number(row.is_correct ?? 0) === 1,
        source: String(row.source ?? ""),
        submittedAt: String(row.created_at ?? ""),
      });
    }
  }
  return map;
}

export async function getUserSelectionsForDayFromDb(db, userKey, quizDay) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  const parsedDay = Number(quizDay);
  if (!trimmedUser || !Number.isInteger(parsedDay) || parsedDay < 1 || parsedDay > 365) {
    return new Map();
  }

  const res = await db
    .prepare(
      `SELECT question_id, selected_option, is_correct, source, created_at
       FROM submissions
       WHERE user_key = ?1 AND quiz_day = ?2
       ORDER BY id DESC`
    )
    .bind(trimmedUser, parsedDay)
    .all();

  const map = new Map();
  for (const row of res?.results || []) {
    const questionId = String(row.question_id ?? "");
    if (questionId && !map.has(questionId)) {
      map.set(questionId, {
        selectedOption: String(row.selected_option ?? ""),
        isCorrect: Number(row.is_correct ?? 0) === 1,
        source: String(row.source ?? ""),
        submittedAt: String(row.created_at ?? ""),
      });
    }
  }
  return map;
}

export async function deleteWrongSubmissionsForQuestionsFromDb(db, userKey, questionIds) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  const normalizedIds = [
    ...new Set(
      (Array.isArray(questionIds) ? questionIds : [questionIds])
        .map((id) => String(id ?? "").trim())
        .filter(Boolean)
    ),
  ];

  if (!trimmedUser) {
    return { deletedCount: 0, questionIds: [] };
  }
  if (normalizedIds.length === 0) {
    return { deletedCount: 0, questionIds: [] };
  }

  let deletedCount = 0;
  for (const questionId of normalizedIds) {
    const result = await db
      .prepare(
        "DELETE FROM submissions WHERE user_key = ?1 AND question_id = ?2 AND is_correct = 0"
      )
      .bind(trimmedUser, questionId)
      .run();
    deletedCount += Number(result?.meta?.changes ?? 0);
  }

  return { deletedCount, questionIds: normalizedIds };
}

export async function resetUserSubmissionsInDb(
  db,
  userKey,
  { questionIds = [], quizDay = null } = {}
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    const err = new Error("userKey(또는 로그인 토큰) 값이 필요합니다.");
    err.status = 400;
    throw err;
  }

  const normalizedIds = [
    ...new Set(
      (Array.isArray(questionIds) ? questionIds : questionIds ? [questionIds] : [])
        .map((id) => String(id ?? "").trim())
        .filter(Boolean)
    ),
  ];

  if (normalizedIds.length > 200) {
    const err = new Error("한 번에 초기화할 수 있는 문항은 최대 200개입니다.");
    err.status = 400;
    throw err;
  }

  let parsedDay = null;
  if (quizDay !== null && quizDay !== undefined && String(quizDay).trim() !== "") {
    const num = Number(quizDay);
    if (!Number.isInteger(num) || num < 1 || num > 365) {
      const err = new Error("day는 1 이상 365 이하의 정수여야 합니다.");
      err.status = 400;
      throw err;
    }
    parsedDay = num;
  }

  if (parsedDay === null && normalizedIds.length === 0) {
    const err = new Error("초기화할 day(1~365) 또는 questionIds 목록이 필요합니다.");
    err.status = 400;
    throw err;
  }

  let deletedCount = 0;
  let resetQuestionIds = [];

  if (parsedDay !== null && normalizedIds.length === 0) {
    const rowsRes = await db
      .prepare(
        "SELECT DISTINCT question_id FROM submissions WHERE user_key = ?1 AND quiz_day = ?2"
      )
      .bind(trimmedUser, parsedDay)
      .all();
    resetQuestionIds = (rowsRes?.results || [])
      .map((r) => String(r.question_id ?? "").trim())
      .filter(Boolean);

    const delRes = await db
      .prepare("DELETE FROM submissions WHERE user_key = ?1 AND quiz_day = ?2")
      .bind(trimmedUser, parsedDay)
      .run();
    deletedCount = Number(delRes?.meta?.changes ?? 0);
  } else if (parsedDay !== null && normalizedIds.length > 0) {
    for (const questionId of normalizedIds) {
      const delRes = await db
        .prepare(
          "DELETE FROM submissions WHERE user_key = ?1 AND quiz_day = ?2 AND question_id = ?3"
        )
        .bind(trimmedUser, parsedDay, questionId)
        .run();
      deletedCount += Number(delRes?.meta?.changes ?? 0);
    }
    resetQuestionIds = normalizedIds;
  } else {
    for (const questionId of normalizedIds) {
      const delRes = await db
        .prepare("DELETE FROM submissions WHERE user_key = ?1 AND question_id = ?2")
        .bind(trimmedUser, questionId)
        .run();
      deletedCount += Number(delRes?.meta?.changes ?? 0);
    }
    resetQuestionIds = normalizedIds;
  }

  return {
    userKey: trimmedUser,
    day: parsedDay,
    deletedCount,
    questionIds: resetQuestionIds,
  };
}

export async function resetUserActivityInDb(db, userKey) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    throw new Error("userKey가 필요합니다.");
  }

  const results = await db.batch([
    db.prepare("DELETE FROM submissions WHERE user_key = ?1").bind(trimmedUser),
    db.prepare("DELETE FROM user_ranks WHERE user_key = ?1").bind(trimmedUser),
    db.prepare("DELETE FROM user_daily_progress WHERE user_key = ?1").bind(trimmedUser),
    db.prepare("DELETE FROM favorites WHERE user_key = ?1").bind(trimmedUser),
    db.prepare("DELETE FROM question_reactions WHERE user_key = ?1").bind(trimmedUser),
    db.prepare("DELETE FROM question_comments WHERE user_key = ?1").bind(trimmedUser),
  ]);

  return {
    userKey: trimmedUser,
    deletedCount: results.reduce(
      (sum, result) => sum + Number(result?.meta?.changes ?? 0),
      0
    ),
  };
}

export function selectQuestionsForRankTier(
  allItems,
  {
    tierKey = "lv1",
    totalPoints = 0,
    dayNum = null,
    limitNum = null,
    solvedMap = null,
    startDay = null,
    useCycleProgression = true,
  } = {}
) {
  const userTierIndex = Math.max(
    0,
    RANK_TIERS.findIndex((t) => t.key === String(tierKey ?? "").trim().toLowerCase())
  );
  const userTier = RANK_TIERS[userTierIndex];
  const effectiveStartDay =
    Number.isInteger(startDay) && startDay >= 1 && startDay <= 365
      ? startDay
      : getKstDayOfYear();
  const dayOffset =
    dayNum !== null ? ((dayNum - effectiveStartDay) % 365 + 365) % 365 : 0;
  const cycleDay = dayNum !== null ? dayOffset + 1 : null;
  const cycleTier = dayNum !== null ? getCycleTierForOffset(dayOffset) : userTier;
  const cycleTierIndex = Math.max(
    0,
    RANK_TIERS.findIndex((t) => t.key === cycleTier.key)
  );
  const effectiveTierIndex =
    useCycleProgression && dayNum !== null
      ? Math.max(userTierIndex, cycleTierIndex)
      : userTierIndex;
  const tier = RANK_TIERS[effectiveTierIndex];
  const profile = tier.difficultyProfile;

  const total = allItems.length;
  const hasSolvedMap = solvedMap instanceof Map;
  const buckets = { easy: [], medium: [], hard: [] };
  const unsolvedBuckets = { easy: [], medium: [], hard: [] };
  let totalUnsolvedCount = 0;

  for (const item of allItems) {
    const levelKey = normalizeDifficultyLevel(item.level);
    buckets[levelKey].push(item);
    if (hasSolvedMap && !solvedMap.has(item.id)) {
      unsolvedBuckets[levelKey].push(item);
      totalUnsolvedCount += 1;
    }
  }

  const allSolved = hasSolvedMap && total > 0 && totalUnsolvedCount === 0;
  const hasNewQuestions = hasSolvedMap ? totalUnsolvedCount > 0 : total > 0;
  const emptyMessage =
    total === 0
      ? "등록된 문제가 없습니다."
      : allSolved
        ? "신규 문제가 없습니다. 현재 등록된 모든 문제를 이미 풀었습니다."
        : null;

  if (dayNum === null) {
    const ordered = [];
    if (hasSolvedMap) {
      for (const key of profile.primaryOrder) ordered.push(...unsolvedBuckets[key]);
    } else {
      for (const key of profile.primaryOrder) ordered.push(...buckets[key]);
    }
    const questions = limitNum !== null ? ordered.slice(0, Math.min(limitNum, ordered.length)) : ordered;
    const actualMix = { easy: 0, medium: 0, hard: 0 };
    for (const q of questions) {
      actualMix[normalizeDifficultyLevel(q.level)] += 1;
    }
    return {
      questions,
      hasNewQuestions,
      allSolved,
      unsolvedCount: hasSolvedMap ? totalUnsolvedCount : total,
      ...(emptyMessage ? { message: emptyMessage } : {}),
      rankDifficulty: {
        applied: true,
        tier: tier.key,
        tierLabel: tier.label,
        userTier: userTier.key,
        cycleTier: cycleTier.key,
        startDay: effectiveStartDay,
        dayOffset,
        cycleDay,
        totalPoints,
        targetMix: { easy: profile.easy, medium: profile.medium, hard: profile.hard },
        actualMix,
        ...(hasSolvedMap
          ? {
              unsolvedCount: totalUnsolvedCount,
              reusedCount: 0,
              allSolved,
              hasNewQuestions,
            }
          : {}),
        recommendedLevels: profile.recommendedLevels,
        description: profile.description,
      },
    };
  }

  const count = Math.min(limitNum !== null ? limitNum : 5, total);
  const targetMix = scaleMixToCount(profile, count);
  const picked = [];
  const pickedIds = new Set();

  // Always advance by dayOffset across each FULL difficulty bucket (수건 돌리기),
  // strictly skipping already-solved questions so solved questions never masquerade as new ones.
  for (const key of profile.primaryOrder) {
    const quota = targetMix[key];
    const bucket = buckets[key];
    if (quota <= 0 || bucket.length === 0) continue;
    const startIdx = (dayOffset * quota) % bucket.length;
    let added = 0;
    for (let step = 0; step < bucket.length && added < quota; step += 1) {
      const candidate = bucket[(startIdx + step) % bucket.length];
      if (pickedIds.has(candidate.id)) continue;
      if (hasSolvedMap && solvedMap.has(candidate.id)) continue;
      picked.push(candidate);
      pickedIds.add(candidate.id);
      added += 1;
    }
  }

  // Fallback: fill remaining slots with closest difficulty unsolved questions (still advancing by dayOffset)
  if (picked.length < count) {
    for (const key of profile.primaryOrder) {
      const bucket = buckets[key];
      if (bucket.length === 0) continue;
      const startIdx = (dayOffset * count) % bucket.length;
      for (let step = 0; step < bucket.length && picked.length < count; step += 1) {
        const candidate = bucket[(startIdx + step) % bucket.length];
        if (pickedIds.has(candidate.id)) continue;
        if (hasSolvedMap && solvedMap.has(candidate.id)) continue;
        picked.push(candidate);
        pickedIds.add(candidate.id);
      }
      if (picked.length >= count) break;
    }
  }

  const actualMix = { easy: 0, medium: 0, hard: 0 };
  for (const q of picked) {
    actualMix[normalizeDifficultyLevel(q.level)] += 1;
  }

  const dayMessage =
    picked.length === 0
      ? emptyMessage || "신규 문제가 없습니다. 현재 등록된 모든 문제를 이미 풀었습니다."
      : null;

  return {
    questions: picked,
    hasNewQuestions,
    allSolved,
    unsolvedCount: hasSolvedMap ? totalUnsolvedCount : total,
    ...(dayMessage ? { message: dayMessage } : {}),
    rankDifficulty: {
      applied: true,
      tier: tier.key,
      tierLabel: tier.label,
      userTier: userTier.key,
      cycleTier: cycleTier.key,
      startDay: effectiveStartDay,
      dayOffset,
      cycleDay,
      totalPoints,
      targetMix,
      actualMix,
      ...(hasSolvedMap
        ? {
            unsolvedCount: totalUnsolvedCount,
            reusedCount: 0,
            allSolved,
            hasNewQuestions,
          }
        : {}),
      recommendedLevels: profile.recommendedLevels,
      description: profile.description,
    },
  };
}

export const RANK_RULES = {
  dailyGoalCount: 5,
  correctPoints: 20,
  wrongPoints: 5,
  dailyGoalBonus: 30,
  streakBonusPerDay: 10,
  maxStreakBonus: 100,
  commentPoints: 10,
  maxDailyCommentRewardCount: 5,
  timezone: "Asia/Seoul",
};

function getKstDateString(nowMs = Date.now()) {
  const kstMs = nowMs + 9 * 60 * 60 * 1000;
  return new Date(kstMs).toISOString().slice(0, 10);
}

export function getKstDayOfYear(nowMs = Date.now()) {
  const dateStr = getKstDateString(nowMs);
  const [y, m, d] = dateStr.split("-").map(Number);
  const startOfYearUtc = Date.UTC(y, 0, 1);
  const currentUtc = Date.UTC(y, m - 1, d);
  const day = Math.floor((currentUtc - startOfYearUtc) / (24 * 60 * 60 * 1000)) + 1;
  return Math.min(365, Math.max(1, day));
}

export function getCycleTierForOffset(dayOffset) {
  const safeOffset = ((Math.trunc(Number(dayOffset) || 0)) % 365 + 365) % 365;
  const tierIndex = Math.min(RANK_TIERS.length - 1, Math.floor((safeOffset * RANK_TIERS.length) / 365));
  return RANK_TIERS[tierIndex];
}

export async function ensureUserStartDayInDb(db, userKey, nowMs = Date.now()) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  const fallbackDay = getKstDayOfYear(nowMs);
  if (!trimmedUser) return fallbackDay;

  const existing = await db
    .prepare("SELECT start_day FROM user_ranks WHERE user_key = ?1")
    .bind(trimmedUser)
    .first();

  const existingStartDay = Number(existing?.start_day);
  if (Number.isInteger(existingStartDay) && existingStartDay >= 1 && existingStartDay <= 365) {
    return existingStartDay;
  }

  await db
    .prepare(
      `INSERT INTO user_ranks (user_key, start_day, updated_at)
       VALUES (?1, ?2, datetime('now'))
       ON CONFLICT(user_key) DO UPDATE SET
         start_day = COALESCE(user_ranks.start_day, excluded.start_day)`
    )
    .bind(trimmedUser, fallbackDay)
    .run();

  return fallbackDay;
}

function getPreviousDateString(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const utcMs = Date.UTC(y, m - 1, d) - 24 * 60 * 60 * 1000;
  return new Date(utcMs).toISOString().slice(0, 10);
}

function maskDisplayName(displayName, userKey) {
  const raw = String(displayName ?? "").trim();
  if (raw) {
    if (raw.includes("@")) {
      const [local, domain] = raw.split("@");
      const visible = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
      return `${visible}***@${domain || ""}`;
    }
    return raw.slice(0, 40);
  }
  const suffix = String(userKey ?? "").replace(/[^a-zA-Z0-9]/g, "").slice(-4) || "0000";
  return `학습자 #${suffix}`;
}

const RESERVED_NICKNAMES = new Set([
  "admin",
  "administrator",
  "system",
  "root",
  "관리자",
  "운영자",
  "시스템",
]);

export function validateNicknameValue(rawNickname, { isAdmin = false } = {}) {
  const cleaned = String(rawNickname ?? "").trim().replace(/\s+/g, " ");
  if (!cleaned) {
    return {
      valid: false,
      nickname: "",
      normalized: null,
      reason: "EMPTY",
      message: "닉네임을 입력해 주세요.",
    };
  }
  if (cleaned.includes("@")) {
    return {
      valid: false,
      nickname: cleaned,
      normalized: null,
      reason: "EMAIL_NOT_ALLOWED",
      message: "이메일 형식(@)은 닉네임으로 사용할 수 없습니다.",
    };
  }
  if (cleaned.length < 2 || cleaned.length > 20) {
    return {
      valid: false,
      nickname: cleaned,
      normalized: null,
      reason: "LENGTH",
      message: "닉네임은 2자 이상 20자 이하로 입력해 주세요.",
    };
  }
  if (!/^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9._\-\s]+$/.test(cleaned)) {
    return {
      valid: false,
      nickname: cleaned,
      normalized: null,
      reason: "INVALID_CHARS",
      message: "닉네임은 한글, 영문, 숫자, 공백, '.', '_', '-'만 사용할 수 있습니다.",
    };
  }
  const normalized = cleaned.toLowerCase();
  if (!isAdmin && RESERVED_NICKNAMES.has(normalized)) {
    return {
      valid: false,
      nickname: cleaned,
      normalized,
      reason: "RESERVED",
      message: "사용할 수 없는 예약된 닉네임입니다.",
    };
  }
  return {
    valid: true,
    nickname: cleaned,
    normalized,
    reason: null,
    message: null,
  };
}

export async function checkNicknameAvailabilityInDb(
  db,
  rawNickname,
  { excludeUserKey = "", isAdmin = false } = {}
) {
  await ensureQuestionsSchema(db);
  const validation = validateNicknameValue(rawNickname, { isAdmin });
  if (!validation.valid) {
    return {
      nickname: validation.nickname,
      normalized: null,
      valid: false,
      available: false,
      isMine: false,
      reason: validation.reason,
      message: validation.message,
    };
  }

  const existing = await db
    .prepare("SELECT user_key, nickname FROM user_profiles WHERE nickname_normalized = ?1 LIMIT 1")
    .bind(validation.normalized)
    .first();

  const trimmedExclude = String(excludeUserKey ?? "").trim();
  if (existing) {
    const isMine = Boolean(trimmedExclude && String(existing.user_key) === trimmedExclude);
    if (isMine) {
      return {
        nickname: validation.nickname,
        normalized: validation.normalized,
        valid: true,
        available: true,
        isMine: true,
        reason: null,
        message: "현재 사용 중인 본인의 닉네임입니다.",
      };
    }
    return {
      nickname: validation.nickname,
      normalized: validation.normalized,
      valid: true,
      available: false,
      isMine: false,
      reason: "DUPLICATE",
      message: "이미 사용 중인 닉네임입니다. 다른 닉네임을 입력해 주세요.",
    };
  }

  return {
    nickname: validation.nickname,
    normalized: validation.normalized,
    valid: true,
    available: true,
    isMine: false,
    reason: null,
    message: "사용 가능한 닉네임입니다.",
  };
}

export async function getUserProfileFromDb(db, userKey) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) return null;

  const row = await db
    .prepare(
      `SELECT user_key, nickname, nickname_normalized, email, provider, needs_nickname_setup, created_at, updated_at
       FROM user_profiles
       WHERE user_key = ?1
       LIMIT 1`
    )
    .bind(trimmedUser)
    .first();

  if (!row) return null;
  return {
    userKey: String(row.user_key),
    nickname: row.nickname ? String(row.nickname).trim() : null,
    email: row.email ? String(row.email) : null,
    provider: row.provider ? String(row.provider) : null,
    needsNickname: !row.nickname || !String(row.nickname).trim() || Boolean(row.needs_nickname_setup),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

export async function syncUserProfileAndResolveNicknameInDb(
  db,
  {
    userKey,
    email = null,
    provider = null,
    socialNicknameCandidate = null,
    isAdmin = false,
  }
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    return null;
  }

  const cleanEmail = email ? String(email).trim() : null;
  const cleanProvider = provider ? String(provider).trim() : null;
  const existing = await getUserProfileFromDb(db, trimmedUser);

  if (existing && existing.nickname) {
    if ((cleanEmail && cleanEmail !== existing.email) || (cleanProvider && cleanProvider !== existing.provider)) {
      try {
        await db
          .prepare(
            `UPDATE user_profiles
             SET email = COALESCE(?1, email),
                 provider = COALESCE(?2, provider),
                 needs_nickname_setup = 0,
                 updated_at = datetime('now')
             WHERE user_key = ?3`
          )
          .bind(cleanEmail, cleanProvider, trimmedUser)
          .run();
      } catch {
        // ignore optional metadata refresh errors
      }
    }
    return {
      userKey: trimmedUser,
      nickname: existing.nickname,
      needsNickname: false,
      nicknameStatus: "SET",
      autoAssignedNickname: false,
      suggestedNickname: null,
      nicknameMessage: null,
      email: cleanEmail || existing.email || null,
      provider: cleanProvider || existing.provider || null,
      createdAt: existing.createdAt,
      updatedAt: existing.updatedAt,
    };
  }

  await db
    .prepare(
      `INSERT INTO user_profiles (user_key, email, provider, needs_nickname_setup, created_at, updated_at)
       VALUES (?1, ?2, ?3, 1, datetime('now'), datetime('now'))
       ON CONFLICT(user_key) DO UPDATE SET
         email = COALESCE(excluded.email, user_profiles.email),
         provider = COALESCE(excluded.provider, user_profiles.provider),
         updated_at = datetime('now')`
    )
    .bind(trimmedUser, cleanEmail, cleanProvider)
    .run();

  const candidate = socialNicknameCandidate ? String(socialNicknameCandidate).trim() : "";
  if (candidate) {
    const check = await checkNicknameAvailabilityInDb(db, candidate, {
      excludeUserKey: trimmedUser,
      isAdmin,
    });
    if (check.valid && check.available) {
      try {
        await db
          .prepare(
            `UPDATE user_profiles
             SET nickname = ?1,
                 nickname_normalized = ?2,
                 needs_nickname_setup = 0,
                 updated_at = datetime('now')
             WHERE user_key = ?3 AND (nickname IS NULL OR TRIM(nickname) = '')`
          )
          .bind(check.nickname, check.normalized, trimmedUser)
          .run();

        try {
          await db
            .prepare(
              `UPDATE user_ranks SET display_name = ?1, updated_at = datetime('now') WHERE user_key = ?2`
            )
            .bind(check.nickname, trimmedUser)
            .run();
        } catch {
          // ignore if user_ranks row does not exist
        }

        try {
          await db
            .prepare(`UPDATE question_comments SET author_name = ?1 WHERE user_key = ?2`)
            .bind(check.nickname, trimmedUser)
            .run();
        } catch {
          // ignore comment propagation failure
        }

        const saved = await getUserProfileFromDb(db, trimmedUser);
        return {
          userKey: trimmedUser,
          nickname: saved?.nickname || check.nickname,
          needsNickname: false,
          nicknameStatus: "AUTO_ASSIGNED",
          autoAssignedNickname: true,
          suggestedNickname: check.nickname,
          nicknameMessage: "소셜 계정의 기본 닉네임이 중복되지 않아 자동으로 설정되었습니다.",
          email: cleanEmail || saved?.email || null,
          provider: cleanProvider || saved?.provider || null,
          createdAt: saved?.createdAt || null,
          updatedAt: saved?.updatedAt || null,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (!/UNIQUE/i.test(msg)) {
          throw err;
        }
        // Race condition fallback -> CONFLICT below
      }
    }

    const latest = await getUserProfileFromDb(db, trimmedUser);
    return {
      userKey: trimmedUser,
      nickname: null,
      needsNickname: true,
      nicknameStatus: check.valid ? "CONFLICT" : "INVALID_SUGGESTION",
      autoAssignedNickname: false,
      suggestedNickname: candidate,
      nicknameMessage: check.valid
        ? `소셜 계정의 기본 닉네임('${check.nickname}')이 이미 사용 중입니다. 새 닉네임을 입력해 주세요.`
        : `소셜 계정의 기본 닉네임('${candidate}')을 사용할 수 없습니다(${check.message}). 새 닉네임을 입력해 주세요.`,
      email: cleanEmail || latest?.email || null,
      provider: cleanProvider || latest?.provider || null,
      createdAt: latest?.createdAt || null,
      updatedAt: latest?.updatedAt || null,
    };
  }

  const latest = await getUserProfileFromDb(db, trimmedUser);
  return {
    userKey: trimmedUser,
    nickname: null,
    needsNickname: true,
    nicknameStatus: "REQUIRED",
    autoAssignedNickname: false,
    suggestedNickname: null,
    nicknameMessage: "서비스에서 사용할 닉네임을 중복 검사 후 입력해 주세요.",
    email: cleanEmail || latest?.email || null,
    provider: cleanProvider || latest?.provider || null,
    createdAt: latest?.createdAt || null,
    updatedAt: latest?.updatedAt || null,
  };
}

export async function updateUserNicknameInDb(
  db,
  { userKey, nickname, email = null, provider = null, isAdmin = false }
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    const err = new Error("사용자 인증 정보(userKey)가 필요합니다.");
    err.status = 401;
    throw err;
  }

  const check = await checkNicknameAvailabilityInDb(db, nickname, {
    excludeUserKey: trimmedUser,
    isAdmin,
  });
  if (!check.valid) {
    const err = new Error(check.message);
    err.status = 400;
    err.code = check.reason;
    throw err;
  }
  if (!check.available) {
    const err = new Error(check.message);
    err.status = 409;
    err.code = check.reason || "DUPLICATE";
    throw err;
  }

  const cleanEmail = email ? String(email).trim() : null;
  const cleanProvider = provider ? String(provider).trim() : null;

  try {
    await db
      .prepare(
        `INSERT INTO user_profiles (
           user_key, nickname, nickname_normalized, email, provider, needs_nickname_setup, created_at, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, 0, datetime('now'), datetime('now'))
         ON CONFLICT(user_key) DO UPDATE SET
           nickname = excluded.nickname,
           nickname_normalized = excluded.nickname_normalized,
           email = COALESCE(excluded.email, user_profiles.email),
           provider = COALESCE(excluded.provider, user_profiles.provider),
           needs_nickname_setup = 0,
           updated_at = datetime('now')`
      )
      .bind(trimmedUser, check.nickname, check.normalized, cleanEmail, cleanProvider)
      .run();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/UNIQUE/i.test(msg)) {
      const conflictErr = new Error("이미 사용 중인 닉네임입니다. 다른 닉네임을 입력해 주세요.");
      conflictErr.status = 409;
      conflictErr.code = "DUPLICATE";
      throw conflictErr;
    }
    throw err;
  }

  try {
    await db
      .prepare(
        `UPDATE user_ranks SET display_name = ?1, updated_at = datetime('now') WHERE user_key = ?2`
      )
      .bind(check.nickname, trimmedUser)
      .run();
  } catch {
    // ignore rank display_name sync failure
  }
  try {
    await db
      .prepare(`UPDATE question_comments SET author_name = ?1 WHERE user_key = ?2`)
      .bind(check.nickname, trimmedUser)
      .run();
  } catch {
    // ignore comment author_name sync failure
  }

  const saved = await getUserProfileFromDb(db, trimmedUser);
  return {
    userKey: trimmedUser,
    nickname: saved?.nickname || check.nickname,
    needsNickname: false,
    nicknameStatus: "SET",
    email: saved?.email || cleanEmail || null,
    provider: saved?.provider || cleanProvider || null,
    updatedAt: saved?.updatedAt || null,
  };
}

export function resolveRankTier(points) {
  const safePoints = Math.max(0, Number(points) || 0);
  let tierIndex = 0;
  for (let i = 0; i < RANK_TIERS.length; i += 1) {
    if (safePoints >= RANK_TIERS[i].minPoints) {
      tierIndex = i;
    }
  }
  const current = RANK_TIERS[tierIndex];
  const next = tierIndex < RANK_TIERS.length - 1 ? RANK_TIERS[tierIndex + 1] : null;
  let progressPercent = 100;
  if (next) {
    const span = Math.max(1, next.minPoints - current.minPoints);
    progressPercent = Math.min(100, Math.max(0, Math.round(((safePoints - current.minPoints) / span) * 100)));
  }
  return {
    key: current.key,
    label: current.label,
    minPoints: current.minPoints,
    maxPoints: current.maxPoints,
    progressPercent,
    nextTier: next
      ? {
          key: next.key,
          label: next.label,
          minPoints: next.minPoints,
          pointsNeeded: Math.max(0, next.minPoints - safePoints),
        }
      : null,
  };
}

function computeEffectiveStreak(storedStreak, lastGoalDate, todayStr) {
  const safeStreak = Math.max(0, Number(storedStreak) || 0);
  if (!lastGoalDate || safeStreak === 0) return 0;
  const yesterdayStr = getPreviousDateString(todayStr);
  if (lastGoalDate === todayStr || lastGoalDate === yesterdayStr) {
    return safeStreak;
  }
  return 0;
}

async function computeRankPosition(db, totalPoints, updatedAt) {
  const totalRow = await db.prepare("SELECT COUNT(*) AS cnt FROM user_ranks").first();
  const totalUsers = Number(totalRow?.cnt ?? 0);
  if (totalUsers === 0) {
    return { position: null, totalUsers: 0 };
  }
  const aheadRow = await db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM user_ranks
       WHERE total_points > ?1 OR (total_points = ?1 AND updated_at < ?2)`
    )
    .bind(totalPoints, updatedAt || "")
    .first();
  return {
    position: Number(aheadRow?.cnt ?? 0) + 1,
    totalUsers,
  };
}

export async function recordRankActivityInDb(
  db,
  { userKey, answeredCount = 0, correctCount = 0, displayName = null, nowMs = Date.now() }
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  const safeAnswered = Math.max(0, Math.trunc(Number(answeredCount) || 0));
  const safeCorrect = Math.min(safeAnswered, Math.max(0, Math.trunc(Number(correctCount) || 0)));
  if (!trimmedUser || safeAnswered === 0) {
    return null;
  }

  const todayStr = getKstDateString(nowMs);
  const yesterdayStr = getPreviousDateString(todayStr);
  const cleanDisplayName = displayName ? String(displayName).trim().slice(0, 80) : null;

  const [existingRank, existingDaily, existingProfile] = await Promise.all([
    db
      .prepare(
        `SELECT user_key, display_name, total_points, current_streak, longest_streak,
                total_answered, total_correct, last_goal_date, last_active_date, updated_at
         FROM user_ranks WHERE user_key = ?1`
      )
      .bind(trimmedUser)
      .first(),
    db
      .prepare(
        `SELECT answered_count, correct_count, base_points, bonus_points, daily_goal_completed
         FROM user_daily_progress WHERE user_key = ?1 AND activity_date = ?2`
      )
      .bind(trimmedUser, todayStr)
      .first(),
    db
      .prepare("SELECT nickname FROM user_profiles WHERE user_key = ?1 LIMIT 1")
      .bind(trimmedUser)
      .first(),
  ]);
  const profileNickname = existingProfile?.nickname ? String(existingProfile.nickname).trim() : null;

  const prevPoints = Number(existingRank?.total_points ?? 0);
  const previousTier = resolveRankTier(prevPoints);
  const prevLongestStreak = Number(existingRank?.longest_streak ?? 0);
  const prevStoredStreak = Number(existingRank?.current_streak ?? 0);
  const prevLastGoalDate = existingRank?.last_goal_date || null;
  const prevTotalAnswered = Number(existingRank?.total_answered ?? 0);
  const prevTotalCorrect = Number(existingRank?.total_correct ?? 0);

  const prevDailyAnswered = Number(existingDaily?.answered_count ?? 0);
  const prevDailyCorrect = Number(existingDaily?.correct_count ?? 0);
  const prevDailyBase = Number(existingDaily?.base_points ?? 0);
  const prevDailyBonus = Number(existingDaily?.bonus_points ?? 0);
  const wasGoalCompleted = Boolean(existingDaily?.daily_goal_completed);

  const wrongCount = safeAnswered - safeCorrect;
  const basePoints =
    safeCorrect * RANK_RULES.correctPoints + wrongCount * RANK_RULES.wrongPoints;

  const nextDailyAnswered = prevDailyAnswered + safeAnswered;
  const nextDailyCorrect = prevDailyCorrect + safeCorrect;
  const nextDailyBase = prevDailyBase + basePoints;

  let dailyGoalBonus = 0;
  let streakBonus = 0;
  let dailyGoalJustCompleted = false;
  let nextGoalCompleted = wasGoalCompleted;
  let nextCurrentStreak = computeEffectiveStreak(prevStoredStreak, prevLastGoalDate, todayStr);
  let nextLastGoalDate = prevLastGoalDate;

  if (!wasGoalCompleted && nextDailyAnswered >= RANK_RULES.dailyGoalCount) {
    dailyGoalJustCompleted = true;
    nextGoalCompleted = true;
    if (prevLastGoalDate === yesterdayStr) {
      nextCurrentStreak = prevStoredStreak + 1;
    } else if (prevLastGoalDate === todayStr) {
      nextCurrentStreak = Math.max(1, prevStoredStreak);
    } else {
      nextCurrentStreak = 1;
    }
    nextLastGoalDate = todayStr;
    dailyGoalBonus = RANK_RULES.dailyGoalBonus;
    streakBonus = Math.min(
      RANK_RULES.maxStreakBonus,
      nextCurrentStreak * RANK_RULES.streakBonusPerDay
    );
  }

  const bonusPoints = dailyGoalBonus + streakBonus;
  const totalAwarded = basePoints + bonusPoints;
  const nextTotalPoints = prevPoints + totalAwarded;
  const nextLongestStreak = Math.max(prevLongestStreak, nextCurrentStreak);
  const nextDailyBonus = prevDailyBonus + bonusPoints;
  const nextTotalAnswered = prevTotalAnswered + safeAnswered;
  const nextTotalCorrect = prevTotalCorrect + safeCorrect;
  const nextDisplayName = profileNickname || cleanDisplayName || existingRank?.display_name || null;
  const currentTier = resolveRankTier(nextTotalPoints);
  const promoted = currentTier.minPoints > previousTier.minPoints;

  await db.batch([
    db
      .prepare(
        `INSERT INTO user_ranks (
           user_key, display_name, total_points, current_streak, longest_streak,
           total_answered, total_correct, last_goal_date, last_active_date, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, datetime('now'))
         ON CONFLICT(user_key) DO UPDATE SET
           display_name = COALESCE(excluded.display_name, user_ranks.display_name),
           total_points = excluded.total_points,
           current_streak = excluded.current_streak,
           longest_streak = excluded.longest_streak,
           total_answered = excluded.total_answered,
           total_correct = excluded.total_correct,
           last_goal_date = excluded.last_goal_date,
           last_active_date = excluded.last_active_date,
           updated_at = datetime('now')`
      )
      .bind(
        trimmedUser,
        nextDisplayName,
        nextTotalPoints,
        nextCurrentStreak,
        nextLongestStreak,
        nextTotalAnswered,
        nextTotalCorrect,
        nextLastGoalDate,
        todayStr
      ),
    db
      .prepare(
        `INSERT INTO user_daily_progress (
           user_key, activity_date, answered_count, correct_count,
           base_points, bonus_points, daily_goal_completed, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, datetime('now'))
         ON CONFLICT(user_key, activity_date) DO UPDATE SET
           answered_count = excluded.answered_count,
           correct_count = excluded.correct_count,
           base_points = excluded.base_points,
           bonus_points = excluded.bonus_points,
           daily_goal_completed = excluded.daily_goal_completed,
           updated_at = datetime('now')`
      )
      .bind(
        trimmedUser,
        todayStr,
        nextDailyAnswered,
        nextDailyCorrect,
        nextDailyBase,
        nextDailyBonus,
        nextGoalCompleted ? 1 : 0
      ),
  ]);

  const savedRow = await db
    .prepare("SELECT updated_at FROM user_ranks WHERE user_key = ?1")
    .bind(trimmedUser)
    .first();
  const pos = await computeRankPosition(db, nextTotalPoints, savedRow?.updated_at);

  return {
    position: pos.position,
    totalUsers: pos.totalUsers,
    totalPoints: nextTotalPoints,
    tier: currentTier,
    currentStreak: nextCurrentStreak,
    longestStreak: nextLongestStreak,
    today: {
      date: todayStr,
      answeredCount: nextDailyAnswered,
      correctCount: nextDailyCorrect,
      goalCount: RANK_RULES.dailyGoalCount,
      goalCompleted: nextGoalCompleted,
      basePoints: nextDailyBase,
      bonusPoints: nextDailyBonus,
    },
    awarded: {
      basePoints,
      dailyGoalBonus,
      streakBonus,
      totalAwarded,
      dailyGoalJustCompleted,
      promoted,
      previousTier: { key: previousTier.key, label: previousTier.label },
      currentTier: { key: currentTier.key, label: currentTier.label },
    },
  };
}

export async function getUserRankFromDb(db, userKey, nowMs = Date.now()) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  const todayStr = getKstDateString(nowMs);

  const [row, dailyRow, totalRow, profileRow] = await Promise.all([
    db
      .prepare(
        `SELECT user_key, display_name, total_points, current_streak, longest_streak,
                total_answered, total_correct, last_goal_date, last_active_date, updated_at
         FROM user_ranks WHERE user_key = ?1`
      )
      .bind(trimmedUser)
      .first(),
    db
      .prepare(
        `SELECT answered_count, correct_count, base_points, bonus_points, comment_count, comment_points, daily_goal_completed
         FROM user_daily_progress WHERE user_key = ?1 AND activity_date = ?2`
      )
      .bind(trimmedUser, todayStr)
      .first(),
    db.prepare("SELECT COUNT(*) AS cnt FROM user_ranks").first(),
    db
      .prepare("SELECT nickname FROM user_profiles WHERE user_key = ?1 LIMIT 1")
      .bind(trimmedUser)
      .first(),
  ]);

  const totalUsers = Number(totalRow?.cnt ?? 0);
  const totalPoints = Number(row?.total_points ?? 0);
  const totalAnswered = Number(row?.total_answered ?? 0);
  const totalCorrect = Number(row?.total_correct ?? 0);
  const currentStreak = computeEffectiveStreak(
    row?.current_streak ?? 0,
    row?.last_goal_date || null,
    todayStr
  );
  const longestStreak = Number(row?.longest_streak ?? 0);
  const accuracyRate = totalAnswered > 0 ? roundOneDecimal((totalCorrect / totalAnswered) * 100) : 0;

  let position = null;
  if (row) {
    const pos = await computeRankPosition(db, totalPoints, row.updated_at);
    position = pos.position;
  }

  const profileNickname = profileRow?.nickname ? String(profileRow.nickname).trim() : null;

  return {
    position,
    totalUsers,
    userKey: trimmedUser,
    nickname: profileNickname,
    displayName: profileNickname || maskDisplayName(row?.display_name, trimmedUser),
    totalPoints,
    tier: resolveRankTier(totalPoints),
    currentStreak,
    longestStreak,
    totalAnswered,
    totalCorrect,
    accuracyRate,
    today: {
      date: todayStr,
      answeredCount: Number(dailyRow?.answered_count ?? 0),
      correctCount: Number(dailyRow?.correct_count ?? 0),
      goalCount: RANK_RULES.dailyGoalCount,
      goalCompleted: Boolean(dailyRow?.daily_goal_completed),
      basePoints: Number(dailyRow?.base_points ?? 0),
      bonusPoints: Number(dailyRow?.bonus_points ?? 0),
      commentCount: Number(dailyRow?.comment_count ?? 0),
      commentPoints: Number(dailyRow?.comment_points ?? 0),
    },
    lastGoalDate: row?.last_goal_date || null,
    lastActiveDate: row?.last_active_date || null,
  };
}

export async function recordCommentRankPointsInDb(
  db,
  { userKey, displayName = null, nowMs = Date.now() }
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    return null;
  }

  const todayStr = getKstDateString(nowMs);
  const cleanDisplayName = displayName ? String(displayName).trim().slice(0, 80) : null;

  const [existingRank, existingDaily, existingProfile] = await Promise.all([
    db
      .prepare(
        `SELECT user_key, display_name, total_points, current_streak, longest_streak,
                total_answered, total_correct, last_goal_date, last_active_date, updated_at
         FROM user_ranks WHERE user_key = ?1`
      )
      .bind(trimmedUser)
      .first(),
    db
      .prepare(
        `SELECT answered_count, correct_count, base_points, bonus_points, comment_count, comment_points, daily_goal_completed
         FROM user_daily_progress WHERE user_key = ?1 AND activity_date = ?2`
      )
      .bind(trimmedUser, todayStr)
      .first(),
    db
      .prepare("SELECT nickname FROM user_profiles WHERE user_key = ?1 LIMIT 1")
      .bind(trimmedUser)
      .first(),
  ]);
  const profileNickname = existingProfile?.nickname ? String(existingProfile.nickname).trim() : null;

  const prevPoints = Number(existingRank?.total_points ?? 0);
  const previousTier = resolveRankTier(prevPoints);
  const prevStoredStreak = Number(existingRank?.current_streak ?? 0);
  const prevLongestStreak = Number(existingRank?.longest_streak ?? 0);
  const prevLastGoalDate = existingRank?.last_goal_date || null;
  const prevDailyCommentCount = Number(existingDaily?.comment_count ?? 0);
  const prevDailyCommentPoints = Number(existingDaily?.comment_points ?? 0);

  const canReward = prevDailyCommentCount < RANK_RULES.maxDailyCommentRewardCount;
  const commentPointsAwarded = canReward ? RANK_RULES.commentPoints : 0;
  const nextDailyCommentCount = prevDailyCommentCount + 1;
  const nextDailyCommentPoints = prevDailyCommentPoints + commentPointsAwarded;
  const nextTotalPoints = prevPoints + commentPointsAwarded;
  const nextDisplayName = profileNickname || cleanDisplayName || existingRank?.display_name || null;
  const currentTier = resolveRankTier(nextTotalPoints);
  const promoted = currentTier.minPoints > previousTier.minPoints;

  await db.batch([
    db
      .prepare(
        `INSERT INTO user_ranks (
           user_key, display_name, total_points, current_streak, longest_streak,
           total_answered, total_correct, last_goal_date, last_active_date, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, 0, 0, ?6, ?7, datetime('now'))
         ON CONFLICT(user_key) DO UPDATE SET
           display_name = COALESCE(excluded.display_name, user_ranks.display_name),
           total_points = excluded.total_points,
           last_active_date = excluded.last_active_date,
           updated_at = datetime('now')`
      )
      .bind(
        trimmedUser,
        nextDisplayName,
        nextTotalPoints,
        prevStoredStreak,
        prevLongestStreak,
        prevLastGoalDate,
        todayStr
      ),
    db
      .prepare(
        `INSERT INTO user_daily_progress (
           user_key, activity_date, comment_count, comment_points, updated_at
         ) VALUES (?1, ?2, ?3, ?4, datetime('now'))
         ON CONFLICT(user_key, activity_date) DO UPDATE SET
           comment_count = excluded.comment_count,
           comment_points = excluded.comment_points,
           updated_at = datetime('now')`
      )
      .bind(trimmedUser, todayStr, nextDailyCommentCount, nextDailyCommentPoints),
  ]);

  const savedRow = await db
    .prepare("SELECT updated_at FROM user_ranks WHERE user_key = ?1")
    .bind(trimmedUser)
    .first();
  const pos = await computeRankPosition(db, nextTotalPoints, savedRow?.updated_at);

  return {
    position: pos.position,
    totalUsers: pos.totalUsers,
    totalPoints: nextTotalPoints,
    tier: currentTier,
    currentStreak: computeEffectiveStreak(prevStoredStreak, prevLastGoalDate, todayStr),
    longestStreak: prevLongestStreak,
    today: {
      date: todayStr,
      answeredCount: Number(existingDaily?.answered_count ?? 0),
      correctCount: Number(existingDaily?.correct_count ?? 0),
      goalCount: RANK_RULES.dailyGoalCount,
      goalCompleted: Boolean(existingDaily?.daily_goal_completed),
      basePoints: Number(existingDaily?.base_points ?? 0),
      bonusPoints: Number(existingDaily?.bonus_points ?? 0),
      commentCount: nextDailyCommentCount,
      commentPoints: nextDailyCommentPoints,
    },
    awarded: {
      commentPoints: commentPointsAwarded,
      totalAwarded: commentPointsAwarded,
      dailyLimitReached: !canReward,
      promoted,
      previousTier: { key: previousTier.key, label: previousTier.label },
      currentTier: { key: currentTier.key, label: currentTier.label },
    },
  };
}

export async function getRankLeaderboardFromDb(db, { limit = 20, currentUserKey = "", nowMs = Date.now() } = {}) {
  await ensureQuestionsSchema(db);
  const safeLimit = Math.min(100, Math.max(1, Math.trunc(Number(limit) || 20)));
  const todayStr = getKstDateString(nowMs);

  const [listRes, totalRow] = await Promise.all([
    db
      .prepare(
        `SELECT ur.user_key, ur.display_name, ur.total_points, ur.current_streak, ur.longest_streak,
                ur.total_answered, ur.total_correct, ur.last_goal_date, ur.last_active_date, ur.updated_at,
                up.nickname AS profile_nickname
         FROM user_ranks ur
         LEFT JOIN user_profiles up ON up.user_key = ur.user_key
         ORDER BY ur.total_points DESC, ur.updated_at ASC
         LIMIT ?1`
      )
      .bind(safeLimit)
      .all(),
    db.prepare("SELECT COUNT(*) AS cnt FROM user_ranks").first(),
  ]);

  const totalUsers = Number(totalRow?.cnt ?? 0);
  const leaderboard = (listRes?.results || []).map((row, idx) => {
    const totalPoints = Number(row.total_points ?? 0);
    const totalAnswered = Number(row.total_answered ?? 0);
    const totalCorrect = Number(row.total_correct ?? 0);
    const accuracyRate = totalAnswered > 0 ? roundOneDecimal((totalCorrect / totalAnswered) * 100) : 0;
    const profileNickname = row.profile_nickname ? String(row.profile_nickname).trim() : null;
    return {
      position: idx + 1,
      userKey: row.user_key,
      nickname: profileNickname,
      displayName: profileNickname || maskDisplayName(row.display_name, row.user_key),
      totalPoints,
      tier: resolveRankTier(totalPoints),
      currentStreak: computeEffectiveStreak(
        row.current_streak,
        row.last_goal_date || null,
        todayStr
      ),
      longestStreak: Number(row.longest_streak ?? 0),
      totalAnswered,
      totalCorrect,
      accuracyRate,
      lastActiveDate: row.last_active_date || null,
    };
  });

  let myRank = null;
  const trimmedUser = String(currentUserKey ?? "").trim();
  if (trimmedUser) {
    myRank = await getUserRankFromDb(db, trimmedUser, nowMs);
  }

  return {
    totalUsers,
    leaderboard,
    myRank,
    rules: RANK_RULES,
    tiers: RANK_TIERS,
  };
}

export const SUPPORTED_AI_MODELS = [
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    description: "빠른 응답 속도와 경제적인 비용, 4지선다 경매 퀴즈 출제 최적화 (기본 권장)",
    isDefault: true,
  },
  {
    id: "gemini-3.8-flash",
    name: "Gemini 3.8 Flash",
    description: "복합 권리분석 및 심화 법리 문제에 뛰어난 무료 티어 모델",
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    description: "무료 티어로 제공되는 경량 고속 출제 모델",
  },
  {
    id: "gemini-3.1-flash-lite",
    name: "Gemini 3.1 Flash-Lite",
    description: "초경량 백업용 모델 (한도 초과 시 폴백)",
  },
  {
    id: "gemini-3.6-flash",
    name: "Gemini 3.6 Flash",
    description: "안정적인 이전 Flash 세대 모델",
  },
  {
    id: "gemma-4-31b-it",
    name: "Gemma 4 31B",
    description: "무료 전용 오픈 웨이트 모델",
  },
];

export const FCM_TOPIC_NAME_REGEX = /^[a-zA-Z0-9-_.~%]+$/;

export const FCM_TOPICS = [
  {
    code: "comment",
    fcmTopic: "comment",
    label: "의견·답변 알림",
    description: "문항에 새로운 의견·답변이 등록되었을 때 알림을 받습니다.",
    category: "community",
    defaultEnabled: true,
    consentRequired: true,
    active: true,
    sortOrder: 1,
  },
  {
    code: "today_question",
    fcmTopic: "today_question",
    label: "오늘의 문제 알림",
    description: "새로운 오늘의 문제가 도착했을 때 알림을 받습니다. (FCM 토픽 규칙상 공백 없이 today_question 사용)",
    category: "quiz",
    defaultEnabled: true,
    consentRequired: true,
    active: true,
    sortOrder: 2,
  },
];

export function getFcmTopicByCode(code) {
  const normalized = String(code ?? "").trim().toLowerCase();
  if (!normalized) return null;
  return (
    FCM_TOPICS.find(
      (item) =>
        item.code.toLowerCase() === normalized ||
        item.fcmTopic.toLowerCase() === normalized
    ) || null
  );
}

const VALID_NOTIFICATION_PERMISSIONS = new Set(["granted", "denied", "default"]);

export function validateFcmTokenValue(rawToken) {
  const token = String(rawToken ?? "").trim();
  if (!token) {
    const err = new Error("fcmToken 값이 필요합니다.");
    err.status = 400;
    throw err;
  }
  if (token.length < 8 || token.length > 4096 || /[\s\u0000-\u001F\u007F]/.test(token)) {
    const err = new Error("유효한 FCM 토큰 형식이 아닙니다.");
    err.status = 400;
    throw err;
  }
  return token;
}

function maskFcmToken(token) {
  const raw = String(token ?? "");
  if (raw.length <= 14) {
    return `${raw.slice(0, 4)}...${raw.slice(-4)}`;
  }
  return `${raw.slice(0, 8)}...${raw.slice(-6)}`;
}

function normalizeFcmPlatform(rawPlatform) {
  const cleaned = String(rawPlatform ?? "web").trim().toLowerCase();
  if (!cleaned) return "web";
  if (cleaned === "web" || cleaned === "android" || cleaned === "ios" || cleaned === "pwa") {
    return cleaned;
  }
  return cleaned.slice(0, 32);
}

function parseStrictBoolean(val, fieldName) {
  if (typeof val === "boolean") return val;
  if (val === 1 || val === "1" || val === "true") return true;
  if (val === 0 || val === "0" || val === "false") return false;
  const err = new Error(`${fieldName} 값은 boolean(true 또는 false)이어야 합니다.`);
  err.status = 400;
  throw err;
}

function buildDefaultFcmTopicsMap() {
  const map = {};
  for (const topic of FCM_TOPICS) {
    if (topic.active) {
      map[topic.code] = Boolean(topic.defaultEnabled);
    }
  }
  return map;
}

function normalizeFcmTopicsConsentMap(rawTopics, currentTopics = null) {
  const defaults = buildDefaultFcmTopicsMap();
  const base = { ...defaults, ...(currentTopics || {}) };

  if (rawTopics === undefined || rawTopics === null) {
    return base;
  }

  if (Array.isArray(rawTopics)) {
    const next = {};
    for (const topic of FCM_TOPICS) {
      if (topic.active) next[topic.code] = false;
    }
    for (const rawCode of rawTopics) {
      const topic = getFcmTopicByCode(rawCode);
      if (!topic || !topic.active) {
        const err = new Error(
          `지원하지 않는 FCM 토픽 코드입니다: ${String(rawCode ?? "")}. (${FCM_TOPICS.map((t) => t.code).join(", ")})`
        );
        err.status = 400;
        throw err;
      }
      next[topic.code] = true;
    }
    return next;
  }

  if (typeof rawTopics === "object") {
    const next = { ...base };
    for (const [rawCode, rawVal] of Object.entries(rawTopics)) {
      const topic = getFcmTopicByCode(rawCode);
      if (!topic || !topic.active) {
        const err = new Error(
          `지원하지 않는 FCM 토픽 코드입니다: ${rawCode}. (${FCM_TOPICS.map((t) => t.code).join(", ")})`
        );
        err.status = 400;
        throw err;
      }
      next[topic.code] = parseStrictBoolean(rawVal, `topics.${topic.code}`);
    }
    return next;
  }

  const err = new Error(
    "topics는 객체({ comment: true, today_question: true }) 또는 토픽 코드 배열(['comment']) 형식이어야 합니다."
  );
  err.status = 400;
  throw err;
}

function formatFcmTokenRow(row) {
  const token = String(row.fcm_token ?? "");
  return {
    id: Number(row.id),
    fcmToken: token,
    tokenPreview: maskFcmToken(token),
    platform: String(row.platform || "web"),
    deviceLabel: row.device_label ? String(row.device_label) : null,
    isActive: Boolean(row.is_active),
    lastSeenAt: row.last_seen_at || null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

export async function getUserNotificationSettingsFromDb(db, userKey) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    const err = new Error("사용자 인증 정보(userKey)가 필요합니다.");
    err.status = 401;
    throw err;
  }

  const [settingsRow, tokensRes] = await Promise.all([
    db
      .prepare(
        `SELECT user_key, notifications_enabled, topics_json, permission_status, updated_at
         FROM user_notification_settings
         WHERE user_key = ?1
         LIMIT 1`
      )
      .bind(trimmedUser)
      .first(),
    db
      .prepare(
        `SELECT id, user_key, fcm_token, platform, device_label, is_active, last_seen_at, created_at, updated_at
         FROM user_fcm_tokens
         WHERE user_key = ?1
         ORDER BY is_active DESC, updated_at DESC, id DESC`
      )
      .bind(trimmedUser)
      .all(),
  ]);

  let parsedSavedTopics = null;
  if (settingsRow?.topics_json) {
    try {
      const obj = JSON.parse(settingsRow.topics_json);
      if (obj && typeof obj === "object" && !Array.isArray(obj)) {
        parsedSavedTopics = obj;
      }
    } catch {
      parsedSavedTopics = null;
    }
  }

  const topics = normalizeFcmTopicsConsentMap(undefined, parsedSavedTopics);
  const topicDetails = FCM_TOPICS.filter((t) => t.active)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((t) => ({
      code: t.code,
      fcmTopic: t.fcmTopic,
      label: t.label,
      description: t.description,
      category: t.category,
      defaultEnabled: t.defaultEnabled,
      consentRequired: t.consentRequired,
      enabled: Boolean(topics[t.code]),
    }));

  const tokens = (tokensRes?.results || []).map(formatFcmTokenRow);
  const activeTokens = tokens.filter((t) => t.isActive);

  return {
    userKey: trimmedUser,
    enabled: Boolean(settingsRow?.notifications_enabled),
    permissionStatus: settingsRow?.permission_status || "default",
    topics,
    topicDetails,
    tokenCount: activeTokens.length,
    totalTokenCount: tokens.length,
    tokens,
    updatedAt: settingsRow?.updated_at || null,
  };
}

export async function upsertUserNotificationSettingsAndTokenInDb(
  db,
  {
    userKey,
    fcmToken = null,
    hasFcmToken = false,
    platform = "web",
    deviceLabel = null,
    enabled = undefined,
    hasEnabled = false,
    permissionStatus = undefined,
    topics = undefined,
    hasTopics = false,
    deactivateTokenOnDisable = true,
    revokeAllTokens = false,
  }
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    const err = new Error("사용자 인증 정보(userKey)가 필요합니다.");
    err.status = 401;
    throw err;
  }

  const validatedToken = hasFcmToken ? validateFcmTokenValue(fcmToken) : null;

  let normalizedPermission = undefined;
  if (permissionStatus !== undefined && permissionStatus !== null && String(permissionStatus).trim() !== "") {
    const p = String(permissionStatus).trim().toLowerCase();
    if (!VALID_NOTIFICATION_PERMISSIONS.has(p)) {
      const err = new Error("permissionStatus는 granted, denied 또는 default 중 하나여야 합니다.");
      err.status = 400;
      throw err;
    }
    normalizedPermission = p;
  }

  const existingRow = await db
    .prepare(
      `SELECT notifications_enabled, topics_json, permission_status
       FROM user_notification_settings
       WHERE user_key = ?1
       LIMIT 1`
    )
    .bind(trimmedUser)
    .first();

  let existingTopics = null;
  if (existingRow?.topics_json) {
    try {
      const obj = JSON.parse(existingRow.topics_json);
      if (obj && typeof obj === "object" && !Array.isArray(obj)) {
        existingTopics = obj;
      }
    } catch {
      existingTopics = null;
    }
  }

  const nextTopics = normalizeFcmTopicsConsentMap(hasTopics ? topics : undefined, existingTopics);

  let nextEnabled;
  if (hasEnabled) {
    nextEnabled = parseStrictBoolean(enabled, "enabled");
  } else if (normalizedPermission === "denied") {
    nextEnabled = false;
  } else if (hasFcmToken) {
    nextEnabled = true;
  } else if (existingRow) {
    nextEnabled = Boolean(existingRow.notifications_enabled);
  } else if (hasTopics) {
    nextEnabled = true;
  } else {
    nextEnabled = false;
  }

  let nextPermissionStatus = existingRow?.permission_status || "default";
  if (normalizedPermission) {
    nextPermissionStatus = normalizedPermission;
  } else if (nextEnabled) {
    nextPermissionStatus = "granted";
  } else if (hasEnabled && !nextEnabled && nextPermissionStatus === "granted") {
    nextPermissionStatus = "default";
  }

  await db
    .prepare(
      `INSERT INTO user_notification_settings (
         user_key, notifications_enabled, topics_json, permission_status, updated_at
       ) VALUES (?1, ?2, ?3, ?4, datetime('now'))
       ON CONFLICT(user_key) DO UPDATE SET
         notifications_enabled = excluded.notifications_enabled,
         topics_json = excluded.topics_json,
         permission_status = excluded.permission_status,
         updated_at = datetime('now')`
    )
    .bind(trimmedUser, nextEnabled ? 1 : 0, JSON.stringify(nextTopics), nextPermissionStatus)
    .run();

  let savedToken = null;
  if (validatedToken) {
    const cleanPlatform = normalizeFcmPlatform(platform);
    const cleanDeviceLabel = deviceLabel ? String(deviceLabel).trim().slice(0, 160) : null;
    const tokenIsActive = nextEnabled || !deactivateTokenOnDisable ? 1 : 0;

    await db
      .prepare(
        `INSERT INTO user_fcm_tokens (
           user_key, fcm_token, platform, device_label, is_active, last_seen_at, created_at, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, datetime('now'), datetime('now'), datetime('now'))
         ON CONFLICT(fcm_token) DO UPDATE SET
           user_key = excluded.user_key,
           platform = excluded.platform,
           device_label = COALESCE(excluded.device_label, user_fcm_tokens.device_label),
           is_active = excluded.is_active,
           last_seen_at = datetime('now'),
           updated_at = datetime('now')`
      )
      .bind(trimmedUser, validatedToken, cleanPlatform, cleanDeviceLabel, tokenIsActive)
      .run();

    const savedRow = await db
      .prepare(
        `SELECT id, user_key, fcm_token, platform, device_label, is_active, last_seen_at, created_at, updated_at
         FROM user_fcm_tokens
         WHERE fcm_token = ?1
         LIMIT 1`
      )
      .bind(validatedToken)
      .first();
    savedToken = savedRow ? formatFcmTokenRow(savedRow) : null;
  }

  if (!nextEnabled && revokeAllTokens) {
    await db
      .prepare(
        `UPDATE user_fcm_tokens
         SET is_active = 0, updated_at = datetime('now')
         WHERE user_key = ?1`
      )
      .bind(trimmedUser)
      .run();
  }

  const latest = await getUserNotificationSettingsFromDb(db, trimmedUser);
  return {
    ...latest,
    tokenSaved: Boolean(savedToken),
    ...(savedToken ? { savedToken } : {}),
  };
}

export async function deleteUserFcmTokensFromDb(
  db,
  userKey,
  { fcmToken = null, deleteAll = false, disableNotifications = false } = {}
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    const err = new Error("사용자 인증 정보(userKey)가 필요합니다.");
    err.status = 401;
    throw err;
  }

  let deletedCount = 0;
  if (deleteAll) {
    const res = await db
      .prepare("DELETE FROM user_fcm_tokens WHERE user_key = ?1")
      .bind(trimmedUser)
      .run();
    deletedCount = Number(res?.meta?.changes ?? 0);
  } else {
    const validatedToken = validateFcmTokenValue(fcmToken);
    const res = await db
      .prepare("DELETE FROM user_fcm_tokens WHERE user_key = ?1 AND fcm_token = ?2")
      .bind(trimmedUser, validatedToken)
      .run();
    deletedCount = Number(res?.meta?.changes ?? 0);
  }

  if (disableNotifications) {
    await db
      .prepare(
        `INSERT INTO user_notification_settings (
           user_key, notifications_enabled, topics_json, permission_status, updated_at
         ) VALUES (?1, 0, ?2, 'default', datetime('now'))
         ON CONFLICT(user_key) DO UPDATE SET
           notifications_enabled = 0,
           permission_status = CASE
             WHEN user_notification_settings.permission_status = 'granted' THEN 'default'
             ELSE user_notification_settings.permission_status
           END,
           updated_at = datetime('now')`
      )
      .bind(trimmedUser, JSON.stringify(buildDefaultFcmTopicsMap()))
      .run();
  }

  const settings = await getUserNotificationSettingsFromDb(db, trimmedUser);
  return {
    deletedCount,
    ...settings,
  };
}



