/**
 * D1 (SQLite) schema initialization and inspection helpers for auction-quiz-api.
 * Automatically creates the `questions` table matching src/question.json without
 * requiring manual SQL execution in the Cloudflare dashboard.
 */

export const QUESTION_CATEGORIES = {
  essential: { code: "essential", label: "일일 문제" },
  practice: { code: "practice", label: "연습 문제" },
  anyone: { code: "anyone", label: "누구나 문제" },
};

export const HIT_MISS_ELIGIBLE_CATEGORIES = ["essential"];
export const HIT_MISS_EXCLUDED_CATEGORIES = ["practice", "anyone"];

export function isHitMissEligibleCategory(category) {
  return category === "essential";
}

export function normalizeQuestionCategory(rawCategory) {
  const val = String(rawCategory ?? "").trim().toLowerCase();
  if (val === "anyone" || val === "누구나" || val === "누구나문제" || val === "누구나 문제") {
    return "anyone";
  }
  if (val === "practice" || val === "연습" || val === "연습문제" || val === "연습 문제") {
    return "practice";
  }
  return "essential";
}

export function getCategoryLabel(category) {
  const normalized = normalizeQuestionCategory(category);
  return QUESTION_CATEGORIES[normalized].label;
}

export function normalizeCategoryValue(rawCategory) {
  if (rawCategory === undefined || rawCategory === null) return null;
  const val = String(rawCategory).trim().toLowerCase();
  if (!val || val === "all" || val === "전체") return "all";
  if (
    val === "essential" ||
    val === "daily" ||
    val === "필수" ||
    val === "필수문제" ||
    val === "필수 문제" ||
    val === "일일" ||
    val === "일일문제" ||
    val === "일일 문제"
  ) {
    return "essential";
  }
  if (val === "practice" || val === "연습" || val === "연습문제" || val === "연습 문제") {
    return "practice";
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
  has_study_info INTEGER NOT NULL DEFAULT 0,
  is_comment INTEGER NOT NULL DEFAULT 0,
  version_no INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const QUESTIONS_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_questions_no ON questions (no)`;

export const QUESTIONS_CATEGORY_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_questions_category ON questions (category)`;

export const QUESTIONS_UPDATED_AT_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_questions_updated_at ON questions (updated_at)`;

export const QUESTIONS_HAS_STUDY_INFO_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_questions_has_study_info ON questions (has_study_info, no, id)`;

export const QUESTIONS_IS_COMMENT_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_questions_is_comment ON questions (is_comment)`;

export const QUESTIONS_VERSION_NO_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_questions_version_no ON questions (version_no, no, id)`;

export const SUBMISSIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_key TEXT NOT NULL,
  question_id TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'essential',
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

export const SUBMISSIONS_USER_DAY_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_submissions_user_day ON submissions (user_key, quiz_day, id DESC)`;

export const SUBMISSIONS_USER_CATEGORY_DAY_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_submissions_user_category_day ON submissions (user_key, category, quiz_day, id DESC)`;

export const SUBMISSIONS_USER_CREATED_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_submissions_user_created ON submissions (user_key, created_at)`;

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

export const DEFAULT_AI_MODEL = "gemini-3.5-flash-lite";

const DEPRECATED_AI_MODELS = new Set([
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
  "gemini-2.0-pro",
  "gemini-2.0-flash-thinking",
  "gemini-1.5-flash",
  "gemini-1.5-pro",
  "gemini-pro",
  "gemini-flash-latest",
  "gemini-pro-latest",
]);

export function normalizeAiModel(rawModel, fallback = DEFAULT_AI_MODEL) {
  const cleaned = String(rawModel ?? "").trim();
  if (!cleaned) return fallback;
  const bare = cleaned.replace(/^models\//i, "").trim();
  if (!bare || DEPRECATED_AI_MODELS.has(bare.toLowerCase())) {
    return fallback;
  }
  return bare;
}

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
  model TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite',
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
  model TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite',
  last_run_at TEXT,
  next_run_at TEXT,
  last_status TEXT NOT NULL DEFAULT 'idle',
  last_updated_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const GLOSSARY_AUTO_CONFIG_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS glossary_auto_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  enabled INTEGER NOT NULL DEFAULT 0,
  interval_hours INTEGER NOT NULL DEFAULT 6,
  interval_minutes INTEGER NOT NULL DEFAULT 360,
  batch_size INTEGER NOT NULL DEFAULT 5,
  model TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite',
  extract_from_questions INTEGER NOT NULL DEFAULT 1,
  last_run_at TEXT,
  next_run_at TEXT,
  last_status TEXT NOT NULL DEFAULT 'idle',
  last_extracted_count INTEGER NOT NULL DEFAULT 0,
  last_updated_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const ANONYMOUS_CLEANUP_AUTO_CONFIG_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS anonymous_cleanup_auto_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  enabled INTEGER NOT NULL DEFAULT 1,
  interval_hours INTEGER NOT NULL DEFAULT 24,
  interval_minutes INTEGER NOT NULL DEFAULT 1440,
  inactive_days INTEGER NOT NULL DEFAULT 7,
  batch_size INTEGER NOT NULL DEFAULT 20,
  last_run_at TEXT,
  next_run_at TEXT,
  last_status TEXT NOT NULL DEFAULT 'idle',
  last_scanned_count INTEGER NOT NULL DEFAULT 0,
  last_deleted_count INTEGER NOT NULL DEFAULT 0,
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
  study_start_date TEXT,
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
  review_answered_count INTEGER NOT NULL DEFAULT 0,
  review_points INTEGER NOT NULL DEFAULT 0,
  daily_goal_completed INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_key, activity_date)
)`;

export const USER_QUESTION_POINT_LOGS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS user_question_point_logs (
  user_key TEXT NOT NULL,
  question_id TEXT NOT NULL,
  initial_awarded_at TEXT NOT NULL DEFAULT (datetime('now')),
  initial_is_correct INTEGER NOT NULL DEFAULT 0,
  initial_points INTEGER NOT NULL DEFAULT 0,
  last_review_reward_date TEXT,
  review_reward_count INTEGER NOT NULL DEFAULT 0,
  total_review_points INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_key, question_id)
)`;

export const USER_PROFILES_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS user_profiles (
  user_key TEXT PRIMARY KEY,
  nickname TEXT,
  nickname_normalized TEXT,
  email TEXT,
  provider TEXT,
  needs_nickname_setup INTEGER NOT NULL DEFAULT 1,
  ad_mode_enabled INTEGER NOT NULL DEFAULT 0,
  study_start_date TEXT,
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

export const USER_CATEGORY_HIT_MISS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS user_category_hit_miss (
  user_key TEXT NOT NULL,
  category TEXT NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 0,
  miss_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_key, category)
)`;

export const PLAY_TESTER_REGISTRATIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS play_tester_registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  email_normalized TEXT NOT NULL,
  group_email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'MEMBER',
  status TEXT NOT NULL DEFAULT 'pending',
  provider TEXT NOT NULL DEFAULT 'admin_sdk',
  error_message TEXT,
  requested_by TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(email_normalized, group_email)
)`;

export const PLAY_TESTER_REGISTRATIONS_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_play_tester_reg_group_updated
ON play_tester_registrations (group_email, updated_at DESC)`;

export const IAP_PRODUCTS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS iap_products (
  sku TEXT PRIMARY KEY,
  product_type TEXT NOT NULL DEFAULT 'inapp',
  status TEXT NOT NULL DEFAULT 'active',
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_micros INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'KRW',
  formatted_price TEXT NOT NULL DEFAULT '',
  purchase_type TEXT NOT NULL DEFAULT 'managedUserPurchase',
  default_language TEXT NOT NULL DEFAULT 'ko-KR',
  listings_json TEXT NOT NULL DEFAULT '{}',
  raw_json TEXT NOT NULL DEFAULT '{}',
  synced_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const IAP_PRODUCTS_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_iap_products_status_type
ON iap_products (status, product_type, sku)`;

export const IAP_PRODUCT_RULES_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS iap_product_rules (
  sku TEXT PRIMARY KEY,
  quota_key TEXT NOT NULL DEFAULT 'default',
  grant_type TEXT NOT NULL DEFAULT 'count',
  grant_count INTEGER NOT NULL DEFAULT 0,
  unlimited_days INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  description TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const USER_USAGE_QUOTAS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS user_usage_quotas (
  user_key TEXT NOT NULL,
  quota_key TEXT NOT NULL DEFAULT 'default',
  remaining_count INTEGER NOT NULL DEFAULT 0,
  total_granted_count INTEGER NOT NULL DEFAULT 0,
  total_consumed_count INTEGER NOT NULL DEFAULT 0,
  is_unlimited INTEGER NOT NULL DEFAULT 0,
  unlimited_expires_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_key, quota_key)
)`;

export const USER_USAGE_QUOTA_LOGS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS user_usage_quota_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_key TEXT NOT NULL,
  quota_key TEXT NOT NULL DEFAULT 'default',
  action TEXT NOT NULL,
  delta INTEGER NOT NULL DEFAULT 0,
  balance_after INTEGER NOT NULL DEFAULT 0,
  sku TEXT,
  product_type TEXT,
  purchase_token TEXT,
  order_id TEXT,
  idempotency_key TEXT,
  verification_status TEXT,
  reason TEXT,
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const USER_USAGE_QUOTA_LOGS_PURCHASE_TOKEN_INDEX_SQL = `
CREATE UNIQUE INDEX IF NOT EXISTS idx_usage_quota_logs_purchase_token
ON user_usage_quota_logs (purchase_token)
WHERE purchase_token IS NOT NULL`;

export const USER_USAGE_QUOTA_LOGS_IDEMPOTENCY_INDEX_SQL = `
CREATE UNIQUE INDEX IF NOT EXISTS idx_usage_quota_logs_user_idempotency
ON user_usage_quota_logs (user_key, idempotency_key)
WHERE idempotency_key IS NOT NULL`;

export const USER_USAGE_QUOTA_LOGS_USER_CREATED_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_usage_quota_logs_user_created
ON user_usage_quota_logs (user_key, created_at DESC, id DESC)`;



export const IAP_PURCHASES_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS iap_purchases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_key TEXT NOT NULL,
  purchase_token TEXT NOT NULL UNIQUE,
  sku TEXT,
  product_type TEXT NOT NULL DEFAULT 'inapp',
  order_id TEXT,
  purchase_option_id TEXT,
  base_plan_id TEXT,
  offer_id TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  purchase_state TEXT NOT NULL DEFAULT 'PURCHASED',
  consumption_state TEXT,
  acknowledgement_state TEXT,
  is_completed INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'completed',
  source TEXT NOT NULL DEFAULT 'client_purchase',
  last_error_code TEXT,
  last_error TEXT,
  meta_json TEXT NOT NULL DEFAULT '{}',
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const IAP_PURCHASES_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_iap_purchases_user_updated
ON iap_purchases (user_key, updated_at DESC, id DESC)`;

export const IAP_PURCHASES_TOKEN_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_iap_purchases_token
ON iap_purchases (purchase_token)`;

export const IAP_PURCHASES_ORDER_ID_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_iap_purchases_order_id
ON iap_purchases (order_id)`;

export const IAP_PURCHASES_BACKFILL_SQL = `
INSERT OR IGNORE INTO iap_purchases (
  user_key, purchase_token, sku, product_type, order_id,
  purchase_option_id, base_plan_id, offer_id, quantity,
  purchase_state, consumption_state, acknowledgement_state, is_completed,
  status, source, last_error_code, last_error, meta_json,
  last_seen_at, created_at, updated_at
)
SELECT
  user_key,
  TRIM(purchase_token),
  sku,
  COALESCE(NULLIF(TRIM(product_type), ''), 'inapp'),
  order_id,
  json_extract(meta_json, '$.purchaseOptionId'),
  json_extract(meta_json, '$.basePlanId'),
  json_extract(meta_json, '$.offerId'),
  COALESCE(CAST(json_extract(meta_json, '$.quantity') AS INTEGER), 1),
  COALESCE(json_extract(meta_json, '$.purchaseState'), 'PURCHASED'),
  json_extract(meta_json, '$.consumptionState'),
  json_extract(meta_json, '$.acknowledgementState'),
  1,
  CASE WHEN json_extract(meta_json, '$.playFinalizeStatus') = 'failed' THEN 'grant_failed' ELSE 'completed' END,
  COALESCE(NULLIF(TRIM(reason), ''), 'quota_log_backfill'),
  CASE WHEN json_extract(meta_json, '$.playFinalizeStatus') = 'failed' THEN 'PLAY_FINALIZE_FAILED' ELSE NULL END,
  json_extract(meta_json, '$.playFinalizeError'),
  meta_json,
  created_at,
  created_at,
  created_at
FROM user_usage_quota_logs
WHERE action = 'grant'
  AND purchase_token IS NOT NULL
  AND TRIM(purchase_token) != ''`;

export const USER_SUBSCRIPTIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS user_subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_key TEXT NOT NULL,
  purchase_token TEXT NOT NULL UNIQUE,
  sku TEXT,
  base_plan_id TEXT,
  offer_id TEXT,
  order_id TEXT,
  quota_key TEXT NOT NULL DEFAULT 'default',
  subscription_state TEXT NOT NULL DEFAULT 'SUBSCRIPTION_STATE_UNSPECIFIED',
  is_subscribed INTEGER NOT NULL DEFAULT 0,
  auto_renew_enabled INTEGER NOT NULL DEFAULT 0,
  is_prepaid INTEGER NOT NULL DEFAULT 0,
  acknowledgement_state TEXT,
  start_time TEXT,
  expiry_time TEXT,
  canceled_at TEXT,
  source TEXT NOT NULL DEFAULT 'client_purchase',
  meta_json TEXT NOT NULL DEFAULT '{}',
  last_synced_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const USER_SUBSCRIPTIONS_USER_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_active
ON user_subscriptions (user_key, is_subscribed DESC, updated_at DESC)`;

export const USER_SUBSCRIPTIONS_TOKEN_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_token
ON user_subscriptions (purchase_token)`;

export const USER_SUBSCRIPTIONS_BACKFILL_SQL = `
INSERT OR IGNORE INTO user_subscriptions (
  user_key, purchase_token, sku, base_plan_id, offer_id, order_id, quota_key,
  subscription_state, is_subscribed, auto_renew_enabled, is_prepaid,
  acknowledgement_state, start_time, expiry_time, canceled_at,
  source, meta_json, last_synced_at, created_at, updated_at
)
SELECT
  user_key,
  TRIM(purchase_token),
  sku,
  COALESCE(base_plan_id, json_extract(meta_json, '$.basePlanId')),
  COALESCE(offer_id, json_extract(meta_json, '$.offerId')),
  order_id,
  COALESCE(NULLIF(TRIM(json_extract(meta_json, '$.quotaKey')), ''), 'default'),
  COALESCE(
    NULLIF(TRIM(json_extract(meta_json, '$.subscriptionState')), ''),
    CASE
      WHEN status IN ('canceled', 'refunded') THEN 'SUBSCRIPTION_STATE_CANCELED'
      WHEN status = 'pending_payment' THEN 'SUBSCRIPTION_STATE_PENDING'
      ELSE 'SUBSCRIPTION_STATE_ACTIVE'
    END
  ),
  CASE
    WHEN status IN ('canceled', 'refunded', 'pending_payment') THEN 0
    WHEN UPPER(COALESCE(json_extract(meta_json, '$.subscriptionState'), '')) IN ('SUBSCRIPTION_STATE_EXPIRED', 'SUBSCRIPTION_STATE_ON_HOLD', 'SUBSCRIPTION_STATE_PAUSED', 'SUBSCRIPTION_STATE_PENDING') THEN 0
    WHEN json_extract(meta_json, '$.expiryTime') IS NOT NULL AND julianday(json_extract(meta_json, '$.expiryTime')) <= julianday('now') THEN 0
    ELSE 1
  END,
  CASE
    WHEN COALESCE(json_extract(meta_json, '$.autoRenewEnabled'), 0) IN (1, '1', 'true') THEN 1
    ELSE 0
  END,
  CASE
    WHEN COALESCE(json_extract(meta_json, '$.isPrepaid'), 0) IN (1, '1', 'true') THEN 1
    ELSE 0
  END,
  acknowledgement_state,
  json_extract(meta_json, '$.startTime'),
  json_extract(meta_json, '$.expiryTime'),
  CASE WHEN status IN ('canceled', 'refunded') THEN updated_at ELSE NULL END,
  COALESCE(NULLIF(TRIM(source), ''), 'iap_purchases_backfill'),
  meta_json,
  COALESCE(last_seen_at, updated_at, created_at),
  created_at,
  updated_at
FROM iap_purchases
WHERE product_type = 'subscription'
  AND purchase_token IS NOT NULL
  AND TRIM(purchase_token) != ''`;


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

export const FCM_REMINDER_LOGS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS fcm_reminder_logs (
  user_key TEXT NOT NULL,
  reminder_date TEXT NOT NULL,
  sent_count INTEGER NOT NULL DEFAULT 1,
  sent_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_key, reminder_date)
)`;

export const FCM_REMINDER_CONFIG_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS fcm_reminder_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  enabled INTEGER NOT NULL DEFAULT 1,
  reminder_hour INTEGER NOT NULL DEFAULT 19,
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const FCM_REMINDER_LOGS_DATE_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_fcm_reminder_logs_date
ON fcm_reminder_logs (reminder_date)`;

export const AD_MODE_CONFIG_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS ad_mode_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  enabled INTEGER NOT NULL DEFAULT 0,
  test_mode INTEGER NOT NULL DEFAULT 0,
  ad_types_json TEXT NOT NULL DEFAULT '{}',
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const SUPPORTED_AD_TYPES = [
  { code: "banner", label: "배너 광고", defaultEnabled: true },
  { code: "interstitial", label: "전면 광고", defaultEnabled: true },
  { code: "rewarded", label: "보상형 광고", defaultEnabled: true },
  { code: "rewarded_interstitial", label: "보상형 전면 광고", defaultEnabled: false },
  { code: "native", label: "네이티브 광고", defaultEnabled: true },
  { code: "app_open", label: "앱 오프닝 광고", defaultEnabled: false },
];

export const DEFAULT_AD_TYPES = Object.freeze(
  Object.fromEntries(SUPPORTED_AD_TYPES.map((item) => [item.code, item.defaultEnabled]))
);

export const GLOSSARY_TERMS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS glossary_terms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  term TEXT NOT NULL,
  term_normalized TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT '부동산 경매',
  summary TEXT NOT NULL,
  meaning TEXT NOT NULL,
  easy_explanation TEXT NOT NULL DEFAULT '',
  auction_point TEXT NOT NULL DEFAULT '',
  example TEXT NOT NULL DEFAULT '',
  related_terms TEXT NOT NULL DEFAULT '[]',
  source TEXT NOT NULL DEFAULT 'seed',
  model TEXT,
  lookup_count INTEGER NOT NULL DEFAULT 0,
  has_glossary_desc INTEGER NOT NULL DEFAULT 0,
  version_no INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const GLOSSARY_TERMS_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_glossary_terms_term
ON glossary_terms (term_normalized)`;

export const GLOSSARY_TERMS_UPDATED_AT_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_glossary_terms_updated_at
ON glossary_terms (updated_at)`;

export const GLOSSARY_TERMS_HAS_DESC_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_glossary_terms_has_desc
ON glossary_terms (has_glossary_desc, lookup_count DESC, id ASC)`;

export const GLOSSARY_TERMS_VERSION_NO_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_glossary_terms_version_no
ON glossary_terms (version_no, id)`;

export const APP_VERSIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS app_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  version TEXT NOT NULL,
  title TEXT,
  release_notes TEXT,
  min_version TEXT,
  force_update INTEGER NOT NULL DEFAULT 0,
  app_url TEXT,
  is_current INTEGER NOT NULL DEFAULT 1,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

export const APP_VERSIONS_CURRENT_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_app_versions_current
ON app_versions (is_current, id DESC)`;

export const APP_VERSIONS_CREATED_INDEX_SQL = `
CREATE INDEX IF NOT EXISTS idx_app_versions_created
ON app_versions (created_at DESC)`;

const AUCTION_TERM_CATALOG = [
  { term: "소유권이전청구권가등기", category: "등기·물권" },
  { term: "공유자우선매수청구권", category: "경매절차" },
  { term: "관습법상법정지상권", category: "권리분석" },
  { term: "소유권이전등기청구권", category: "등기·물권" },
  { term: "점유이전금지가처분", category: "경매절차" },
  { term: "상가건물임대차보호법", category: "임대차" },
  { term: "주택임대차보호법", category: "임대차" },
  { term: "임차권등기명령", category: "임대차" },
  { term: "임차인우선매수권", category: "임대차" },
  { term: "농지취득자격증명", category: "경매절차" },
  { term: "최선순위전세권", category: "권리분석" },
  { term: "소유권이전등기", category: "등기·물권" },
  { term: "소유권보존등기", category: "등기·물권" },
  { term: "임의경매개시결정", category: "경매절차" },
  { term: "강제경매개시결정", category: "경매절차" },
  { term: "경매개시결정", category: "경매절차" },
  { term: "공유물분할경매", category: "경매절차" },
  { term: "매각물건명세서", category: "경매절차" },
  { term: "최고가매수신고인", category: "경매절차" },
  { term: "차순위매수신고인", category: "경매절차" },
  { term: "차순위매수신고", category: "경매절차" },
  { term: "매수신청보증금", category: "경매절차" },
  { term: "계약갱신청구권", category: "임대차" },
  { term: "최우선변제권", category: "임대차" },
  { term: "우선변제권", category: "임대차" },
  { term: "말소기준권리", category: "권리분석" },
  { term: "선순위임차인", category: "권리분석" },
  { term: "후순위임차인", category: "임대차" },
  { term: "선순위전세권", category: "권리분석" },
  { term: "후순위전세권", category: "등기·물권" },
  { term: "선순위가처분", category: "권리분석" },
  { term: "선순위가등기", category: "권리분석" },
  { term: "선순위권리", category: "권리분석" },
  { term: "후순위권리", category: "권리분석" },
  { term: "법정지상권", category: "권리분석" },
  { term: "분묘기지권", category: "권리분석" },
  { term: "배당요구종기", category: "경매절차" },
  { term: "배당요구철회", category: "경매절차" },
  { term: "배당요구", category: "경매절차" },
  { term: "임차권등기", category: "임대차" },
  { term: "소액임차인", category: "임대차" },
  { term: "대항요건", category: "임대차" },
  { term: "대항력", category: "임대차" },
  { term: "전입신고", category: "임대차" },
  { term: "확정일자", category: "임대차" },
  { term: "묵시적갱신", category: "임대차" },
  { term: "임대차계약", category: "임대차" },
  { term: "전대차", category: "임대차" },
  { term: "전차인", category: "임대차" },
  { term: "주택인도", category: "임대차" },
  { term: "담보가등기", category: "등기·물권" },
  { term: "근저당권", category: "등기·물권" },
  { term: "저당권", category: "등기·물권" },
  { term: "공동저당", category: "등기·물권" },
  { term: "전세권", category: "등기·물권" },
  { term: "지상권", category: "등기·물권" },
  { term: "지역권", category: "등기·물권" },
  { term: "유치권", category: "권리분석" },
  { term: "질권", category: "등기·물권" },
  { term: "가압류", category: "등기·물권" },
  { term: "가처분", category: "등기·물권" },
  { term: "가등기", category: "등기·물권" },
  { term: "본등기", category: "등기·물권" },
  { term: "기입등기", category: "등기·물권" },
  { term: "예고등기", category: "등기·물권" },
  { term: "신탁등기", category: "등기·물권" },
  { term: "토지별도등기", category: "등기·물권" },
  { term: "대지권미등기", category: "등기·물권" },
  { term: "대지권", category: "등기·물권" },
  { term: "등기촉탁", category: "경매절차" },
  { term: "말소촉탁", category: "경매절차" },
  { term: "환매특약", category: "등기·물권" },
  { term: "인수주의", category: "권리분석" },
  { term: "소멸주의", category: "권리분석" },
  { term: "잉여주의", category: "경매절차" },
  { term: "무잉여", category: "경매절차" },
  { term: "강제경매", category: "경매절차" },
  { term: "임의경매", category: "경매절차" },
  { term: "형식적경매", category: "경매절차" },
  { term: "중복경매", category: "경매절차" },
  { term: "지분경매", category: "경매절차" },
  { term: "일괄매각", category: "경매절차" },
  { term: "개별매각", category: "경매절차" },
  { term: "특별매각조건", category: "경매절차" },
  { term: "현황조사서", category: "경매절차" },
  { term: "감정평가서", category: "경매절차" },
  { term: "매각결정기일", category: "경매절차" },
  { term: "매각허가결정", category: "경매절차" },
  { term: "매각불허가", category: "경매절차" },
  { term: "매각기일", category: "경매절차" },
  { term: "매각대금", category: "경매절차" },
  { term: "잔금납부", category: "경매절차" },
  { term: "최저매각가격", category: "경매절차" },
  { term: "입찰보증금", category: "경매절차" },
  { term: "재매각", category: "경매절차" },
  { term: "새매각", category: "경매절차" },
  { term: "유찰", category: "경매절차" },
  { term: "인도명령", category: "경매절차" },
  { term: "명도소송", category: "경매절차" },
  { term: "명도", category: "경매절차" },
  { term: "강제집행", category: "경매절차" },
  { term: "대위변제", category: "권리분석" },
  { term: "변제자대위", category: "일반 법률" },
  { term: "물상대위", category: "등기·물권" },
  { term: "물상보증인", category: "일반 법률" },
  { term: "상계신청", category: "경매절차" },
  { term: "채권최고액", category: "등기·물권" },
  { term: "피담보채권", category: "등기·물권" },
  { term: "채권계산서", category: "경매절차" },
  { term: "배당순위", category: "세금·배당" },
  { term: "배당표", category: "세금·배당" },
  { term: "배당이의", category: "세금·배당" },
  { term: "당해세", category: "세금·배당" },
  { term: "교부청구", category: "세금·배당" },
  { term: "조세채권", category: "세금·배당" },
  { term: "법정기일", category: "세금·배당" },
  { term: "제시외건물", category: "권리분석" },
  { term: "부합물", category: "등기·물권" },
  { term: "종물", category: "등기·물권" },
  { term: "위반건축물", category: "권리분석" },
  { term: "이행강제금", category: "일반 법률" },
  { term: "체납관리비", category: "권리분석" },
  { term: "공용부분", category: "등기·물권" },
  { term: "전유부분", category: "등기·물권" },
  { term: "하자담보책임", category: "일반 법률" },
  { term: "토지거래허가", category: "경매절차" },
  { term: "변제공탁", category: "일반 법률" },
  { term: "해방공탁", category: "경매절차" },
  { term: "즉시항고", category: "경매절차" },
  { term: "경매취하", category: "경매절차" },
  { term: "민사집행법", category: "일반 법률" },
  { term: "집합건물법", category: "일반 법률" },
  { term: "압류", category: "등기·물권" },
  { term: "공탁", category: "일반 법률" },
  { term: "공매", category: "경매절차" },
  { term: "수탁자", category: "등기·물권" },
  { term: "위탁자", category: "등기·물권" },
  { term: "우선수익자", category: "등기·물권" },
  { term: "부당이득", category: "일반 법률" },
  { term: "연대보증", category: "일반 법률" },
  { term: "채권양도", category: "일반 법률" },
  { term: "갑구", category: "등기·물권" },
  { term: "을구", category: "등기·물권" },
];

const AUCTION_TERM_CATEGORY_MAP = new Map(
  AUCTION_TERM_CATALOG.map((item) => [item.term.replace(/\s+/g, "").toLowerCase(), item.category])
);

const AUCTION_TERM_REGEX = new RegExp(
  [...AUCTION_TERM_CATALOG]
    .sort((a, b) => b.term.length - a.term.length)
    .map((item) =>
      item.term
        .split("")
        .map((ch) => ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("\\s*")
    )
    .join("|"),
  "g"
);

const KOREAN_TERM_PARTICLE_REGEX =
  /(으로부터|로부터|에서는|에서의|으로는|만으로|까지도|보다는|이라도|에게서|한테서|으로써|로써|으로서|로서|에서|에게|한테|으로|까지|부터|보다|처럼|이나|이며|하고|하는|되는|은|는|이|가|을|를|의|에|로|과|와|도|만|나|며)$/;

const COMPOUND_LEGAL_TERM_REGEX =
  /[가-힣]{2,18}(?:권리|청구권|지상권|저당권|전세권|임차권|지역권|유치권|질권|가압류|가처분|가등기|본등기|등기명령|명세서|개시결정|대항력|변제권|배당요구|임차인|보증금|당해세|교부청구|인수주의|소멸주의|경매|공탁|항고|촉탁|명령|특약)/g;

const TERM_STOPWORDS = new Set([
  "권리",
  "등기",
  "경매",
  "배당",
  "소송",
  "명령",
  "처분",
  "청구",
  "보증",
  "보증금",
  "임차인",
  "물권",
  "채권",
  "항고",
  "특약",
  "기본",
  "심화",
  "실전",
  "종합",
  "유형",
  "문제",
  "정답",
  "해설",
  "기준",
  "상황",
  "경우",
  "해당권리",
  "기존권리",
  "다른권리",
  "모든권리",
  "다음권리",
  "어떤권리",
  "해당경매",
  "기존등기",
  "이전등기",
  "설정등기",
]);

const TERM_BAD_PREFIX_REGEX =
  /^(해당|기존|다른|모든|다음|어떤|각종|관련|특정|일반|주요|핵심|이러한|그러한|새로운|일부|전체|원래|단순|실제|본인|타인|자기)/;

export function normalizeGlossaryTermKey(rawTerm) {
  return String(rawTerm ?? "")
    .trim()
    .replace(/\s+/g, "")
    .toLowerCase();
}

export function validateGlossaryTermInput(rawTerm) {
  const cleaned = String(rawTerm ?? "").trim().replace(/\s+/g, " ");
  if (!cleaned) {
    const err = new Error("조회할 용어(term)를 입력해 주세요.");
    err.status = 400;
    throw err;
  }
  if (/[\u0000-\u001F\u007F]/.test(cleaned)) {
    const err = new Error("용어에 허용되지 않는 제어 문자가 포함되어 있습니다.");
    err.status = 400;
    throw err;
  }
  if (cleaned.length > 80) {
    const err = new Error("용어는 80자 이하로 입력해 주세요.");
    err.status = 400;
    throw err;
  }
  const normalized = normalizeGlossaryTermKey(cleaned);
  if (!normalized) {
    const err = new Error("조회할 용어(term)를 입력해 주세요.");
    err.status = 400;
    throw err;
  }
  return { term: cleaned, normalized };
}

function cleanCandidateTermText(raw, { stripParticles = false } = {}) {
  let cleaned = String(raw ?? "")
    .trim()
    .replace(/^[("'\[「『<·\-•\s]+/, "")
    .replace(/[)"'\]」』>,.!?;:·\s]+$/, "")
    .replace(/\s+/g, " ");
  if (!cleaned) return "";

  const parts = cleaned.split(" ");
  if (parts.length > 4) return "";
  const preStripCompact = cleaned.replace(/\s+/g, "").toLowerCase();
  if (stripParticles && !AUCTION_TERM_CATEGORY_MAP.has(preStripCompact)) {
    const last = parts[parts.length - 1].replace(KOREAN_TERM_PARTICLE_REGEX, "");
    parts[parts.length - 1] = last;
    cleaned = parts.join(" ").trim();
  }

  const compact = cleaned.replace(/\s+/g, "");
  if (compact.length < 2 || compact.length > 24) return "";
  if (/^\d+$/.test(compact)) return "";
  if (TERM_STOPWORDS.has(compact) || TERM_BAD_PREFIX_REGEX.test(compact)) return "";
  if (/(했다|한다|된다|이다|입니다|합니다|하는|되는|있으며|없는|있는)$/.test(compact)) return "";
  return cleaned;
}

export function extractGlossaryTermsFromText(text, options = {}) {
  const sourceText = String(text ?? "").trim();
  const maxTerms = Math.min(Math.max(Number(options.maxTerms ?? 30) || 30, 1), 60);
  const foundMap = new Map();

  const pushTerm = (rawTerm, explicitCategory = "", stripParticles = false) => {
    if (foundMap.size >= maxTerms) return;
    const cleaned = cleanCandidateTermText(rawTerm, { stripParticles });
    if (!cleaned) return;
    const normalized = normalizeGlossaryTermKey(cleaned);
    if (!normalized || foundMap.has(normalized)) return;

    const mappedCategory =
      explicitCategory ||
      AUCTION_TERM_CATEGORY_MAP.get(normalized) ||
      "부동산 경매";
    foundMap.set(normalized, {
      term: cleaned,
      normalizedTerm: normalized,
      category: mappedCategory,
    });
  };

  if (Array.isArray(options.explicitTerms)) {
    for (const item of options.explicitTerms) {
      if (typeof item === "string") {
        pushTerm(item, "", false);
      } else if (item && typeof item === "object") {
        pushTerm(item.term ?? item.name ?? "", item.category || "", false);
      }
    }
  }

  if (options.topic) {
    const topicParts = String(options.topic)
      .split(/[·/|;,>]+/)
      .map((part) => part.trim())
      .filter(Boolean);
    for (const part of topicParts) {
      pushTerm(part, "", true);
    }
  }

  if (sourceText) {
    const maskedChars = sourceText.split("");
    AUCTION_TERM_REGEX.lastIndex = 0;
    let match;
    while ((match = AUCTION_TERM_REGEX.exec(sourceText)) !== null) {
      const matchedText = match[0];
      const canonical = matchedText.replace(/\s+/g, "");
      pushTerm(canonical, AUCTION_TERM_CATEGORY_MAP.get(canonical.toLowerCase()) || "", false);
      for (let i = match.index; i < match.index + matchedText.length; i++) {
        maskedChars[i] = " ";
      }
    }

    const remainingText = maskedChars.join("");
    COMPOUND_LEGAL_TERM_REGEX.lastIndex = 0;
    while ((match = COMPOUND_LEGAL_TERM_REGEX.exec(remainingText)) !== null) {
      pushTerm(match[0], "", false);
    }
  }

  return Array.from(foundMap.values());
}

export function extractGlossaryTermsFromQuestion(questionLike = {}, options = {}) {
  const combinedParts = [
    questionLike.topic || "",
    questionLike.q || "",
    Array.isArray(questionLike.options) ? questionLike.options.join(" ") : "",
    questionLike.explain || "",
    questionLike.studyInfo ?? questionLike.study_info ?? "",
  ]
    .map((part) => String(part ?? "").trim())
    .filter(Boolean);

  const explicitTerms = [
    ...(Array.isArray(questionLike.terms) ? questionLike.terms : []),
    ...(Array.isArray(questionLike.glossaryTerms) ? questionLike.glossaryTerms : []),
    ...(Array.isArray(options.explicitTerms) ? options.explicitTerms : []),
  ];

  return extractGlossaryTermsFromText(combinedParts.join("\n"), {
    topic: questionLike.topic || "",
    explicitTerms,
    maxTerms: options.maxTerms ?? 30,
  });
}

export async function registerGlossaryTermNamesInDb(
  db,
  terms,
  {
    defaultCategory = "부동산 경매",
    source = "extracted",
    existingNormalizedSet = null,
    skipExistingLookup = false,
  } = {}
) {
  const items = Array.isArray(terms) ? terms : [];
  if (items.length === 0) {
    return { totalProcessed: 0, insertedCount: 0, terms: [] };
  }

  const deduped = new Map();
  for (const item of items) {
    const rawTerm = typeof item === "string" ? item : item?.term;
    const rawCategory =
      typeof item === "object" && item?.category ? String(item.category).trim() : defaultCategory;
    try {
      const { term, normalized } = validateGlossaryTermInput(rawTerm);
      if (normalized.length < 2 || normalized.length > 40 || /^\d+$/.test(normalized)) continue;
      if (!deduped.has(normalized)) {
        deduped.set(normalized, {
          term,
          normalized,
          category: (rawCategory || defaultCategory).slice(0, 60) || "부동산 경매",
        });
      }
    } catch {
      // skip invalid candidate term
    }
  }

  const entries = Array.from(deduped.values());
  if (entries.length === 0) {
    return { totalProcessed: 0, insertedCount: 0, terms: [] };
  }

  let newEntries = entries;
  if (existingNormalizedSet instanceof Set) {
    newEntries = entries.filter((entry) => !existingNormalizedSet.has(entry.normalized));
  } else if (!skipExistingLookup) {
    await ensureQuestionsSchema(db);
    // Skip INSERT OR IGNORE for terms that already exist in glossary_terms
    const existingNormalized = new Set();
    const LOOKUP_BATCH = 90;
    for (let i = 0; i < entries.length; i += LOOKUP_BATCH) {
      const chunk = entries.slice(i, i + LOOKUP_BATCH);
      const placeholders = chunk.map((_, idx) => `?${idx + 1}`).join(", ");
      const res = await db
        .prepare(`SELECT term_normalized FROM glossary_terms WHERE term_normalized IN (${placeholders})`)
        .bind(...chunk.map((e) => e.normalized))
        .all();
      for (const row of res?.results || []) {
        if (row?.term_normalized) {
          existingNormalized.add(String(row.term_normalized));
        }
      }
    }
    newEntries = entries.filter((entry) => !existingNormalized.has(entry.normalized));
  }

  if (newEntries.length === 0) {
    return {
      totalProcessed: entries.length,
      insertedCount: 0,
      terms: entries.map((entry) => entry.term),
    };
  }

  await ensureQuestionsSchema(db);
  const baseVersionNo = (await getMaxTableVersionNo(db, "glossary_terms")) + 1;

  const insertSql = `
    INSERT OR IGNORE INTO glossary_terms (
      term, term_normalized, category, summary, meaning, easy_explanation,
      auction_point, example, related_terms, source, model, lookup_count, has_glossary_desc, version_no, created_at, updated_at
    ) VALUES (?1, ?2, ?3, '', '', '', '', '', '[]', ?4, NULL, 0, 0, ?5, datetime('now'), datetime('now'))
  `;

  const statements = newEntries.map((entry, idx) =>
    db.prepare(insertSql).bind(entry.term, entry.normalized, entry.category, source, baseVersionNo + idx)
  );

  let insertedCount = 0;
  const BATCH_SIZE = 50;
  for (let i = 0; i < statements.length; i += BATCH_SIZE) {
    const results = await db.batch(statements.slice(i, i + BATCH_SIZE));
    for (const res of results || []) {
      insertedCount += Number(res?.meta?.changes ?? 0);
    }
  }

  if (existingNormalizedSet instanceof Set) {
    for (const entry of newEntries) {
      existingNormalizedSet.add(entry.normalized);
    }
  }

  return {
    totalProcessed: entries.length,
    insertedCount,
    terms: entries.map((entry) => entry.term),
  };
}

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
  if (!existingCols.has("review_answered_count")) {
    migrations.push(
      db.prepare("ALTER TABLE user_daily_progress ADD COLUMN review_answered_count INTEGER NOT NULL DEFAULT 0")
    );
  }
  if (!existingCols.has("review_points")) {
    migrations.push(
      db.prepare("ALTER TABLE user_daily_progress ADD COLUMN review_points INTEGER NOT NULL DEFAULT 0")
    );
  }
  if (migrations.length > 0) {
    await db.batch(migrations);
  }
}

async function migrateUserQuestionPointLogsIfNeeded(db) {
  const tableCheck = await db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'user_question_point_logs' LIMIT 1"
    )
    .first();
  if (!tableCheck) {
    await db.prepare(USER_QUESTION_POINT_LOGS_TABLE_SQL).run();
    await db
      .prepare(
        `INSERT OR IGNORE INTO user_question_point_logs (
           user_key, question_id, initial_awarded_at, initial_is_correct, initial_points
         )
         SELECT user_key, question_id, MIN(created_at), MAX(is_correct), 0
         FROM submissions
         GROUP BY user_key, question_id`
      )
      .run();
  }
}

async function migrateUserRanksColumnsIfNeeded(db) {
  const pragmaRes = await db.prepare("PRAGMA table_info(user_ranks)").all();
  const existingCols = new Set((pragmaRes?.results || []).map((col) => col.name));
  if (!existingCols.has("start_day")) {
    await db.prepare("ALTER TABLE user_ranks ADD COLUMN start_day INTEGER").run();
  }
  if (!existingCols.has("study_start_date")) {
    await db.prepare("ALTER TABLE user_ranks ADD COLUMN study_start_date TEXT").run();
  }
}

async function migrateUserProfilesColumnsIfNeeded(db) {
  const pragmaRes = await db.prepare("PRAGMA table_info(user_profiles)").all();
  const existingCols = new Set((pragmaRes?.results || []).map((col) => col.name));
  if (!existingCols.has("ad_mode_enabled")) {
    await db
      .prepare("ALTER TABLE user_profiles ADD COLUMN ad_mode_enabled INTEGER NOT NULL DEFAULT 0")
      .run();
  }
  if (!existingCols.has("study_start_date")) {
    await db
      .prepare("ALTER TABLE user_profiles ADD COLUMN study_start_date TEXT")
      .run();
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
  const addedHasStudyInfo = !existingCols.has("has_study_info");
  if (addedHasStudyInfo) {
    migrations.push(
      db.prepare("ALTER TABLE questions ADD COLUMN has_study_info INTEGER NOT NULL DEFAULT 0")
    );
  }
  const addedIsComment = !existingCols.has("is_comment");
  if (addedIsComment) {
    migrations.push(
      db.prepare("ALTER TABLE questions ADD COLUMN is_comment INTEGER NOT NULL DEFAULT 0")
    );
  }
  if (!existingCols.has("version_no")) {
    migrations.push(
      db.prepare("ALTER TABLE questions ADD COLUMN version_no INTEGER NOT NULL DEFAULT 1")
    );
  }

  if (migrations.length > 0) {
    await db.batch(migrations);
  }
  if (addedHasStudyInfo) {
    await db
      .prepare(
        "UPDATE questions SET has_study_info = CASE WHEN TRIM(COALESCE(study_info, '')) != '' THEN 1 ELSE 0 END"
      )
      .run();
  }
  if (addedIsComment) {
    await db
      .prepare(
        `UPDATE questions
         SET is_comment = CASE
           WHEN EXISTS (SELECT 1 FROM question_comments qc WHERE qc.question_id = questions.id) THEN 1
           ELSE 0
         END`
      )
      .run();
  }
  await db.prepare(QUESTIONS_CATEGORY_INDEX_SQL).run();
  await db.prepare(QUESTIONS_HAS_STUDY_INFO_INDEX_SQL).run();
  await db.prepare(QUESTIONS_IS_COMMENT_INDEX_SQL).run();
  await db.prepare(QUESTIONS_VERSION_NO_INDEX_SQL).run();
}

async function migrateGlossaryColumnsIfNeeded(db) {
  const pragmaRes = await db.prepare("PRAGMA table_info(glossary_terms)").all();
  const existingCols = new Set((pragmaRes?.results || []).map((col) => col.name));

  const addedHasGlossaryDesc = !existingCols.has("has_glossary_desc");
  const migrations = [];
  if (addedHasGlossaryDesc) {
    migrations.push(
      db.prepare("ALTER TABLE glossary_terms ADD COLUMN has_glossary_desc INTEGER NOT NULL DEFAULT 0")
    );
  }
  if (!existingCols.has("version_no")) {
    migrations.push(
      db.prepare("ALTER TABLE glossary_terms ADD COLUMN version_no INTEGER NOT NULL DEFAULT 1")
    );
  }

  if (migrations.length > 0) {
    await db.batch(migrations);
  }
  if (addedHasGlossaryDesc) {
    await db
      .prepare(
        "UPDATE glossary_terms SET has_glossary_desc = CASE WHEN TRIM(COALESCE(summary, '')) != '' AND TRIM(COALESCE(meaning, '')) != '' THEN 1 ELSE 0 END"
      )
      .run();
  }
  await db.prepare(GLOSSARY_TERMS_INDEX_SQL).run();
  await db.prepare(GLOSSARY_TERMS_HAS_DESC_INDEX_SQL).run();
  await db.prepare(GLOSSARY_TERMS_VERSION_NO_INDEX_SQL).run();
}

async function getMaxTableVersionNo(db, tableName) {
  const safeTable = tableName === "glossary_terms" ? "glossary_terms" : "questions";
  try {
    const row = await db
      .prepare(`SELECT COALESCE(MAX(version_no), 0) AS max_ver FROM ${safeTable}`)
      .first();
    const val = Number(row?.max_ver ?? 0);
    return Number.isFinite(val) && val >= 0 ? Math.trunc(val) : 0;
  } catch {
    return 0;
  }
}

async function migrateSubmissionsColumnsIfNeeded(db) {
  const pragmaRes = await db.prepare("PRAGMA table_info(submissions)").all();
  const existingCols = new Set((pragmaRes?.results || []).map((col) => col.name));
  if (!existingCols.has("quiz_day")) {
    await db.prepare("ALTER TABLE submissions ADD COLUMN quiz_day INTEGER").run();
  }
  if (!existingCols.has("category")) {
    await db
      .prepare("ALTER TABLE submissions ADD COLUMN category TEXT NOT NULL DEFAULT 'essential'")
      .run();
    await db
      .prepare(
        `UPDATE submissions
         SET category = COALESCE(
           (SELECT q.category FROM questions q WHERE q.id = submissions.question_id LIMIT 1),
           'essential'
         )
         WHERE EXISTS (
           SELECT 1 FROM questions q
           WHERE q.id = submissions.question_id
             AND q.category <> 'essential'
         )`
      )
      .run();
  }
  await db.prepare(SUBMISSIONS_USER_CATEGORY_DAY_INDEX_SQL).run();
}

async function migrateAiAutoConfigColumnsIfNeeded(db) {
  try {
    const pragmaRes = await db.prepare("PRAGMA table_info(ai_auto_config)").all();
    const cols = new Set((pragmaRes?.results || []).map((c) => c.name));
    if (!cols.has("interval_minutes")) {
      await db.prepare("ALTER TABLE ai_auto_config ADD COLUMN interval_minutes INTEGER NOT NULL DEFAULT 360").run();
      await db.prepare("UPDATE ai_auto_config SET interval_minutes = interval_hours * 60 WHERE interval_minutes IS NULL OR interval_minutes = 360").run();
    }
    if (!cols.has("model")) {
      await db.prepare("ALTER TABLE ai_auto_config ADD COLUMN model TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite'").run();
    }
  } catch {
    // ignore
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
        db.prepare(QUESTIONS_UPDATED_AT_INDEX_SQL),
        db.prepare(SUBMISSIONS_TABLE_SQL),
        db.prepare(SUBMISSIONS_INDEX_SQL),
        db.prepare(SUBMISSIONS_USER_INDEX_SQL),
        db.prepare(SUBMISSIONS_USER_DAY_INDEX_SQL),
        db.prepare(SUBMISSIONS_USER_CREATED_INDEX_SQL),
        db.prepare(QUESTION_REACTIONS_TABLE_SQL),
        db.prepare(QUESTION_REACTIONS_INDEX_SQL),
        db.prepare(AI_AUTO_CONFIG_TABLE_SQL),
        db.prepare(STUDY_INFO_AUTO_CONFIG_TABLE_SQL),
        db.prepare(GLOSSARY_AUTO_CONFIG_TABLE_SQL),
        db.prepare(ANONYMOUS_CLEANUP_AUTO_CONFIG_TABLE_SQL),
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
        db.prepare(USER_CATEGORY_HIT_MISS_TABLE_SQL),
        db.prepare(PLAY_TESTER_REGISTRATIONS_TABLE_SQL),
        db.prepare(PLAY_TESTER_REGISTRATIONS_INDEX_SQL),
        db.prepare(IAP_PRODUCTS_TABLE_SQL),
        db.prepare(IAP_PRODUCTS_INDEX_SQL),
        db.prepare(IAP_PRODUCT_RULES_TABLE_SQL),
        db.prepare(USER_USAGE_QUOTAS_TABLE_SQL),
        db.prepare(USER_USAGE_QUOTA_LOGS_TABLE_SQL),
        db.prepare(USER_USAGE_QUOTA_LOGS_PURCHASE_TOKEN_INDEX_SQL),
        db.prepare(USER_USAGE_QUOTA_LOGS_IDEMPOTENCY_INDEX_SQL),
        db.prepare(USER_USAGE_QUOTA_LOGS_USER_CREATED_INDEX_SQL),
        db.prepare(IAP_PURCHASES_TABLE_SQL),
        db.prepare(IAP_PURCHASES_INDEX_SQL),
        db.prepare(IAP_PURCHASES_TOKEN_INDEX_SQL),
        db.prepare(IAP_PURCHASES_ORDER_ID_INDEX_SQL),
        db.prepare(IAP_PURCHASES_BACKFILL_SQL),
        db.prepare(USER_SUBSCRIPTIONS_TABLE_SQL),
        db.prepare(USER_SUBSCRIPTIONS_USER_INDEX_SQL),
        db.prepare(USER_SUBSCRIPTIONS_TOKEN_INDEX_SQL),
        db.prepare(USER_SUBSCRIPTIONS_BACKFILL_SQL),
        db.prepare("DROP TABLE IF EXISTS iap_pending_purchases"),
        db.prepare(USER_FCM_TOKENS_TABLE_SQL),
        db.prepare(USER_FCM_TOKENS_USER_INDEX_SQL),
        db.prepare(FCM_REMINDER_LOGS_TABLE_SQL),
        db.prepare(FCM_REMINDER_LOGS_DATE_INDEX_SQL),
        db.prepare(FCM_REMINDER_CONFIG_TABLE_SQL),
        db.prepare(AD_MODE_CONFIG_TABLE_SQL),
        db.prepare(GLOSSARY_TERMS_TABLE_SQL),
        db.prepare(GLOSSARY_TERMS_INDEX_SQL),
        db.prepare(GLOSSARY_TERMS_UPDATED_AT_INDEX_SQL),
        db.prepare(APP_VERSIONS_TABLE_SQL),
        db.prepare(APP_VERSIONS_CURRENT_INDEX_SQL),
        db.prepare(APP_VERSIONS_CREATED_INDEX_SQL),
      ]);
      await migrateUserQuestionPointLogsIfNeeded(db);
      await migrateQuestionsColumnsIfNeeded(db);
      await migrateGlossaryColumnsIfNeeded(db);
      await migrateSubmissionsColumnsIfNeeded(db);
      await migrateUserDailyProgressColumnsIfNeeded(db);
      await migrateUserRanksColumnsIfNeeded(db);
      await migrateUserProfilesColumnsIfNeeded(db);
      await migrateAiAutoConfigColumnsIfNeeded(db);
      await migrateAutoConfigModelsIfNeeded(db);
      await seedGlossaryTermsIfEmpty(db);
      await seedAppVersionIfEmpty(db);
    })().catch((err) => {
      schemaInitPromise = null;
      throw err;
    });
  }

  await schemaInitPromise;
}

async function migrateAutoConfigModelsIfNeeded(db) {
  const retiredList = Array.from(DEPRECATED_AI_MODELS)
    .map((m) => `'${m}'`)
    .join(", ");
  for (const table of ["ai_auto_config", "study_info_auto_config", "glossary_auto_config"]) {
    try {
      await db
        .prepare(
          `UPDATE ${table}
           SET model = ?1
           WHERE model IS NULL OR TRIM(model) = '' OR LOWER(TRIM(model)) IN (${retiredList})`
        )
        .bind(DEFAULT_AI_MODEL)
        .run();
    } catch {
      // ignore if table lacks model column yet
    }
  }
}

export async function seedQuestionsToDb(db, questions, options = {}) {
  await ensureQuestionsSchema(db, { force: true });
  const baseVersionNo = (await getMaxTableVersionNo(db, "questions")) + 1;

  const upsertSql = `
    INSERT INTO questions (id, no, category, author_key, level, topic, q, options, answer, explain, study_info, has_study_info, version_no, updated_at)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, datetime('now'))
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
      has_study_info = CASE
        WHEN excluded.study_info != '' THEN 1
        ELSE questions.has_study_info
      END,
      version_no = excluded.version_no,
      updated_at = datetime('now')
  `;

  const statements = questions.map((item, idx) => {
    const studyInfo = String(item.studyInfo ?? item.study_info ?? "").trim();
    const hasStudyInfo = studyInfo !== "" ? 1 : 0;
    return db
      .prepare(upsertSql)
      .bind(
        item.id,
        item.no,
        normalizeQuestionCategory(item.category),
        String(item.authorKey ?? "admin"),
        String(item.level ?? ""),
        String(item.topic ?? ""),
        String(item.q ?? ""),
        JSON.stringify(Array.isArray(item.options) ? item.options : []),
        Number(item.answer ?? 0),
        String(item.explain ?? ""),
        studyInfo,
        hasStudyInfo,
        baseVersionNo + idx
      );
  });

  if (statements.length > 0) {
    await db.batch(statements);
  }

  try {
    const allTerms = [];
    for (const item of questions) {
      const extracted = extractGlossaryTermsFromQuestion(item);
      for (const t of extracted) {
        allTerms.push(t);
      }
    }
    if (allTerms.length > 0) {
      const reg = await registerGlossaryTermNamesInDb(db, allTerms, {
        source: "extracted",
        existingNormalizedSet: options?.existingGlossaryNormalizedSet || null,
      });
      if (reg.insertedCount > 0 && typeof options?.onGlossaryInserted === "function") {
        await options.onGlossaryInserted(reg);
      }
    }
  } catch (err) {
    console.warn("seedQuestions glossary term extraction warning:", err);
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

const COMMENT_FLAG_IN_BATCH = 80;

export async function getQuestionCommentFlagsFromDb(db, questionIds = []) {
  await ensureQuestionsSchema(db);
  const uniqueIds = [];
  const seen = new Set();
  for (const rawId of Array.isArray(questionIds) ? questionIds : []) {
    const qId = String(rawId ?? "").trim();
    if (!qId || seen.has(qId)) continue;
    seen.add(qId);
    uniqueIds.push(qId);
  }

  const flagMap = new Map();
  if (!db || uniqueIds.length === 0) {
    return flagMap;
  }

  for (const qId of uniqueIds) {
    flagMap.set(qId, false);
  }

  for (let i = 0; i < uniqueIds.length; i += COMMENT_FLAG_IN_BATCH) {
    const chunk = uniqueIds.slice(i, i + COMMENT_FLAG_IN_BATCH);
    const placeholders = chunk.map((_, idx) => `?${idx + 1}`).join(", ");
    const res = await db
      .prepare(
        `SELECT id, is_comment
         FROM questions
         WHERE id IN (${placeholders})`
      )
      .bind(...chunk)
      .all();

    for (const row of res?.results || []) {
      const qId = String(row.id ?? "").trim();
      if (qId) {
        flagMap.set(qId, Boolean(row.is_comment));
      }
    }
  }

  return flagMap;
}

async function syncQuestionsIsCommentInDb(db, questionIds = []) {
  const uniqueIds = [];
  const seen = new Set();
  for (const rawId of Array.isArray(questionIds) ? questionIds : []) {
    const qId = String(rawId ?? "").trim();
    if (!qId || seen.has(qId)) continue;
    seen.add(qId);
    uniqueIds.push(qId);
  }
  if (!db || uniqueIds.length === 0) return;

  for (let i = 0; i < uniqueIds.length; i += COMMENT_FLAG_IN_BATCH) {
    const chunk = uniqueIds.slice(i, i + COMMENT_FLAG_IN_BATCH);
    const placeholders = chunk.map((_, idx) => `?${idx + 1}`).join(", ");
    await db
      .prepare(
        `UPDATE questions
         SET is_comment = CASE
               WHEN EXISTS (
                 SELECT 1 FROM question_comments qc WHERE qc.question_id = questions.id
               ) THEN 1
               ELSE 0
             END,
             version_no = COALESCE((SELECT MAX(version_no) FROM questions), 0) + 1,
             updated_at = datetime('now')
         WHERE id IN (${placeholders})`
      )
      .bind(...chunk)
      .run();
  }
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
    "SELECT id, no, category, author_key, level, topic, q, options, answer, explain, study_info, is_comment, version_no, updated_at FROM questions";
  const conditions = [];
  const bindings = [];

  if (category === "essential" || category === "practice" || category === "anyone") {
    bindings.push(category);
    conditions.push(`category = ?${bindings.length}`);
  }

  const rawSinceVersion = options.sinceVersion ?? options.since_version ?? options.sinceVersionNo;
  if (rawSinceVersion !== undefined && rawSinceVersion !== null && String(rawSinceVersion).trim() !== "") {
    const parsedVersion = Number(rawSinceVersion);
    if (Number.isInteger(parsedVersion) && parsedVersion >= 0) {
      bindings.push(parsedVersion);
      conditions.push(`version_no > ?${bindings.length}`);
    }
  }

  const sinceParam = options.since || options.modifiedAfter || options.sinceUpdatedAt;
  const normalizedSince = normalizeSqliteUtcDateTime(sinceParam);
  if (normalizedSince) {
    bindings.push(normalizedSince);
    conditions.push(`updated_at >= ?${bindings.length}`);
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

  const questionRows = qRes?.results || [];

  return questionRows.map((row) => {
    let parsedOptions = [];
    try {
      const val = JSON.parse(row.options);
      parsedOptions = Array.isArray(val) ? val : [];
    } catch {
      parsedOptions = [];
    }
    const normalizedCategory = normalizeQuestionCategory(row.category);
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
      versionNo: Number(row.version_no ?? 1),
      updatedAt: row.updated_at || null,
      feedback,
      favoriteCount,
      isComment: Boolean(row.is_comment),
    };
  });
}

export async function getQuestionByIdFromDb(db, id) {
  await ensureQuestionsSchema(db);
  const trimmedId = String(id ?? "").trim();
  if (!trimmedId) return null;

  const row = await db
    .prepare(
      "SELECT id, no, category, author_key, level, topic, q, options, answer, explain, study_info, is_comment, version_no, updated_at FROM questions WHERE id = ?1 LIMIT 1"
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
  const normalizedCategory = normalizeQuestionCategory(row.category);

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
    versionNo: Number(row.version_no ?? 1),
    updatedAt: row.updated_at || null,
    isComment: Boolean(row.is_comment),
  };
}

export async function getQuestionsMissingStudyInfoFromDb(db, limit = 10) {
  await ensureQuestionsSchema(db);
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 20);
  const res = await db
    .prepare(
      `SELECT id, no, category, author_key, level, topic, q, options, answer, explain, study_info, is_comment, version_no
       FROM questions
       WHERE has_study_info = 0
       ORDER BY no ASC, id ASC
       LIMIT ?1`
    )
    .bind(safeLimit)
    .all();

  const rows = res?.results || [];

  return rows.map((row) => {
    let parsedOptions = [];
    try {
      const val = JSON.parse(row.options);
      parsedOptions = Array.isArray(val) ? val : [];
    } catch {
      parsedOptions = [];
    }
    const normalizedCategory = normalizeQuestionCategory(row.category);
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
      versionNo: Number(row.version_no ?? 1),
      isComment: Boolean(row.is_comment),
    };
  });
}

function mapQuestionDeltaRow(row) {
  let parsedOptions = [];
  try {
    const val = JSON.parse(row.options);
    parsedOptions = Array.isArray(val) ? val : [];
  } catch {
    parsedOptions = [];
  }
  const normalizedCategory = normalizeQuestionCategory(row.category);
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
    versionNo: Number(row.version_no ?? 1),
    updatedAt: row.updated_at || null,
    isComment: Boolean(row.is_comment),
  };
}

export async function getQuestionsSinceVersionFromDb(db, sinceVersionNo) {
  await ensureQuestionsSchema(db);
  const parsed = Number(sinceVersionNo);
  if (!Number.isInteger(parsed) || parsed < 0) return [];

  const res = await db
    .prepare(
      `SELECT id, no, category, author_key, level, topic, q, options, answer, explain, study_info, is_comment, version_no, updated_at
       FROM questions
       WHERE version_no > ?1
       ORDER BY version_no ASC, no ASC, id ASC`
    )
    .bind(parsed)
    .all();

  return (res?.results || []).map(mapQuestionDeltaRow);
}

export async function getQuestionsUpdatedSinceFromDb(db, sinceUpdatedAt) {
  await ensureQuestionsSchema(db);
  const normalizedSince = normalizeSqliteUtcDateTime(sinceUpdatedAt);
  if (!normalizedSince) return [];

  const res = await db
    .prepare(
      `SELECT id, no, category, author_key, level, topic, q, options, answer, explain, study_info, is_comment, version_no, updated_at
       FROM questions
       WHERE updated_at >= ?1
       ORDER BY no ASC, id ASC`
    )
    .bind(normalizedSince)
    .all();

  return (res?.results || []).map(mapQuestionDeltaRow);
}

export async function getExistingQuestionIdsSubsetFromDb(db, ids = []) {
  await ensureQuestionsSchema(db);
  const uniqueIds = [...new Set((Array.isArray(ids) ? ids : []).map((id) => String(id ?? "").trim()).filter(Boolean))].slice(0, 100);
  if (uniqueIds.length === 0) return new Set();
  const placeholders = uniqueIds.map((_, idx) => `?${idx + 1}`).join(", ");
  const res = await db
    .prepare(`SELECT id FROM questions WHERE id IN (${placeholders})`)
    .bind(...uniqueIds)
    .all();
  return new Set((res?.results || []).map((r) => String(r.id)));
}

export async function updateQuestionStudyInfoBatchInDb(db, entries, options = {}) {
  await ensureQuestionsSchema(db);
  const validEntries = (Array.isArray(entries) ? entries : [])
    .map((entry) => ({
      id: String(entry?.id ?? "").trim(),
      studyInfo: String(entry?.studyInfo ?? "").trim(),
      terms: Array.isArray(entry?.terms) ? entry.terms : [],
    }))
    .filter((entry) => entry.id && entry.studyInfo);

  if (validEntries.length === 0) return 0;

  const baseVersionNo = (await getMaxTableVersionNo(db, "questions")) + 1;
  const statements = validEntries.map((entry, idx) => {
    const hasStudyInfo = entry.studyInfo !== "" ? 1 : 0;
    return db
      .prepare(
        "UPDATE questions SET study_info = ?1, has_study_info = ?2, version_no = ?3, updated_at = datetime('now') WHERE id = ?4"
      )
      .bind(entry.studyInfo, hasStudyInfo, baseVersionNo + idx, entry.id);
  });

  const BATCH_SIZE = 50;
  for (let i = 0; i < statements.length; i += BATCH_SIZE) {
    await db.batch(statements.slice(i, i + BATCH_SIZE));
  }

  try {
    const extractedTerms = [];
    for (const entry of validEntries) {
      const terms = extractGlossaryTermsFromText(entry.studyInfo, {
        explicitTerms: entry.terms,
      });
      for (const t of terms) {
        extractedTerms.push(t);
      }
    }
    if (extractedTerms.length > 0) {
      const reg = await registerGlossaryTermNamesInDb(db, extractedTerms, {
        source: "extracted",
        existingNormalizedSet: options?.existingGlossaryNormalizedSet || null,
      });
      if (reg.insertedCount > 0 && typeof options?.onGlossaryInserted === "function") {
        await options.onGlossaryInserted(reg);
      }
    }
  } catch (err) {
    console.warn("updateQuestionStudyInfoBatch glossary term extraction warning:", err);
  }

  return validEntries.length;
}

export async function insertQuestionToDb(db, input, options = {}) {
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

  const category = normalizeQuestionCategory(input.category);
  const authorKey = String(input.authorKey ?? (category === "anyone" ? "anonymous" : "admin")).trim() || "admin";
  const studyInfo = String(input.studyInfo ?? input.study_info ?? "").trim();
  const hasStudyInfo = studyInfo !== "" ? 1 : 0;
  const nextVersionNo = (await getMaxTableVersionNo(db, "questions")) + 1;

  await db
    .prepare(
      `INSERT INTO questions (id, no, category, author_key, level, topic, q, options, answer, explain, study_info, has_study_info, version_no, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, datetime('now'), datetime('now'))`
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
      studyInfo,
      hasStudyInfo,
      nextVersionNo
    )
    .run();

  const countRow = await db.prepare("SELECT COUNT(*) AS count FROM questions").first();

  let registeredGlossaryTerms = [];
  let newlyRegisteredGlossaryCount = 0;
  try {
    const extracted = extractGlossaryTermsFromQuestion({
      topic: input.topic,
      q: input.q,
      options: input.options,
      explain: input.explain,
      studyInfo,
      terms: input.terms ?? input.glossaryTerms,
    });
    if (extracted.length > 0) {
      const reg = await registerGlossaryTermNamesInDb(db, extracted, {
        source: "extracted",
        existingNormalizedSet: options?.existingGlossaryNormalizedSet || null,
      });
      registeredGlossaryTerms = reg.terms;
      newlyRegisteredGlossaryCount = reg.insertedCount;
    }
  } catch (err) {
    console.warn("insertQuestion glossary term extraction warning:", err);
  }

  return {
    total: Number(countRow?.count ?? 0),
    registeredTerms: registeredGlossaryTerms,
    newlyRegisteredTermsCount: newlyRegisteredGlossaryCount,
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
      versionNo: nextVersionNo,
      isComment: false,
    },
  };
}

export async function updateQuestionInDb(db, id, patch, options = {}) {
  await ensureQuestionsSchema(db);

  const existing = await db
    .prepare(
      "SELECT id, no, category, author_key, level, topic, q, options, answer, explain, study_info, is_comment FROM questions WHERE id = ?1"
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

  const existingCategory = normalizeQuestionCategory(existing.category);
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

  const nextVersionNo = (await getMaxTableVersionNo(db, "questions")) + 1;

  await db
    .prepare(
      `UPDATE questions
       SET no = ?1, category = ?2, author_key = ?3, level = ?4, topic = ?5, q = ?6, options = ?7, answer = ?8, explain = ?9, study_info = ?10, has_study_info = ?11, version_no = ?12, updated_at = datetime('now')
       WHERE id = ?13`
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
      nextStudyInfo !== "" ? 1 : 0,
      nextVersionNo,
      id
    )
    .run();

  if (nextCategory !== existingCategory) {
    await db
      .prepare(
        "UPDATE submissions SET category = ?1 WHERE question_id = ?2 AND category <> ?1"
      )
      .bind(nextCategory, id)
      .run();
  }

  try {
    const extracted = extractGlossaryTermsFromQuestion({
      topic: nextTopic,
      q: nextQ,
      options: nextOptions,
      explain: nextExplain,
      studyInfo: nextStudyInfo,
      terms: patch.terms ?? patch.glossaryTerms,
    });
    if (extracted.length > 0) {
      const reg = await registerGlossaryTermNamesInDb(db, extracted, {
        source: "extracted",
        existingNormalizedSet: options?.existingGlossaryNormalizedSet || null,
      });
      if (reg.insertedCount > 0 && typeof options?.onGlossaryInserted === "function") {
        await options.onGlossaryInserted(reg);
      }
    }
  } catch (err) {
    console.warn("updateQuestion glossary term extraction warning:", err);
  }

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
    versionNo: nextVersionNo,
    isComment: Boolean(existing.is_comment),
  };
}

export async function resetQuestionsInDb(db, defaultQuestions, options = {}) {
  const { reseed = true } = options;
  await ensureQuestionsSchema(db, { force: true });

  const [beforeRow, prevMaxVersion] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS count FROM questions").first(),
    getMaxTableVersionNo(db, "questions"),
  ]);
  const deletedCount = Number(beforeRow?.count ?? 0);
  const baseVersionNo = prevMaxVersion + 1;

  const statements = [db.prepare("DELETE FROM questions")];

  if (reseed && Array.isArray(defaultQuestions) && defaultQuestions.length > 0) {
    const insertSql = `
      INSERT INTO questions (id, no, category, author_key, level, topic, q, options, answer, explain, study_info, has_study_info, version_no, created_at, updated_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, datetime('now'), datetime('now'))
    `;
    defaultQuestions.forEach((item, idx) => {
      const studyInfo = String(item.studyInfo ?? item.study_info ?? "").trim();
      const hasStudyInfo = studyInfo !== "" ? 1 : 0;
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
            studyInfo,
            hasStudyInfo,
            baseVersionNo + idx
          )
      );
    });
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

export function resolveOptionIndex(options, rawSelectedOption) {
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
  const categoryCounts = { essential: 0, practice: 0, anyone: 0 };

  const enrichedQuestions = questions.map((q) => {
    const qCat = normalizeQuestionCategory(q.category);
    categoryCounts[qCat] += 1;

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

  let currentCategory = normalizeQuestionCategory(qRow.category);
  let promoted = false;

  if (currentCategory === "anyone" && likes >= 100) {
    await db
      .prepare(
        "UPDATE questions SET category = 'essential', version_no = COALESCE((SELECT MAX(version_no) FROM questions), 0) + 1, updated_at = datetime('now') WHERE id = ?1 AND category = 'anyone'"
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
  const baseVersionNo = targets.length > 0 ? (await getMaxTableVersionNo(db, "questions")) + 1 : 0;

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
           SET options = ?1, answer = ?2, explain = ?3, version_no = ?4, updated_at = datetime('now')
           WHERE id = ?5`
        )
        .bind(JSON.stringify(newOptions), newAnswer, nextExplain, baseVersionNo + i, row.id)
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
  const category = normalizeQuestionCategory(row?.category);
  const intervalMinutes = Math.max(5, Number(row?.interval_minutes ?? (Number(row?.interval_hours ?? 6) * 60)));
  const model = normalizeAiModel(row?.model, DEFAULT_AI_MODEL);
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
  const selectSql = `SELECT id, enabled, interval_hours, interval_minutes, count, category, topic, level, model,
              last_run_at, next_run_at, last_status, last_generated_count, last_error,
              updated_by, updated_at
       FROM ai_auto_config WHERE id = 1`;
  let row = await db.prepare(selectSql).first();
  if (!row) {
    await db.prepare("INSERT OR IGNORE INTO ai_auto_config (id) VALUES (1)").run();
    row = await db.prepare(selectSql).first();
  }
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
    if (!Number.isInteger(parsed) || parsed < 5 || parsed > 10080) {
      const err = new Error("intervalMinutes는 5 이상 10080 이하의 정수(분 단위)여야 합니다.");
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
    if (normalized !== "essential" && normalized !== "practice" && normalized !== "anyone") {
      const err = new Error(
        "category는 essential(일일 문제), practice(연습 문제) 또는 anyone(누구나 문제) 이어야 합니다."
      );
      err.status = 400;
      throw err;
    }
    nextCategory = normalized;
  }

  const nextTopic =
    patch.topic !== undefined ? String(patch.topic ?? "").trim() : current.topic;
  const nextLevel =
    patch.level !== undefined ? String(patch.level ?? "").trim() : current.level;

  let nextModel = normalizeAiModel(current.model, DEFAULT_AI_MODEL);
  if (patch.model !== undefined) {
    const rawModel = String(patch.model ?? "").trim();
    if (!rawModel) {
      const err = new Error("model(AI 모델) 값은 비어 있을 수 없습니다.");
      err.status = 400;
      throw err;
    }
    nextModel = normalizeAiModel(rawModel, DEFAULT_AI_MODEL);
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
  const intervalMinutes = Math.max(5, Number(row?.interval_minutes ?? (Number(row?.interval_hours ?? 6) * 60)));
  const batchSize = Number(row?.batch_size ?? 5);
  const model = normalizeAiModel(row?.model, DEFAULT_AI_MODEL);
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
         SUM(1 - has_study_info) AS missing_count,
         SUM(has_study_info) AS filled_count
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
  const selectSql = `SELECT id, enabled, interval_hours, interval_minutes, batch_size, model,
              last_run_at, next_run_at, last_status, last_updated_count, last_error,
              updated_by, updated_at
       FROM study_info_auto_config WHERE id = 1`;
  let row = await db.prepare(selectSql).first();
  if (!row) {
    await db.prepare("INSERT OR IGNORE INTO study_info_auto_config (id) VALUES (1)").run();
    row = await db.prepare(selectSql).first();
  }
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
    if (!Number.isInteger(parsed) || parsed < 5 || parsed > 10080) {
      const err = new Error("intervalMinutes는 5 이상 10080 이하의 정수(분 단위)여야 합니다.");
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

  let nextModel = normalizeAiModel(current.model, DEFAULT_AI_MODEL);
  if (patch.model !== undefined) {
    const rawModel = String(patch.model ?? "").trim();
    if (!rawModel) {
      const err = new Error("model(AI 모델) 값은 비어 있을 수 없습니다.");
      err.status = 400;
      throw err;
    }
    nextModel = normalizeAiModel(rawModel, DEFAULT_AI_MODEL);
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

function formatGlossaryAutoConfigRow(row) {
  const intervalMinutes = Math.max(5, Number(row?.interval_minutes ?? Number(row?.interval_hours ?? 6) * 60));
  const batchSize = Number(row?.batch_size ?? 5);
  const model = normalizeAiModel(row?.model, DEFAULT_AI_MODEL);
  return {
    enabled: Boolean(row?.enabled),
    intervalMinutes,
    intervalHours: Math.max(1, Math.round(intervalMinutes / 60)),
    batchSize,
    count: batchSize,
    model,
    extractFromQuestions: row?.extract_from_questions === undefined ? true : Boolean(row?.extract_from_questions),
    lastRunAt: row?.last_run_at || null,
    nextRunAt: row?.next_run_at || null,
    lastStatus: row?.last_status || "idle",
    lastExtractedCount: Number(row?.last_extracted_count ?? 0),
    lastUpdatedCount: Number(row?.last_updated_count ?? 0),
    lastError: row?.last_error || null,
    updatedBy: row?.updated_by || null,
    updatedAt: row?.updated_at || null,
  };
}

export async function getGlossaryAutoStatsFromDb(db) {
  await ensureQuestionsSchema(db);
  const [termRow, qRow] = await Promise.all([
    db
      .prepare(
        `SELECT
           COUNT(*) AS total_terms,
           SUM(1 - has_glossary_desc) AS missing_count,
           SUM(has_glossary_desc) AS filled_count
         FROM glossary_terms`
      )
      .first(),
    db.prepare("SELECT COUNT(*) AS total_questions FROM questions").first(),
  ]);
  const totalTerms = Number(termRow?.total_terms ?? 0);
  const missingCount = Number(termRow?.missing_count ?? 0);
  const filledCount = Number(termRow?.filled_count ?? 0);
  return {
    totalTerms,
    missingCount,
    filledCount,
    readyCount: filledCount,
    termOnlyCount: missingCount,
    totalQuestions: Number(qRow?.total_questions ?? 0),
  };
}

export async function getGlossaryAutoConfigFromDb(db) {
  await ensureQuestionsSchema(db);
  const selectSql = `SELECT id, enabled, interval_hours, interval_minutes, batch_size, model, extract_from_questions,
              last_run_at, next_run_at, last_status, last_extracted_count, last_updated_count, last_error,
              updated_by, updated_at
       FROM glossary_auto_config WHERE id = 1`;
  let row = await db.prepare(selectSql).first();
  if (!row) {
    await db.prepare("INSERT OR IGNORE INTO glossary_auto_config (id) VALUES (1)").run();
    row = await db.prepare(selectSql).first();
  }
  return formatGlossaryAutoConfigRow(row);
}

export async function updateGlossaryAutoConfigInDb(db, patch, updatedBy = "admin") {
  const current = await getGlossaryAutoConfigFromDb(db);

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
    if (!Number.isInteger(parsed) || parsed < 5 || parsed > 10080) {
      const err = new Error("intervalMinutes는 5 이상 10080 이하의 정수(분 단위)여야 합니다.");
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
    if (!Number.isInteger(parsedBatch) || parsedBatch < 1 || parsedBatch > 50) {
      const err = new Error("batchSize(또는 count)는 1 이상 50 이하의 정수여야 합니다.");
      err.status = 400;
      throw err;
    }
    nextBatchSize = parsedBatch;
  }

  let nextModel = normalizeAiModel(current.model, DEFAULT_AI_MODEL);
  if (patch.model !== undefined) {
    const rawModel = String(patch.model ?? "").trim();
    if (!rawModel) {
      const err = new Error("model(AI 모델) 값은 비어 있을 수 없습니다.");
      err.status = 400;
      throw err;
    }
    nextModel = normalizeAiModel(rawModel, DEFAULT_AI_MODEL);
  }

  let nextExtractFromQuestions = current.extractFromQuestions;
  if (patch.extractFromQuestions !== undefined) {
    if (typeof patch.extractFromQuestions === "boolean") {
      nextExtractFromQuestions = patch.extractFromQuestions;
    } else if (
      patch.extractFromQuestions === 1 ||
      patch.extractFromQuestions === "1" ||
      patch.extractFromQuestions === "true"
    ) {
      nextExtractFromQuestions = true;
    } else if (
      patch.extractFromQuestions === 0 ||
      patch.extractFromQuestions === "0" ||
      patch.extractFromQuestions === "false"
    ) {
      nextExtractFromQuestions = false;
    } else {
      const err = new Error("extractFromQuestions 값은 boolean(true 또는 false)이어야 합니다.");
      err.status = 400;
      throw err;
    }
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
      `UPDATE glossary_auto_config
       SET enabled = ?1,
           interval_hours = ?2,
           interval_minutes = ?3,
           batch_size = ?4,
           model = ?5,
           extract_from_questions = ?6,
           next_run_at = ?7,
           updated_by = ?8,
           updated_at = datetime('now')
       WHERE id = 1`
    )
    .bind(
      nextEnabled ? 1 : 0,
      nextIntervalHours,
      nextIntervalMinutes,
      nextBatchSize,
      nextModel,
      nextExtractFromQuestions ? 1 : 0,
      nextRunAt,
      String(updatedBy || "admin")
    )
    .run();

  return getGlossaryAutoConfigFromDb(db);
}

export async function tryAcquireGlossaryAutoRunLock(db) {
  const current = await getGlossaryAutoConfigFromDb(db);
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
      `UPDATE glossary_auto_config
       SET last_status = 'running', updated_at = datetime('now')
       WHERE id = 1`
    )
    .run();

  return { acquired: true, config: current };
}

export async function recordGlossaryAutoRunResultInDb(db, result) {
  const {
    lastRunAt,
    nextRunAt,
    lastStatus,
    lastExtractedCount = 0,
    lastUpdatedCount = 0,
    lastError = null,
  } = result;

  await db
    .prepare(
      `UPDATE glossary_auto_config
       SET last_run_at = ?1,
           next_run_at = ?2,
           last_status = ?3,
           last_extracted_count = ?4,
           last_updated_count = ?5,
           last_error = ?6,
           updated_at = datetime('now')
       WHERE id = 1`
    )
    .bind(
      lastRunAt,
      nextRunAt,
      lastStatus,
      Number(lastExtractedCount) || 0,
      Number(lastUpdatedCount) || 0,
      lastError ? String(lastError) : null
    )
    .run();

  return getGlossaryAutoConfigFromDb(db);
}

function formatAnonymousCleanupAutoConfigRow(row) {
  const intervalMinutes = Math.max(
    5,
    Number(row?.interval_minutes ?? Number(row?.interval_hours ?? 24) * 60)
  );
  const inactiveDays = Math.min(365, Math.max(1, Number(row?.inactive_days ?? 7)));
  const batchSize = Math.min(200, Math.max(1, Number(row?.batch_size ?? 20)));
  return {
    enabled: row?.enabled === undefined ? true : Boolean(row?.enabled),
    intervalMinutes,
    intervalHours: Math.max(1, Math.round(intervalMinutes / 60)),
    inactiveDays,
    batchSize,
    lastRunAt: row?.last_run_at || null,
    nextRunAt: row?.next_run_at || null,
    lastStatus: row?.last_status || "idle",
    lastScannedCount: Number(row?.last_scanned_count ?? 0),
    lastDeletedCount: Number(row?.last_deleted_count ?? 0),
    lastError: row?.last_error || null,
    updatedBy: row?.updated_by || null,
    updatedAt: row?.updated_at || null,
  };
}

export async function getAnonymousCleanupAutoConfigFromDb(db) {
  await ensureQuestionsSchema(db);
  const selectSql = `SELECT id, enabled, interval_hours, interval_minutes, inactive_days, batch_size,
              last_run_at, next_run_at, last_status, last_scanned_count, last_deleted_count, last_error,
              updated_by, updated_at
       FROM anonymous_cleanup_auto_config WHERE id = 1`;
  let row = await db.prepare(selectSql).first();
  if (!row) {
    await db
      .prepare("INSERT OR IGNORE INTO anonymous_cleanup_auto_config (id) VALUES (1)")
      .run();
    row = await db.prepare(selectSql).first();
  }
  return formatAnonymousCleanupAutoConfigRow(row);
}

export async function updateAnonymousCleanupAutoConfigInDb(db, patch, updatedBy = "admin") {
  const current = await getAnonymousCleanupAutoConfigFromDb(db);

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
    if (!Number.isInteger(parsed) || parsed < 5 || parsed > 10080) {
      const err = new Error("intervalMinutes는 5 이상 10080 이하의 정수(분 단위)여야 합니다.");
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

  let nextInactiveDays = current.inactiveDays;
  if (patch.inactiveDays !== undefined || patch.inactive_days !== undefined) {
    const parsedDays = Number(patch.inactiveDays ?? patch.inactive_days);
    if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 365) {
      const err = new Error("inactiveDays는 1 이상 365 이하의 정수(일 단위)여야 합니다.");
      err.status = 400;
      throw err;
    }
    nextInactiveDays = parsedDays;
  }

  let nextBatchSize = current.batchSize;
  const rawBatch =
    patch.batchSize !== undefined
      ? patch.batchSize
      : patch.batch_size !== undefined
        ? patch.batch_size
        : undefined;
  if (rawBatch !== undefined) {
    const parsedBatch = Number(rawBatch);
    if (!Number.isInteger(parsedBatch) || parsedBatch < 1 || parsedBatch > 200) {
      const err = new Error("batchSize는 1 이상 200 이하의 정수여야 합니다.");
      err.status = 400;
      throw err;
    }
    nextBatchSize = parsedBatch;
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
      `UPDATE anonymous_cleanup_auto_config
       SET enabled = ?1,
           interval_hours = ?2,
           interval_minutes = ?3,
           inactive_days = ?4,
           batch_size = ?5,
           next_run_at = ?6,
           updated_by = ?7,
           updated_at = datetime('now')
       WHERE id = 1`
    )
    .bind(
      nextEnabled ? 1 : 0,
      nextIntervalHours,
      nextIntervalMinutes,
      nextInactiveDays,
      nextBatchSize,
      nextRunAt,
      String(updatedBy || "admin")
    )
    .run();

  return getAnonymousCleanupAutoConfigFromDb(db);
}

export async function tryAcquireAnonymousCleanupAutoRunLock(db) {
  const current = await getAnonymousCleanupAutoConfigFromDb(db);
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
      `UPDATE anonymous_cleanup_auto_config
       SET last_status = 'running', updated_at = datetime('now')
       WHERE id = 1`
    )
    .run();

  return { acquired: true, config: current };
}

export async function recordAnonymousCleanupAutoRunResultInDb(db, result) {
  await ensureQuestionsSchema(db);
  await db
    .prepare("INSERT OR IGNORE INTO anonymous_cleanup_auto_config (id) VALUES (1)")
    .run();

  const {
    lastRunAt,
    nextRunAt,
    lastStatus,
    lastScannedCount = 0,
    lastDeletedCount = 0,
    lastError = null,
  } = result;

  await db
    .prepare(
      `UPDATE anonymous_cleanup_auto_config
       SET last_run_at = ?1,
           next_run_at = ?2,
           last_status = ?3,
           last_scanned_count = ?4,
           last_deleted_count = ?5,
           last_error = ?6,
           updated_at = datetime('now')
       WHERE id = 1`
    )
    .bind(
      lastRunAt,
      nextRunAt,
      lastStatus,
      Number(lastScannedCount) || 0,
      Number(lastDeletedCount) || 0,
      lastError ? String(lastError) : null
    )
    .run();

  return getAnonymousCleanupAutoConfigFromDb(db);
}

function formatFcmReminderConfigRow(row) {
  const reminderHour = Number.isFinite(Number(row?.reminder_hour))
    ? Math.min(23, Math.max(0, Number(row.reminder_hour)))
    : 19;
  return {
    enabled: row?.enabled !== undefined ? Boolean(row.enabled) : true,
    reminderHour,
    updatedBy: row?.updated_by || null,
    updatedAt: row?.updated_at || null,
  };
}

export async function getFcmReminderConfigFromDb(db) {
  await ensureQuestionsSchema(db);
  const selectSql = `SELECT id, enabled, reminder_hour, updated_by, updated_at FROM fcm_reminder_config WHERE id = 1`;
  let row = await db.prepare(selectSql).first();
  if (!row) {
    await db
      .prepare("INSERT OR IGNORE INTO fcm_reminder_config (id, enabled, reminder_hour) VALUES (1, 1, 19)")
      .run();
    row = await db.prepare(selectSql).first();
  }
  return formatFcmReminderConfigRow(row);
}

export async function updateFcmReminderConfigInDb(db, patch, updatedBy = "admin") {
  const current = await getFcmReminderConfigFromDb(db);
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

  let nextReminderHour = current.reminderHour;
  if (patch.reminderHour !== undefined || patch.reminder_hour !== undefined) {
    const rawHour = Number(patch.reminderHour ?? patch.reminder_hour);
    if (!Number.isInteger(rawHour) || rawHour < 0 || rawHour > 23) {
      const err = new Error("reminderHour는 0 이상 23 이하의 정수여야 합니다.");
      err.status = 400;
      throw err;
    }
    nextReminderHour = rawHour;
  }

  await db
    .prepare(
      `UPDATE fcm_reminder_config
       SET enabled = ?1,
           reminder_hour = ?2,
           updated_by = ?3,
           updated_at = datetime('now')
       WHERE id = 1`
    )
    .bind(nextEnabled ? 1 : 0, nextReminderHour, String(updatedBy || "admin"))
    .run();

  return getFcmReminderConfigFromDb(db);
}

function parseAdModeBoolean(value, fieldName) {
  if (typeof value === "boolean") return value;
  if (value === 1 || value === "1" || value === "true") return true;
  if (value === 0 || value === "0" || value === "false") return false;
  const err = new Error(`${fieldName} 값은 boolean(true 또는 false)이어야 합니다.`);
  err.status = 400;
  throw err;
}

function normalizeAdTypesObject(raw) {
  const result = { ...DEFAULT_AD_TYPES };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return result;
  }
  for (const [rawKey, rawVal] of Object.entries(raw)) {
    const key = String(rawKey ?? "").trim().toLowerCase();
    if (!/^[a-z][a-z0-9_]{0,39}$/.test(key)) continue;
    if (typeof rawVal === "boolean") {
      result[key] = rawVal;
    } else if (rawVal === 1 || rawVal === "1" || rawVal === "true") {
      result[key] = true;
    } else if (rawVal === 0 || rawVal === "0" || rawVal === "false") {
      result[key] = false;
    }
  }
  return result;
}

function formatAdModeConfigRow(row) {
  const enabled = Boolean(row?.enabled);
  const testMode = Boolean(row?.test_mode);
  let parsedJson = {};
  if (row?.ad_types_json) {
    try {
      const parsed = JSON.parse(row.ad_types_json);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        parsedJson = parsed;
      }
    } catch {
      parsedJson = {};
    }
  }
  const adTypes = normalizeAdTypesObject(parsedJson);
  const effectiveAdTypes = Object.fromEntries(
    Object.entries(adTypes).map(([key, val]) => [key, enabled && Boolean(val)])
  );
  return {
    enabled,
    testMode,
    adTypes,
    effectiveAdTypes,
    supportedAdTypes: SUPPORTED_AD_TYPES,
    updatedBy: row?.updated_by || null,
    updatedAt: row?.updated_at || null,
  };
}

export async function getAdModeConfigFromDb(db) {
  await ensureQuestionsSchema(db);
  const selectSql = `SELECT id, enabled, test_mode, ad_types_json, updated_by, updated_at FROM ad_mode_config WHERE id = 1`;
  let row = await db.prepare(selectSql).first();
  if (!row) {
    await db
      .prepare(
        "INSERT OR IGNORE INTO ad_mode_config (id, enabled, test_mode, ad_types_json) VALUES (1, 0, 0, ?1)"
      )
      .bind(JSON.stringify(DEFAULT_AD_TYPES))
      .run();
    row = await db.prepare(selectSql).first();
  }
  return formatAdModeConfigRow(row);
}

export async function updateAdModeConfigInDb(db, patch, updatedBy = "admin") {
  const current = await getAdModeConfigFromDb(db);
  let nextEnabled = current.enabled;
  if (patch.enabled !== undefined) {
    nextEnabled = parseAdModeBoolean(patch.enabled, "enabled");
  }

  let nextTestMode = current.testMode;
  if (patch.testMode !== undefined || patch.test_mode !== undefined) {
    nextTestMode = parseAdModeBoolean(patch.testMode ?? patch.test_mode, "testMode");
  }

  const nextAdTypes = { ...current.adTypes };
  const rawAdTypesPatch = patch.adTypes ?? patch.ad_types;
  if (rawAdTypesPatch !== undefined) {
    if (!rawAdTypesPatch || typeof rawAdTypesPatch !== "object" || Array.isArray(rawAdTypesPatch)) {
      const err = new Error("adTypes 값은 객체 형식(예: { banner: true, interstitial: false })이어야 합니다.");
      err.status = 400;
      throw err;
    }
    for (const [rawKey, rawVal] of Object.entries(rawAdTypesPatch)) {
      const key = String(rawKey ?? "").trim().toLowerCase();
      if (!/^[a-z][a-z0-9_]{0,39}$/.test(key)) {
        const err = new Error(`유효하지 않은 광고 유형 키입니다: ${rawKey}`);
        err.status = 400;
        throw err;
      }
      nextAdTypes[key] = parseAdModeBoolean(rawVal, `adTypes.${key}`);
    }
  }

  await db
    .prepare(
      `UPDATE ad_mode_config
       SET enabled = ?1,
           test_mode = ?2,
           ad_types_json = ?3,
           updated_by = ?4,
           updated_at = datetime('now')
       WHERE id = 1`
    )
    .bind(
      nextEnabled ? 1 : 0,
      nextTestMode ? 1 : 0,
      JSON.stringify(nextAdTypes),
      String(updatedBy || "admin")
    )
    .run();

  return getAdModeConfigFromDb(db);
}

export async function getGlossaryTermsMissingDescriptionFromDb(db, limit = 5) {
  await ensureQuestionsSchema(db);
  const safeLimit = Math.min(50, Math.max(1, Math.trunc(Number(limit) || 5)));
  const res = await db
    .prepare(
      `SELECT id, term, term_normalized, category, summary, meaning, easy_explanation,
              auction_point, example, related_terms, source, model, lookup_count, has_glossary_desc, version_no, created_at, updated_at
       FROM glossary_terms
       WHERE has_glossary_desc = 0
       ORDER BY lookup_count DESC, id ASC
       LIMIT ?1`
    )
    .bind(safeLimit)
    .all();
  return (res?.results || []).map(formatGlossaryRow);
}

export async function getGlossaryTermsSinceVersionFromDb(db, sinceVersionNo) {
  await ensureQuestionsSchema(db);
  const parsed = Number(sinceVersionNo);
  if (!Number.isInteger(parsed) || parsed < 0) return [];
  const res = await db
    .prepare(
      `SELECT id, term, term_normalized, category, summary, meaning, easy_explanation,
              auction_point, example, related_terms, source, model, lookup_count, has_glossary_desc, version_no, created_at, updated_at
       FROM glossary_terms
       WHERE version_no > ?1
       ORDER BY version_no ASC, id ASC`
    )
    .bind(parsed)
    .all();
  return (res?.results || []).map(formatGlossaryRow);
}

export async function getGlossaryTermsUpdatedSinceFromDb(db, sinceUpdatedAt) {
  await ensureQuestionsSchema(db);
  const normalizedSince = normalizeSqliteUtcDateTime(sinceUpdatedAt);
  if (!normalizedSince) return [];
  const res = await db
    .prepare(
      `SELECT id, term, term_normalized, category, summary, meaning, easy_explanation,
              auction_point, example, related_terms, source, model, lookup_count, has_glossary_desc, version_no, created_at, updated_at
       FROM glossary_terms
       WHERE updated_at >= ?1
       ORDER BY id ASC`
    )
    .bind(normalizedSince)
    .all();
  return (res?.results || []).map(formatGlossaryRow);
}

export async function getExistingGlossaryIdsSubsetFromDb(db, ids = []) {
  await ensureQuestionsSchema(db);
  const uniqueIds = [
    ...new Set(
      (Array.isArray(ids) ? ids : [])
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0)
    ),
  ].slice(0, 100);
  if (uniqueIds.length === 0) return new Set();
  const placeholders = uniqueIds.map((_, idx) => `?${idx + 1}`).join(", ");
  const res = await db
    .prepare(`SELECT id FROM glossary_terms WHERE id IN (${placeholders})`)
    .bind(...uniqueIds)
    .all();
  return new Set((res?.results || []).map((r) => Number(r.id)));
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

  const qRow = await db
    .prepare("SELECT id, no, category, is_comment FROM questions WHERE id = ?1")
    .bind(trimmedQId)
    .first();
  if (!qRow) {
    const err = new Error("해당 문항을 찾을 수 없습니다.");
    err.status = 404;
    throw err;
  }

  let parentRow = null;
  if (parentId !== null) {
    parentRow = await db
      .prepare("SELECT id, user_key FROM question_comments WHERE id = ?1 AND question_id = ?2")
      .bind(parentId, trimmedQId)
      .first();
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

  if (!Number(qRow.is_comment)) {
    await db
      .prepare(
        "UPDATE questions SET is_comment = 1, version_no = COALESCE((SELECT MAX(version_no) FROM questions), 0) + 1, updated_at = datetime('now') WHERE id = ?1 AND is_comment != 1"
      )
      .bind(trimmedQId)
      .run();
  }

  const newId = res.meta?.last_row_id;
  const created = await db
    .prepare("SELECT id, question_id, user_key, author_name, content, parent_id, created_at FROM question_comments WHERE id = ?1")
    .bind(newId)
    .first();

  const rawCreatedAuthor = created.author_name ? String(created.author_name).trim() : null;
  const resultObj = {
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

  Object.defineProperty(resultObj, "_pushContext", {
    value: {
      questionNo: Number(qRow.no),
      category: normalizeQuestionCategory(qRow.category),
      parentUserKey: parentRow?.user_key ? String(parentRow.user_key) : null,
    },
    enumerable: false,
  });

  return resultObj;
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

  const comment = await db
    .prepare("SELECT id, question_id, user_key FROM question_comments WHERE id = ?1")
    .bind(cId)
    .first();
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

  const questionId = String(comment.question_id ?? "").trim();

  const batchStatements = [
    db.prepare("DELETE FROM question_comments WHERE id = ?1").bind(cId),
    db.prepare("DELETE FROM question_comments WHERE parent_id = ?1").bind(cId),
  ];
  if (questionId) {
    batchStatements.push(
      db
        .prepare(
          `UPDATE questions
           SET is_comment = CASE
                 WHEN EXISTS (
                   SELECT 1 FROM question_comments qc WHERE qc.question_id = ?1
                 ) THEN 1
                 ELSE 0
               END,
               version_no = COALESCE((SELECT MAX(version_no) FROM questions), 0) + 1,
               updated_at = datetime('now')
           WHERE id = ?1`
        )
        .bind(questionId),
      db.prepare("SELECT is_comment FROM questions WHERE id = ?1 LIMIT 1").bind(questionId)
    );
  }

  const batchResults = await db.batch(batchStatements);

  let isComment = false;
  if (questionId) {
    if (Array.isArray(batchResults?.[3]?.results) && batchResults[3].results.length > 0) {
      isComment = Boolean(batchResults[3].results[0]?.is_comment);
    } else {
      const qFlagRow = await db
        .prepare("SELECT is_comment FROM questions WHERE id = ?1 LIMIT 1")
        .bind(questionId)
        .first();
      isComment = Boolean(qFlagRow?.is_comment);
    }
  }

  return { deleted: true, id: cId, questionId, isComment };
}

function mapQuestionRowForGrading(row) {
  if (!row || typeof row !== "object") return null;
  const id = String(row.id ?? "").trim();
  const no = Number(row.no);
  const answer = Number(row.answer);
  let parsedOptions = [];
  if (Array.isArray(row.options)) {
    parsedOptions = row.options;
  } else if (typeof row.options === "string") {
    try {
      const val = JSON.parse(row.options);
      parsedOptions = Array.isArray(val) ? val : [];
    } catch {
      parsedOptions = [];
    }
  }
  if (!id || !Number.isInteger(answer) || parsedOptions.length === 0) {
    return null;
  }
  return {
    id,
    no,
    category: normalizeQuestionCategory(row.category),
    options: parsedOptions,
    answer,
  };
}

export async function gradeQuizSetInDb(
  db,
  { userKey, answers, source = "android", quizDay = null, preloadedQuestions = null }
) {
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

  const byId = new Map();
  const byNo = new Map();
  if (Array.isArray(preloadedQuestions)) {
    for (const row of preloadedQuestions) {
      const qObj = mapQuestionRowForGrading(row);
      if (!qObj) continue;
      byId.set(qObj.id, qObj);
      if (Number.isInteger(qObj.no)) {
        byNo.set(qObj.no, qObj);
      }
    }
  }

  const validatedRawIds = [];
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
    validatedRawIds.push(rawQuestionId);
  }

  const missingIdSet = new Set();
  const missingNoSet = new Set();
  for (const rawId of validatedRawIds) {
    if (resolveQuestionForSubmission(rawId, byId, byNo)) continue;
    missingIdSet.add(rawId);
    const qMatch = rawId.match(/^q[-_]?0*(\d+)$/i);
    if (qMatch) {
      const num = Number(qMatch[1]);
      missingIdSet.add(`q_${num}`);
      if (Number.isInteger(num)) missingNoSet.add(num);
    } else {
      const numMatch = rawId.match(/^0*(\d+)$/);
      if (numMatch) {
        const num = Number(numMatch[1]);
        if (Number.isInteger(num)) missingNoSet.add(num);
      }
    }
  }

  const CHUNK_SIZE = 80;
  if (missingIdSet.size > 0) {
    const missingIds = Array.from(missingIdSet);
    for (let i = 0; i < missingIds.length; i += CHUNK_SIZE) {
      const chunk = missingIds.slice(i, i + CHUNK_SIZE);
      const placeholders = chunk.map((_, idx) => `?${idx + 1}`).join(", ");
      const qRes = await db
        .prepare(
          `SELECT id, no, category, options, answer
           FROM questions
           WHERE id IN (${placeholders})`
        )
        .bind(...chunk)
        .all();
      for (const row of qRes?.results || []) {
        const qObj = mapQuestionRowForGrading(row);
        if (!qObj) continue;
        byId.set(qObj.id, qObj);
        if (Number.isInteger(qObj.no)) {
          byNo.set(qObj.no, qObj);
        }
      }
    }
  }

  const stillMissingNos = new Set();
  for (const rawId of validatedRawIds) {
    if (resolveQuestionForSubmission(rawId, byId, byNo)) continue;
    const qMatch = rawId.match(/^q[-_]?0*(\d+)$/i);
    const numMatch = qMatch || rawId.match(/^0*(\d+)$/);
    if (numMatch) {
      const num = Number(numMatch[1]);
      if (Number.isInteger(num)) stillMissingNos.add(num);
    }
  }

  if (stillMissingNos.size > 0) {
    const missingNos = Array.from(stillMissingNos);
    for (let i = 0; i < missingNos.length; i += CHUNK_SIZE) {
      const chunk = missingNos.slice(i, i + CHUNK_SIZE);
      const placeholders = chunk.map((_, idx) => `?${idx + 1}`).join(", ");
      const qRes = await db
        .prepare(
          `SELECT id, no, category, options, answer
           FROM questions
           WHERE no IN (${placeholders})`
        )
        .bind(...chunk)
        .all();
      for (const row of qRes?.results || []) {
        const qObj = mapQuestionRowForGrading(row);
        if (!qObj) continue;
        byId.set(qObj.id, qObj);
        if (Number.isInteger(qObj.no)) {
          byNo.set(qObj.no, qObj);
        }
      }
    }
  }

  const results = [];
  const insertStatements = [];
  const answeredItems = [];
  let answeredCount = 0;
  let correctCount = 0;

  for (let i = 0; i < answers.length; i += 1) {
    const item = answers[i];
    const rawQuestionId = validatedRawIds[i];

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
      const targetCategory = normalizeQuestionCategory(targetQuestion.category);
      answeredItems.push({
        questionId: targetQuestion.id,
        category: targetCategory,
        isCorrect,
      });
      const optionValueForDb =
        rawSelectedOption || String(options[selectedIndex] ?? selectedIndex);

      insertStatements.push(
        db
          .prepare(
            `INSERT INTO submissions (user_key, question_id, category, selected_option, is_correct, source, quiz_day)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`
          )
          .bind(
            trimmedUser,
            targetQuestion.id,
            targetCategory,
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
    answeredItems,
  };
}

export async function submitSingleQuizAnswerInDb(
  db,
  {
    userKey,
    questionId,
    selectedOption = "",
    selectedIndex = null,
    source = "android",
    quizDay = null,
    preloadedQuestions = null,
  }
) {
  await ensureQuestionsSchema(db);

  const trimmedUser = String(userKey ?? "").trim();
  const rawQuestionId = String(questionId ?? "").trim();
  const rawSelectedOption = String(selectedOption ?? "").trim();
  const hasSelectedIndex =
    selectedIndex !== undefined && selectedIndex !== null && String(selectedIndex).trim() !== "";
  if (!trimmedUser || !rawQuestionId || (!rawSelectedOption && !hasSelectedIndex)) {
    const err = new Error("userKey(또는 로그인 토큰), questionId, selectedOption 값이 필요합니다.");
    err.status = 400;
    throw err;
  }

  const parsedQuizDay = Number(quizDay);
  const normalizedQuizDay =
    quizDay !== null &&
    quizDay !== undefined &&
    String(quizDay).trim() !== "" &&
    Number.isInteger(parsedQuizDay) &&
    parsedQuizDay >= 1 &&
    parsedQuizDay <= 365
      ? parsedQuizDay
      : null;

  const byId = new Map();
  const byNo = new Map();
  if (Array.isArray(preloadedQuestions)) {
    for (const row of preloadedQuestions) {
      const qObj = mapQuestionRowForGrading(row);
      if (!qObj) continue;
      byId.set(qObj.id, qObj);
      if (Number.isInteger(qObj.no)) {
        byNo.set(qObj.no, qObj);
      }
    }
  }

  let targetQuestion = resolveQuestionForSubmission(rawQuestionId, byId, byNo);
  if (!targetQuestion) {
    const candidateIds = new Set([rawQuestionId]);
    let candidateNo = null;
    const qMatch = rawQuestionId.match(/^q[-_]?0*(\d+)$/i);
    if (qMatch) {
      const num = Number(qMatch[1]);
      candidateIds.add(`q_${num}`);
      if (Number.isInteger(num)) candidateNo = num;
    } else {
      const numMatch = rawQuestionId.match(/^0*(\d+)$/);
      if (numMatch) {
        const num = Number(numMatch[1]);
        if (Number.isInteger(num)) candidateNo = num;
      }
    }

    const idList = Array.from(candidateIds);
    const placeholders = idList.map((_, idx) => `?${idx + 1}`).join(", ");
    const byIdRes = await db
      .prepare(
        `SELECT id, no, category, options, answer
         FROM questions
         WHERE id IN (${placeholders})
         LIMIT 5`
      )
      .bind(...idList)
      .all();
    for (const row of byIdRes?.results || []) {
      const qObj = mapQuestionRowForGrading(row);
      if (!qObj) continue;
      byId.set(qObj.id, qObj);
      if (Number.isInteger(qObj.no)) byNo.set(qObj.no, qObj);
    }

    targetQuestion = resolveQuestionForSubmission(rawQuestionId, byId, byNo);
    if (!targetQuestion && candidateNo !== null) {
      const byNoRow = await db
        .prepare(
          `SELECT id, no, category, options, answer
           FROM questions
           WHERE no = ?1
           LIMIT 1`
        )
        .bind(candidateNo)
        .first();
      const qObj = mapQuestionRowForGrading(byNoRow);
      if (qObj) {
        byId.set(qObj.id, qObj);
        if (Number.isInteger(qObj.no)) byNo.set(qObj.no, qObj);
        targetQuestion = resolveQuestionForSubmission(rawQuestionId, byId, byNo);
      }
    }
  }

  if (!targetQuestion) {
    const err = new Error(`존재하지 않는 문항입니다: ${rawQuestionId}`);
    err.status = 404;
    throw err;
  }

  const options = targetQuestion.options;
  const correctIndex = targetQuestion.answer;
  let resolvedSelectedIndex = null;
  if (hasSelectedIndex) {
    const parsedIdx = Number(selectedIndex);
    if (!Number.isInteger(parsedIdx) || parsedIdx < 0 || parsedIdx >= options.length) {
      const err = new Error(`유효하지 않은 selectedIndex입니다 (${targetQuestion.id}).`);
      err.status = 400;
      throw err;
    }
    resolvedSelectedIndex = parsedIdx;
  } else if (rawSelectedOption) {
    const resolvedIdx = resolveOptionIndex(options, rawSelectedOption);
    if (resolvedIdx !== -1) {
      resolvedSelectedIndex = resolvedIdx;
    }
  }

  const isCorrect = resolvedSelectedIndex !== null && resolvedSelectedIndex === correctIndex;
  const optionValueForDb =
    rawSelectedOption || String(options[resolvedSelectedIndex] ?? resolvedSelectedIndex);
  const category = normalizeQuestionCategory(targetQuestion.category);

  const insertRes = await db
    .prepare(
      `INSERT INTO submissions (user_key, question_id, category, selected_option, is_correct, source, quiz_day)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`
    )
    .bind(
      trimmedUser,
      targetQuestion.id,
      category,
      optionValueForDb,
      isCorrect ? 1 : 0,
      source === "web" ? "web" : "android",
      normalizedQuizDay
    )
    .run();

  return {
    submissionId: insertRes.meta?.last_row_id ?? null,
    questionId: targetQuestion.id,
    category,
    selectedIndex: resolvedSelectedIndex,
    correctIndex,
    isCorrect,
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

export const RANK_TIER_BASE_SPAN = 100;
export const RANK_TIER_GROWTH_FACTOR = 1.3;

export const RANK_TIERS = (() => {
  let minPoints = 0;
  return REQUEST_TIER_DEFINITIONS.map(([label, group], index) => {
    const span = Math.round(RANK_TIER_BASE_SPAN * Math.pow(RANK_TIER_GROWTH_FACTOR, index));
    const currentMin = minPoints;
    const isLast = index >= REQUEST_TIER_DEFINITIONS.length - 1;
    const maxPoints = isLast ? null : currentMin + span - 1;
    minPoints += span;
    return {
      key: `lv${index + 1}`,
      label: `Lv${index + 1} ${label}`,
      group,
      minPoints: currentMin,
      maxPoints,
      difficultyProfile: getRequestTierDifficultyProfile(index),
    };
  });
})();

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

export async function getUserSubmissionsFromDb(
  db,
  userKey,
  { day = null, category = null, onlyWrong = false, questionsOptionsMap = null } = {}
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    const err = new Error("Authorization: Bearer <Supabase JWT> 헤더가 필요합니다.");
    err.status = 401;
    throw err;
  }

  let parsedDay = null;
  if (day !== null && day !== undefined && String(day).trim() !== "") {
    const num = Number(day);
    if (!Number.isInteger(num) || num < 1 || num > 365) {
      const err = new Error("day는 1 이상 365 이하의 정수여야 합니다.");
      err.status = 400;
      throw err;
    }
    parsedDay = num;
  }

  let categoryFilter = null;
  if (category !== null && category !== undefined && String(category).trim() !== "") {
    const normalizedCat = normalizeCategoryValue(category);
    if (normalizedCat === undefined) {
      const err = new Error(
        "category 파라미터는 essential(일일 문제), practice(연습 문제), anyone(누구나 문제) 또는 all 이어야 합니다."
      );
      err.status = 400;
      throw err;
    }
    if (normalizedCat === "essential" || normalizedCat === "practice" || normalizedCat === "anyone") {
      categoryFilter = normalizedCat;
    }
  }

  const clauses = ["user_key = ?1"];
  const bindings = [trimmedUser];
  let paramIdx = 2;

  if (categoryFilter) {
    clauses.push(`category = ?${paramIdx}`);
    bindings.push(categoryFilter);
    paramIdx += 1;
  }
  if (parsedDay !== null) {
    clauses.push(`quiz_day = ?${paramIdx}`);
    bindings.push(parsedDay);
    paramIdx += 1;
  }

  const orderBy = parsedDay !== null ? "ORDER BY id DESC" : "ORDER BY quiz_day ASC, id DESC";
  const sql = `SELECT question_id, quiz_day, category, selected_option, is_correct, created_at
    FROM submissions
    WHERE ${clauses.join(" AND ")}
    ${orderBy}`;

  const res = await db.prepare(sql).bind(...bindings).all();

  const seenKeys = new Set();
  const latestRows = [];
  for (const row of res?.results || []) {
    const questionId = String(row.question_id ?? "").trim();
    if (!questionId) continue;

    const rawDay = row.quiz_day;
    const rowDay =
      rawDay === null || rawDay === undefined || rawDay === "" ? null : Number(rawDay);
    const dedupeKey = `${rowDay ?? "none"}:${questionId}`;
    if (seenKeys.has(dedupeKey)) {
      continue;
    }
    seenKeys.add(dedupeKey);

    const isCorrect = Number(row.is_correct ?? 0) === 1;
    if (onlyWrong && isCorrect) {
      continue;
    }

    latestRows.push({
      questionId,
      day: Number.isInteger(rowDay) ? rowDay : null,
      category: normalizeQuestionCategory(row.category),
      selectedOption: String(row.selected_option ?? ""),
      isCorrect,
      submittedAt: String(row.created_at ?? ""),
    });
  }

  const optionsMap =
    questionsOptionsMap instanceof Map ? new Map(questionsOptionsMap) : new Map();

  const missingIds = [];
  const missingSeen = new Set();
  for (const item of latestRows) {
    if (!optionsMap.has(item.questionId) && !missingSeen.has(item.questionId)) {
      missingSeen.add(item.questionId);
      missingIds.push(item.questionId);
    }
  }

  if (missingIds.length > 0) {
    const CHUNK = 80;
    for (let i = 0; i < missingIds.length; i += CHUNK) {
      const chunk = missingIds.slice(i, i + CHUNK);
      const placeholders = chunk.map((_, idx) => `?${idx + 1}`).join(", ");
      const qRes = await db
        .prepare(`SELECT id, options FROM questions WHERE id IN (${placeholders})`)
        .bind(...chunk)
        .all();
      for (const qRow of qRes?.results || []) {
        let parsedOptions = [];
        try {
          const val = JSON.parse(qRow.options);
          parsedOptions = Array.isArray(val) ? val : [];
        } catch {
          parsedOptions = [];
        }
        optionsMap.set(String(qRow.id), parsedOptions);
      }
    }
  }

  return latestRows.map((item) => {
    const options = optionsMap.get(item.questionId);
    const resolvedIdx = options ? resolveOptionIndex(options, item.selectedOption) : -1;
    const fallbackIdx =
      resolvedIdx === -1 && /^\d+$/.test(item.selectedOption.trim())
        ? Number(item.selectedOption.trim())
        : null;
    return {
      questionId: item.questionId,
      day: item.day,
      category: item.category,
      selectedOptionIndex: resolvedIdx >= 0 ? resolvedIdx : fallbackIdx,
      isCorrect: item.isCorrect,
      submittedAt: item.submittedAt,
    };
  });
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

export async function getQuizDaysProgressFromDb(
  db,
  userKey,
  { category = "essential", totalPerDay = 5 } = {}
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    const err = new Error("userKey 쿼리 파라미터 또는 Authorization: Bearer <Supabase JWT> 헤더가 필요합니다.");
    err.status = 400;
    throw err;
  }

  const rawCategory = category === undefined || category === null || String(category).trim() === ""
    ? "essential"
    : category;
  const normalizedCategory = normalizeCategoryValue(rawCategory);
  if (normalizedCategory === undefined) {
    const err = new Error(
      "category 파라미터는 essential(일일 문제), practice(연습 문제), anyone(누구나 문제) 또는 all 이어야 합니다."
    );
    err.status = 400;
    throw err;
  }

  const categoryFilter =
    normalizedCategory === "essential" ||
    normalizedCategory === "practice" ||
    normalizedCategory === "anyone"
      ? normalizedCategory
      : null;

  const perDay = Math.min(50, Math.max(1, Math.trunc(Number(totalPerDay) || 5)));

  const res = categoryFilter
    ? await db
        .prepare(
          `SELECT s.quiz_day, s.question_id, s.is_correct
           FROM submissions s
           WHERE s.user_key = ?1
             AND s.category = ?2
             AND s.quiz_day IS NOT NULL
             AND s.quiz_day BETWEEN 1 AND 365
           ORDER BY s.quiz_day ASC, s.id DESC`
        )
        .bind(trimmedUser, categoryFilter)
        .all()
    : await db
        .prepare(
          `SELECT s.quiz_day, s.question_id, s.is_correct
           FROM submissions s
           WHERE s.user_key = ?1
             AND s.quiz_day IS NOT NULL
             AND s.quiz_day BETWEEN 1 AND 365
           ORDER BY s.quiz_day ASC, s.id DESC`
        )
        .bind(trimmedUser)
        .all();

  const seenDayQuestion = new Set();
  const dayStatsMap = new Map();

  for (const row of res?.results || []) {
    const day = Number(row.quiz_day);
    const questionId = String(row.question_id ?? "").trim();
    if (!Number.isInteger(day) || day < 1 || day > 365 || !questionId) {
      continue;
    }

    const dedupeKey = `${day}:${questionId}`;
    if (seenDayQuestion.has(dedupeKey)) {
      continue;
    }
    seenDayQuestion.add(dedupeKey);

    let entry = dayStatsMap.get(day);
    if (!entry) {
      entry = { answeredCount: 0, correctCount: 0 };
      dayStatsMap.set(day, entry);
    }
    entry.answeredCount += 1;
    if (Number(row.is_correct ?? 0) === 1) {
      entry.correctCount += 1;
    }
  }

  const sortedDays = Array.from(dayStatsMap.keys()).sort((a, b) => a - b);
  const solvedDays = [];
  const completedDays = [];
  const days = {};

  for (const day of sortedDays) {
    const stats = dayStatsMap.get(day);
    const answeredCount = stats.answeredCount;
    const correctCount = stats.correctCount;
    const totalCount = Math.max(perDay, answeredCount);
    const completed = answeredCount >= totalCount;
    const scoreRate = answeredCount > 0 ? roundOneDecimal((correctCount / answeredCount) * 100) : 0;

    solvedDays.push(day);
    if (completed) {
      completedDays.push(day);
    }
    days[String(day)] = {
      answeredCount,
      correctCount,
      totalCount,
      completed,
      scoreRate,
    };
  }

  const userStart = await getUserStudyStartDateFromDb(db, trimmedUser).catch(() => null);

  return {
    userKey: trimmedUser,
    studyStartDate: userStart?.studyStartDate ?? null,
    todayDayNumber: userStart?.todayDayNumber ?? null,
    category: categoryFilter ?? "all",
    categoryLabel: categoryFilter ? getCategoryLabel(categoryFilter) : "전체 문제",
    totalQuestionsPerDay: perDay,
    solvedDays,
    completedDays,
    solvedDayCount: solvedDays.length,
    completedDayCount: completedDays.length,
    days,
  };
}

export async function getUserProgressCalendarFromDb(
  db,
  userKey,
  {
    year,
    month,
    category = "essential",
    mode = "curriculum",
    totalPerDay = 5,
    nowMs = Date.now(),
  } = {}
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    const err = new Error("userKey 쿼리 파라미터 또는 Authorization: Bearer <Supabase JWT> 헤더가 필요합니다.");
    err.status = 400;
    throw err;
  }

  const todayKst = getKstDateString(nowMs);
  const [curYear, curMonth] = todayKst.split("-").map(Number);

  let targetYear = curYear;
  if (year !== undefined && year !== null && String(year).trim() !== "") {
    const parsedYear = Number(year);
    if (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2100) {
      const err = new Error("year 파라미터는 2000 이상 2100 이하의 연도여야 합니다.");
      err.status = 400;
      throw err;
    }
    targetYear = parsedYear;
  }

  let targetMonth = curMonth;
  if (month !== undefined && month !== null && String(month).trim() !== "") {
    const parsedMonth = Number(month);
    if (!Number.isInteger(parsedMonth) || parsedMonth < 1 || parsedMonth > 12) {
      const err = new Error("month 파라미터는 1 이상 12 이하의 정수여야 합니다.");
      err.status = 400;
      throw err;
    }
    targetMonth = parsedMonth;
  }

  const perDay = Math.min(50, Math.max(1, Math.trunc(Number(totalPerDay) || 5)));

  const { studyStartDate, todayDayNumber } = await getUserStudyStartDateFromDb(
    db,
    trimmedUser,
    nowMs,
    { createIfMissing: true }
  );

  const daysInMonth = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
  const pad = (n) => String(n).padStart(2, "0");
  const monthStartStr = `${targetYear}-${pad(targetMonth)}-01`;
  const monthEndStr = `${targetYear}-${pad(targetMonth)}-${pad(daysInMonth)}`;

  const progressRows = await db
    .prepare(
      `SELECT activity_date, answered_count, correct_count, base_points, bonus_points,
              comment_count, review_answered_count, daily_goal_completed
       FROM user_daily_progress
       WHERE user_key = ?1
         AND activity_date BETWEEN ?2 AND ?3
       ORDER BY activity_date ASC`
    )
    .bind(trimmedUser, monthStartStr, monthEndStr)
    .all();

  const progressByDate = new Map();
  for (const row of progressRows?.results || []) {
    if (row.activity_date) {
      progressByDate.set(String(row.activity_date).trim(), row);
    }
  }

  let subRows = { results: [] };
  try {
    subRows = await db
      .prepare(
        `SELECT substr(created_at, 1, 10) AS sub_date, quiz_day, COUNT(*) AS cnt,
                SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS correct_cnt
         FROM submissions
         WHERE user_key = ?1
           AND substr(created_at, 1, 10) BETWEEN ?2 AND ?3
         GROUP BY substr(created_at, 1, 10), quiz_day`
      )
      .bind(trimmedUser, monthStartStr, monthEndStr)
      .all();
  } catch {
    // ignore
  }

  const subByDate = new Map();
  for (const s of subRows?.results || []) {
    const d = String(s.sub_date ?? "").trim();
    if (!d) continue;
    if (!subByDate.has(d)) {
      subByDate.set(d, { quizDay: Number(s.quiz_day) || null, count: 0, correctCount: 0 });
    }
    const cur = subByDate.get(d);
    cur.count += Number(s.cnt ?? 0);
    cur.correctCount += Number(s.correct_cnt ?? 0);
    if (!cur.quizDay && s.quiz_day) cur.quizDay = Number(s.quiz_day);
  }

  let cumulativeCount = 0;
  if (mode === "cumulative") {
    const priorAttended = await db
      .prepare(
        `SELECT COUNT(DISTINCT activity_date) AS cnt
         FROM user_daily_progress
         WHERE user_key = ?1
           AND activity_date < ?2
           AND answered_count > 0`
      )
      .bind(trimmedUser, monthStartStr)
      .first()
      .catch(() => null);
    cumulativeCount = Number(priorAttended?.cnt ?? 0);
  }

  const calendar = {};
  let attendedDaysCount = 0;
  let completedDaysCount = 0;
  let missedDaysCount = 0;
  let totalAnswered = 0;
  let totalCorrect = 0;

  for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
    const dateStr = `${targetYear}-${pad(targetMonth)}-${pad(dayNum)}`;
    const isToday = dateStr === todayKst;
    const isFuture = dateStr > todayKst;

    const diffFromStart = calculateDaysBetween(studyStartDate, dateStr);
    const isBeforeStart = diffFromStart < 0;

    let day = null;
    let quizDay = null;
    if (!isBeforeStart) {
      day = (diffFromStart % 365) + 1;
      quizDay = day;
    }

    const prog = progressByDate.get(dateStr);
    const sub = subByDate.get(dateStr);

    const answeredCount = Math.max(Number(prog?.answered_count ?? 0), Number(sub?.count ?? 0));
    const correctCount = Math.max(Number(prog?.correct_count ?? 0), Number(sub?.correctCount ?? 0));
    const goalCompleted = Boolean(prog?.daily_goal_completed);
    const completed = goalCompleted || answeredCount >= perDay;

    if (sub?.quizDay) {
      quizDay = sub.quizDay;
    }

    let cumulativeDay = null;
    if (answeredCount > 0) {
      cumulativeCount += 1;
      cumulativeDay = cumulativeCount;
      attendedDaysCount += 1;
    }

    if (completed) {
      completedDaysCount += 1;
    }

    totalAnswered += answeredCount;
    totalCorrect += correctCount;

    let status;
    if (isFuture) {
      status = "future";
    } else if (isBeforeStart) {
      status = answeredCount > 0 ? (completed ? "completed" : "in_progress") : "before_start";
    } else if (completed) {
      status = "completed";
    } else if (answeredCount > 0) {
      status = "in_progress";
    } else {
      status = "missed";
      missedDaysCount += 1;
    }

    const scoreRate = answeredCount > 0 ? roundOneDecimal((correctCount / answeredCount) * 100) : 0;

    calendar[dateStr] = {
      date: dateStr,
      day,
      quizDay: quizDay ?? day ?? 1,
      completed,
      answeredCount,
      correctCount,
      totalCount: Math.max(perDay, answeredCount),
      scoreRate,
      isToday,
      isFuture,
      status,
      ...(mode === "cumulative" ? { cumulativeDay } : {}),
    };
  }

  return {
    ok: true,
    userKey: trimmedUser,
    year: targetYear,
    month: targetMonth,
    studyStartDate,
    today: todayKst,
    todayDayNumber,
    mode: mode === "cumulative" ? "cumulative" : "curriculum",
    policy: {
      type: mode === "cumulative" ? "cumulative" : "calendar_fixed",
      name: mode === "cumulative" ? "출석 누적형" : "달력 고정형 (365일 권리분석 커리큘럼)",
      description:
        mode === "cumulative"
          ? "접속해서 실제로 문제를 푼 날만 1일씩 누적 카운트되는 방식입니다."
          : "시작일로부터 매일 +1일차씩 진행되며, 건너뛴 날은 미완료 상태로 남아 과거 날짜를 눌러 언제든 보충 학습할 수 있습니다.",
      allowPastMakeup: true,
    },
    summary: {
      daysInMonth,
      attendedDaysCount,
      completedDaysCount,
      missedDaysCount,
      totalAnswered,
      totalCorrect,
      monthlyAccuracyRate:
        totalAnswered > 0 ? roundOneDecimal((totalCorrect / totalAnswered) * 100) : 0,
    },
    calendar,
  };
}

export async function resetUserSubmissionsInDb(
  db,
  userKey,
  { questionIds = [], quizDay = null, category = null } = {}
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

  let categoryFilter = null;
  if (category !== null && category !== undefined && String(category).trim() !== "") {
    const normalizedCat = normalizeCategoryValue(category);
    if (normalizedCat === undefined) {
      const err = new Error(
        "category 파라미터는 essential(일일 문제), practice(연습 문제), anyone(누구나 문제) 또는 all 이어야 합니다."
      );
      err.status = 400;
      throw err;
    }
    if (normalizedCat === "essential" || normalizedCat === "practice" || normalizedCat === "anyone") {
      categoryFilter = normalizedCat;
    }
  }

  if (parsedDay === null && normalizedIds.length === 0) {
    const err = new Error("초기화할 day(1~365) 또는 questionIds 목록이 필요합니다.");
    err.status = 400;
    throw err;
  }

  let deletedCount = 0;
  let resetQuestionIds = [];

  if (parsedDay !== null && normalizedIds.length === 0) {
    if (categoryFilter) {
      const rowsRes = await db
        .prepare(
          `SELECT DISTINCT question_id
           FROM submissions
           WHERE user_key = ?1 AND category = ?2 AND quiz_day = ?3`
        )
        .bind(trimmedUser, categoryFilter, parsedDay)
        .all();
      resetQuestionIds = (rowsRes?.results || [])
        .map((r) => String(r.question_id ?? "").trim())
        .filter(Boolean);

      const delRes = await db
        .prepare(
          `DELETE FROM submissions
           WHERE user_key = ?1 AND category = ?2 AND quiz_day = ?3`
        )
        .bind(trimmedUser, categoryFilter, parsedDay)
        .run();
      deletedCount = Number(delRes?.meta?.changes ?? 0);
    } else {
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
    }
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
    ...(categoryFilter ? { category: categoryFilter } : {}),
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

  const affectedCommentRes = await db
    .prepare("SELECT question_id FROM question_comments WHERE user_key = ?1")
    .bind(trimmedUser)
    .all();
  const affectedCommentQuestionIds = Array.from(
    new Set(
      (affectedCommentRes?.results || [])
        .map((r) => String(r.question_id ?? "").trim())
        .filter(Boolean)
    )
  );

  const results = await db.batch([
    db.prepare("DELETE FROM submissions WHERE user_key = ?1").bind(trimmedUser),
    db.prepare("DELETE FROM user_question_point_logs WHERE user_key = ?1").bind(trimmedUser),
    db.prepare("DELETE FROM user_category_hit_miss WHERE user_key = ?1").bind(trimmedUser),
    db.prepare("DELETE FROM user_ranks WHERE user_key = ?1").bind(trimmedUser),
    db.prepare("DELETE FROM user_daily_progress WHERE user_key = ?1").bind(trimmedUser),
    db.prepare("DELETE FROM favorites WHERE user_key = ?1").bind(trimmedUser),
    db.prepare("DELETE FROM question_reactions WHERE user_key = ?1").bind(trimmedUser),
    db.prepare("DELETE FROM question_comments WHERE user_key = ?1").bind(trimmedUser),
  ]);

  if (affectedCommentQuestionIds.length > 0) {
    await syncQuestionsIsCommentInDb(db, affectedCommentQuestionIds);
  }

  return {
    userKey: trimmedUser,
    deletedCount: results.reduce(
      (sum, result) => sum + Number(result?.meta?.changes ?? 0),
      0
    ),
    affectedCommentQuestionIds,
  };
}

export async function deleteUserInDb(db, userKey) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    const err = new Error("userKey가 필요합니다.");
    err.status = 400;
    throw err;
  }

  const affectedCommentRes = await db
    .prepare("SELECT question_id FROM question_comments WHERE user_key = ?1")
    .bind(trimmedUser)
    .all();
  const affectedCommentQuestionIds = Array.from(
    new Set(
      (affectedCommentRes?.results || [])
        .map((r) => String(r.question_id ?? "").trim())
        .filter(Boolean)
    )
  );

  const tables = [
    ["submissions", "DELETE FROM submissions WHERE user_key = ?1"],
    ["user_question_point_logs", "DELETE FROM user_question_point_logs WHERE user_key = ?1"],
    ["user_category_hit_miss", "DELETE FROM user_category_hit_miss WHERE user_key = ?1"],
    ["user_ranks", "DELETE FROM user_ranks WHERE user_key = ?1"],
    ["user_daily_progress", "DELETE FROM user_daily_progress WHERE user_key = ?1"],
    ["favorites", "DELETE FROM favorites WHERE user_key = ?1"],
    ["question_reactions", "DELETE FROM question_reactions WHERE user_key = ?1"],
    ["question_comments", "DELETE FROM question_comments WHERE user_key = ?1"],
    ["user_profiles", "DELETE FROM user_profiles WHERE user_key = ?1"],
    ["user_notification_settings", "DELETE FROM user_notification_settings WHERE user_key = ?1"],
    ["user_fcm_tokens", "DELETE FROM user_fcm_tokens WHERE user_key = ?1"],
    ["fcm_reminder_logs", "DELETE FROM fcm_reminder_logs WHERE user_key = ?1"],
  ];

  const results = await db.batch(
    tables.map(([, sql]) => db.prepare(sql).bind(trimmedUser))
  );

  if (affectedCommentQuestionIds.length > 0) {
    await syncQuestionsIsCommentInDb(db, affectedCommentQuestionIds);
  }

  const deletedByTable = {};
  let deletedCount = 0;
  tables.forEach(([tableName], index) => {
    const changes = Number(results[index]?.meta?.changes ?? 0);
    deletedByTable[tableName] = changes;
    deletedCount += changes;
  });

  return {
    userKey: trimmedUser,
    deletedCount,
    deletedByTable,
    affectedCommentQuestionIds,
  };
}

function parseSqliteOrIsoTimestampMs(raw) {
  const str = String(raw ?? "").trim();
  if (!str) return null;
  const normalized =
    /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(str) && !str.includes("T")
      ? `${str.replace(" ", "T")}Z`
      : str;
  const ms = Date.parse(normalized);
  return Number.isFinite(ms) ? ms : null;
}

export async function filterUserKeysWithRecentD1Activity(db, userKeys, cutoffMs) {
  await ensureQuestionsSchema(db);
  const uniqueKeys = Array.from(
    new Set(
      (Array.isArray(userKeys) ? userKeys : [])
        .map((k) => String(k ?? "").trim())
        .filter(Boolean)
    )
  );
  const recentSet = new Set();
  if (uniqueKeys.length === 0 || !Number.isFinite(cutoffMs)) {
    return recentSet;
  }

  const chunkSize = 80;
  for (let i = 0; i < uniqueKeys.length; i += chunkSize) {
    const chunk = uniqueKeys.slice(i, i + chunkSize);
    const placeholders = chunk.map((_, idx) => `?${idx + 1}`).join(", ");
    const queries = [
      `SELECT user_key, MAX(created_at) AS last_at FROM submissions WHERE user_key IN (${placeholders}) GROUP BY user_key`,
      `SELECT user_key, updated_at AS last_at FROM user_ranks WHERE user_key IN (${placeholders})`,
      `SELECT user_key, updated_at AS last_at FROM user_profiles WHERE user_key IN (${placeholders})`,
      `SELECT user_key, MAX(created_at) AS last_at FROM favorites WHERE user_key IN (${placeholders}) GROUP BY user_key`,
    ];

    const batchRes = await db.batch(
      queries.map((sql) => db.prepare(sql).bind(...chunk))
    );
    for (const res of batchRes) {
      for (const row of res?.results || []) {
        const uk = String(row?.user_key ?? "").trim();
        if (!uk || recentSet.has(uk)) continue;
        const ts = parseSqliteOrIsoTimestampMs(row?.last_at);
        if (ts !== null && ts > cutoffMs) {
          recentSet.add(uk);
        }
      }
    }
  }

  return recentSet;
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
  reviewCorrectPoints: 2,
  reviewWrongPoints: 0,
  retryPoints: 0,
  maxDailyReviewRewardCount: 20,
  dailyGoalBonus: 30,
  streakBonusPerDay: 10,
  maxStreakBonus: 100,
  commentPoints: 10,
  maxDailyCommentRewardCount: 5,
  timezone: "Asia/Seoul",
};

export function getKstDateString(nowMs = Date.now()) {
  const kstMs = nowMs + 9 * 60 * 60 * 1000;
  return new Date(kstMs).toISOString().slice(0, 10);
}

export function isValidDateString(raw) {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const [y, m, d] = trimmed.split("-").map(Number);
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dateObj = new Date(Date.UTC(y, m - 1, d));
  return (
    dateObj.getUTCFullYear() === y &&
    dateObj.getUTCMonth() === m - 1 &&
    dateObj.getUTCDate() === d
  );
}

export function calculateCurriculumDay(studyStartDate, targetDateStr = getKstDateString()) {
  if (!isValidDateString(studyStartDate) || !isValidDateString(targetDateStr)) {
    return 1;
  }
  const [sy, sm, sd] = studyStartDate.split("-").map(Number);
  const [ty, tm, td] = targetDateStr.split("-").map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const targetUtc = Date.UTC(ty, tm - 1, td);
  const diffDays = Math.floor((targetUtc - startUtc) / (24 * 60 * 60 * 1000));
  if (diffDays < 0) {
    return 1;
  }
  return (diffDays % 365) + 1;
}

export function calculateDaysBetween(startDateStr, endDateStr) {
  if (!isValidDateString(startDateStr) || !isValidDateString(endDateStr)) {
    return 0;
  }
  const [sy, sm, sd] = startDateStr.split("-").map(Number);
  const [ey, em, ed] = endDateStr.split("-").map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  return Math.floor((endUtc - startUtc) / (24 * 60 * 60 * 1000));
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

export async function getUserStudyStartDateFromDb(
  db,
  userKey,
  nowMs = Date.now(),
  { createIfMissing = false } = {}
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  const todayKst = getKstDateString(nowMs);
  if (!trimmedUser) {
    return {
      studyStartDate: todayKst,
      todayDayNumber: 1,
      isDefault: true,
      source: "fallback",
    };
  }

  // 1. Check user_profiles
  let profileRow = null;
  try {
    profileRow = await db
      .prepare("SELECT study_start_date, created_at FROM user_profiles WHERE user_key = ?1 LIMIT 1")
      .bind(trimmedUser)
      .first();
  } catch {
    // ignore
  }

  if (profileRow?.study_start_date && isValidDateString(profileRow.study_start_date)) {
    const studyStartDate = String(profileRow.study_start_date).trim();
    return {
      studyStartDate,
      todayDayNumber: calculateCurriculumDay(studyStartDate, todayKst),
      isDefault: false,
      source: "profile",
    };
  }

  // 2. Check user_ranks
  let rankRow = null;
  try {
    rankRow = await db
      .prepare("SELECT study_start_date, updated_at FROM user_ranks WHERE user_key = ?1 LIMIT 1")
      .bind(trimmedUser)
      .first();
  } catch {
    // ignore
  }

  if (rankRow?.study_start_date && isValidDateString(rankRow.study_start_date)) {
    const studyStartDate = String(rankRow.study_start_date).trim();
    if (profileRow) {
      try {
        await db
          .prepare("UPDATE user_profiles SET study_start_date = ?1 WHERE user_key = ?2")
          .bind(studyStartDate, trimmedUser)
          .run();
      } catch {
        // ignore
      }
    }
    return {
      studyStartDate,
      todayDayNumber: calculateCurriculumDay(studyStartDate, todayKst),
      isDefault: false,
      source: "rank",
    };
  }

  // 3. Fallback: earliest submission -> profile created_at -> earliest daily progress -> today
  let resolvedStartDate = null;
  let source = "today";

  try {
    const firstSub = await db
      .prepare("SELECT created_at FROM submissions WHERE user_key = ?1 ORDER BY id ASC LIMIT 1")
      .bind(trimmedUser)
      .first();
    if (firstSub?.created_at) {
      const subDate = String(firstSub.created_at).slice(0, 10);
      if (isValidDateString(subDate)) {
        resolvedStartDate = subDate;
        source = "first_submission";
      }
    }
  } catch {
    // ignore
  }

  if (!resolvedStartDate && profileRow?.created_at) {
    const profDate = String(profileRow.created_at).slice(0, 10);
    if (isValidDateString(profDate)) {
      resolvedStartDate = profDate;
      source = "profile_created_at";
    }
  }

  if (!resolvedStartDate) {
    try {
      const firstProg = await db
        .prepare(
          "SELECT activity_date FROM user_daily_progress WHERE user_key = ?1 ORDER BY activity_date ASC LIMIT 1"
        )
        .bind(trimmedUser)
        .first();
      if (firstProg?.activity_date && isValidDateString(firstProg.activity_date)) {
        resolvedStartDate = String(firstProg.activity_date).trim();
        source = "first_activity";
      }
    } catch {
      // ignore
    }
  }

  if (!resolvedStartDate) {
    resolvedStartDate = todayKst;
    source = "today";
  }

  if (createIfMissing) {
    try {
      await db
        .prepare(
          `INSERT INTO user_profiles (
             user_key, needs_nickname_setup, study_start_date, created_at, updated_at
           ) VALUES (?1, 1, ?2, datetime('now'), datetime('now'))
           ON CONFLICT(user_key) DO UPDATE SET
             study_start_date = COALESCE(user_profiles.study_start_date, excluded.study_start_date),
             updated_at = datetime('now')`
        )
        .bind(trimmedUser, resolvedStartDate)
        .run();

      await db
        .prepare(
          `UPDATE user_ranks SET study_start_date = COALESCE(study_start_date, ?1) WHERE user_key = ?2`
        )
        .bind(resolvedStartDate, trimmedUser)
        .run()
        .catch(() => null);

      await ensureInitialUserUsageQuotaInDb(db, trimmedUser).catch(() => null);
    } catch {
      // ignore
    }
  }

  return {
    studyStartDate: resolvedStartDate,
    todayDayNumber: calculateCurriculumDay(resolvedStartDate, todayKst),
    isDefault: true,
    source,
  };
}

export async function updateUserStudyStartDateInDb(
  db,
  userKey,
  rawDate,
  nowMs = Date.now()
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser || trimmedUser.length > 200) {
    const err = new Error("유효한 userKey가 필요합니다.");
    err.status = 400;
    throw err;
  }

  const cleanDate = String(rawDate ?? "").trim();
  if (!isValidDateString(cleanDate)) {
    const err = new Error(
      "학습 시작일(studyStartDate)은 'YYYY-MM-DD' 형식의 유효한 날짜여야 합니다 (예: 2026-01-01)."
    );
    err.status = 400;
    err.code = "INVALID_DATE_FORMAT";
    throw err;
  }

  const todayKst = getKstDateString(nowMs);

  await db
    .prepare(
      `INSERT INTO user_profiles (
         user_key, needs_nickname_setup, study_start_date, created_at, updated_at
       ) VALUES (?1, 1, ?2, datetime('now'), datetime('now'))
       ON CONFLICT(user_key) DO UPDATE SET
         study_start_date = excluded.study_start_date,
         updated_at = datetime('now')`
    )
    .bind(trimmedUser, cleanDate)
    .run();

  try {
    await db
      .prepare(
        `UPDATE user_ranks
         SET study_start_date = ?1, updated_at = datetime('now')
         WHERE user_key = ?2`
      )
      .bind(cleanDate, trimmedUser)
      .run();
  } catch {
    // ignore if user_ranks row does not exist
  }

  const todayDayNumber = calculateCurriculumDay(cleanDate, todayKst);

  return {
    userKey: trimmedUser,
    studyStartDate: cleanDate,
    today: todayKst,
    todayDayNumber,
    updatedAt: new Date(nowMs).toISOString(),
  };
}

export async function ensureUserStartDayInDb(
  db,
  userKey,
  nowMs = Date.now(),
  { createIfMissing = false } = {}
) {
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

  // 단순 GET 조회에서 0점 유령 user_ranks 행이 생성되지 않도록 기본값은 읽기 전용
  if (!createIfMissing) {
    return fallbackDay;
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

export function resolveUserIdentityFlags(userKey, profileProvider) {
  const cleanProvider = profileProvider ? String(profileProvider).trim() : null;
  if (cleanProvider) {
    return {
      provider: cleanProvider,
      isAnonymous: cleanProvider === "anonymous" || cleanProvider === "guest",
    };
  }
  if (/^u_/i.test(String(userKey ?? "").trim())) {
    return {
      provider: "guest",
      isAnonymous: true,
    };
  }
  return {
    provider: null,
    isAnonymous: false,
  };
}

const ACTIVE_RANK_ROW_SQL = `(
  ur.total_points > 0
  OR ur.total_answered > 0
  OR (ur.display_name IS NOT NULL AND TRIM(ur.display_name) <> '')
  OR (up.nickname IS NOT NULL AND TRIM(up.nickname) <> '')
)`;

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

  const [row, studyInfo] = await Promise.all([
    db
      .prepare(
        `SELECT user_key, nickname, nickname_normalized, email, provider, needs_nickname_setup, ad_mode_enabled, study_start_date, created_at, updated_at
         FROM user_profiles
         WHERE user_key = ?1
         LIMIT 1`
      )
      .bind(trimmedUser)
      .first(),
    getUserStudyStartDateFromDb(db, trimmedUser).catch(() => null),
  ]);

  if (!row && !studyInfo) return null;
  const studyStart = row?.study_start_date || studyInfo?.studyStartDate || null;

  return {
    userKey: String(row?.user_key || trimmedUser),
    nickname: row?.nickname ? String(row.nickname).trim() : null,
    email: row?.email ? String(row.email) : null,
    provider: row?.provider ? String(row.provider) : null,
    needsNickname: !row?.nickname || !String(row.nickname).trim() || Boolean(row?.needs_nickname_setup ?? 1),
    adModeEnabled: Boolean(row?.ad_mode_enabled),
    studyStartDate: studyStart,
    todayDayNumber: studyStart ? calculateCurriculumDay(studyStart, getKstDateString()) : 1,
    createdAt: row?.created_at || null,
    updatedAt: row?.updated_at || null,
  };
}

export async function getUserAdModeFromDb(db, userKey) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    return { userKey: "", adModeEnabled: false, exists: false, updatedAt: null };
  }
  const row = await db
    .prepare("SELECT user_key, ad_mode_enabled, updated_at FROM user_profiles WHERE user_key = ?1 LIMIT 1")
    .bind(trimmedUser)
    .first();
  if (!row) {
    return { userKey: trimmedUser, adModeEnabled: false, exists: false, updatedAt: null };
  }
  return {
    userKey: String(row.user_key),
    adModeEnabled: Boolean(row.ad_mode_enabled),
    exists: true,
    updatedAt: row.updated_at || null,
  };
}

export async function updateUserAdModeInDb(db, userKey, rawEnabled) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser || trimmedUser.length > 200) {
    const err = new Error("유효한 userKey가 필요합니다.");
    err.status = 400;
    throw err;
  }
  const nextEnabled = parseAdModeBoolean(rawEnabled, "adModeEnabled");

  await db
    .prepare(
      `INSERT INTO user_profiles (
         user_key, needs_nickname_setup, ad_mode_enabled, created_at, updated_at
       ) VALUES (?1, 1, ?2, datetime('now'), datetime('now'))
       ON CONFLICT(user_key) DO UPDATE SET
         ad_mode_enabled = excluded.ad_mode_enabled,
         updated_at = datetime('now')`
    )
    .bind(trimmedUser, nextEnabled ? 1 : 0)
    .run();

  return getUserAdModeFromDb(db, trimmedUser);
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
      adModeEnabled: Boolean(existing.adModeEnabled),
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

  await ensureInitialUserUsageQuotaInDb(db, trimmedUser).catch(() => null);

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
        const isAnon = (cleanProvider || saved?.provider) === "anonymous";
        return {
          userKey: trimmedUser,
          nickname: saved?.nickname || check.nickname,
          needsNickname: false,
          nicknameStatus: "AUTO_ASSIGNED",
          autoAssignedNickname: true,
          suggestedNickname: check.nickname,
          nicknameMessage: isAnon
            ? "선택한 닉네임이 중복되지 않아 자동으로 설정되었습니다."
            : "소셜 계정의 기본 닉네임이 중복되지 않아 자동으로 설정되었습니다.",
          email: cleanEmail || saved?.email || null,
          provider: cleanProvider || saved?.provider || null,
          adModeEnabled: Boolean(saved?.adModeEnabled),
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
    const isAnon = (cleanProvider || latest?.provider) === "anonymous";
    return {
      userKey: trimmedUser,
      nickname: null,
      needsNickname: true,
      nicknameStatus: check.valid ? "CONFLICT" : "INVALID_SUGGESTION",
      autoAssignedNickname: false,
      suggestedNickname: candidate,
      nicknameMessage: check.valid
        ? isAnon
          ? `입력한 닉네임('${check.nickname}')이 이미 사용 중입니다. 새 닉네임을 입력해 주세요.`
          : `소셜 계정의 기본 닉네임('${check.nickname}')이 이미 사용 중입니다. 새 닉네임을 입력해 주세요.`
        : isAnon
          ? `입력한 닉네임('${candidate}')을 사용할 수 없습니다(${check.message}). 새 닉네임을 입력해 주세요.`
          : `소셜 계정의 기본 닉네임('${candidate}')을 사용할 수 없습니다(${check.message}). 새 닉네임을 입력해 주세요.`,
      email: cleanEmail || latest?.email || null,
      provider: cleanProvider || latest?.provider || null,
      adModeEnabled: Boolean(latest?.adModeEnabled),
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
    adModeEnabled: Boolean(latest?.adModeEnabled),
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

    await ensureInitialUserUsageQuotaInDb(db, trimmedUser).catch(() => null);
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
    adModeEnabled: Boolean(saved?.adModeEnabled),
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

async function computeRankPosition(db, totalPoints, updatedAt, { includeInactive = false } = {}) {
  const totalQuery = includeInactive
    ? db.prepare("SELECT COUNT(*) AS cnt FROM user_ranks")
    : db.prepare(
        `SELECT COUNT(*) AS cnt
         FROM user_ranks ur
         LEFT JOIN user_profiles up ON up.user_key = ur.user_key
         WHERE ${ACTIVE_RANK_ROW_SQL}`
      );
  const totalRow = await totalQuery.first();
  const totalUsers = Number(totalRow?.cnt ?? 0);
  if (totalUsers === 0) {
    return { position: null, totalUsers: 0 };
  }
  const aheadQuery = includeInactive
    ? db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM user_ranks
           WHERE total_points > ?1 OR (total_points = ?1 AND updated_at < ?2)`
        )
        .bind(totalPoints, updatedAt || "")
    : db
        .prepare(
          `SELECT COUNT(*) AS cnt
           FROM user_ranks ur
           LEFT JOIN user_profiles up ON up.user_key = ur.user_key
           WHERE ${ACTIVE_RANK_ROW_SQL}
             AND (ur.total_points > ?1 OR (ur.total_points = ?1 AND ur.updated_at < ?2))`
        )
        .bind(totalPoints, updatedAt || "");
  const aheadRow = await aheadQuery.first();
  return {
    position: Number(aheadRow?.cnt ?? 0) + 1,
    totalUsers,
  };
}

export async function recordRankActivityInDb(
  db,
  {
    userKey,
    answeredCount = 0,
    correctCount = 0,
    items = null,
    solveMode = "normal",
    displayName = null,
    fallbackDisplayNameOnlyIfEmpty = false,
    nowMs = Date.now(),
  }
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  const requestedMode =
    solveMode === "retry" || solveMode === "review" ? solveMode : "normal";
  const hasItemList = Array.isArray(items);
  const safeAnsweredFallback = Math.max(0, Math.trunc(Number(answeredCount) || 0));
  const safeCorrectFallback = Math.min(
    safeAnsweredFallback,
    Math.max(0, Math.trunc(Number(correctCount) || 0))
  );

  if (!trimmedUser) {
    return null;
  }
  if (hasItemList && items.length === 0) {
    return null;
  }
  if (!hasItemList && safeAnsweredFallback === 0) {
    return null;
  }

  const todayStr = getKstDateString(nowMs);
  const yesterdayStr = getPreviousDateString(todayStr);
  const cleanDisplayName = displayName ? String(displayName).trim().slice(0, 80) : null;

  const uniqueItems = [];
  const duplicateRequestIds = [];
  if (hasItemList) {
    const seenIds = new Set();
    for (const rawItem of items) {
      const qId = String(rawItem?.questionId ?? rawItem?.question_id ?? "").trim();
      if (!qId) continue;
      if (seenIds.has(qId)) {
        duplicateRequestIds.push(qId);
        continue;
      }
      seenIds.add(qId);
      const rawCat =
        rawItem?.category !== undefined && rawItem?.category !== null && String(rawItem.category).trim() !== ""
          ? normalizeCategoryValue(rawItem.category)
          : null;
      const validCat =
        rawCat === "essential" || rawCat === "practice" || rawCat === "anyone" ? rawCat : null;
      uniqueItems.push({
        questionId: qId,
        isCorrect: Boolean(rawItem?.isCorrect),
        category: validCat,
      });
    }
    if (uniqueItems.length === 0 && duplicateRequestIds.length === 0) {
      return null;
    }
  }

  const fetchPointLogsMap = async () => {
    const map = new Map();
    if (!hasItemList || uniqueItems.length === 0) {
      return map;
    }
    const chunkSize = 80;
    const ids = uniqueItems.map((it) => it.questionId);
    for (let i = 0; i < ids.length; i += chunkSize) {
      const chunk = ids.slice(i, i + chunkSize);
      const placeholders = chunk.map((_, idx) => `?${idx + 2}`).join(", ");
      const res = await db
        .prepare(
          `SELECT question_id, last_review_reward_date
           FROM user_question_point_logs
           WHERE user_key = ?1 AND question_id IN (${placeholders})`
        )
        .bind(trimmedUser, ...chunk)
        .all();
      for (const row of res?.results || []) {
        const qId = String(row?.question_id ?? "").trim();
        if (qId) {
          map.set(qId, {
            questionId: qId,
            lastReviewRewardDate: row.last_review_reward_date || null,
          });
        }
      }
    }
    return map;
  };

  const fetchMissingCategoriesMap = async () => {
    const map = new Map();
    if (!hasItemList || uniqueItems.length === 0) {
      return map;
    }
    const missingIds = uniqueItems.filter((it) => !it.category).map((it) => it.questionId);
    if (missingIds.length === 0) {
      return map;
    }
    const chunkSize = 80;
    for (let i = 0; i < missingIds.length; i += chunkSize) {
      const chunk = missingIds.slice(i, i + chunkSize);
      const placeholders = chunk.map((_, idx) => `?${idx + 1}`).join(", ");
      try {
        const res = await db
          .prepare(`SELECT id, category FROM questions WHERE id IN (${placeholders})`)
          .bind(...chunk)
          .all();
        for (const row of res?.results || []) {
          const qId = String(row?.id ?? "").trim();
          if (qId) {
            map.set(qId, normalizeQuestionCategory(row.category));
          }
        }
      } catch {
        // Ignore lookup error; items without verified category are excluded from HIT/MISS
      }
    }
    return map;
  };

  const [existingRank, existingDaily, existingProfile, pointLogsMap, missingCategoriesMap] =
    await Promise.all([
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
          `SELECT answered_count, correct_count, base_points, bonus_points,
                  review_answered_count, review_points, daily_goal_completed
           FROM user_daily_progress WHERE user_key = ?1 AND activity_date = ?2`
        )
        .bind(trimmedUser, todayStr)
        .first(),
      db
        .prepare("SELECT nickname FROM user_profiles WHERE user_key = ?1 LIMIT 1")
        .bind(trimmedUser)
        .first(),
      fetchPointLogsMap(),
      fetchMissingCategoriesMap(),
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
  const prevDailyReviewCount = Number(existingDaily?.review_answered_count ?? 0);
  const prevDailyReviewPoints = Number(existingDaily?.review_points ?? 0);
  const wasGoalCompleted = Boolean(existingDaily?.daily_goal_completed);

  let newSolvedCount = 0;
  let newCorrectCount = 0;
  let normalBasePoints = 0;
  let reviewBasePoints = 0;
  let retryCount = 0;
  let reviewRewardedCount = 0;
  let reviewSkippedCount = 0;
  let nextDailyReviewCount = prevDailyReviewCount;
  let nextDailyReviewPoints = prevDailyReviewPoints;
  let essentialFirstHitDelta = 0;
  let essentialFirstMissDelta = 0;
  const itemResults = [];
  const logStatements = [];

  if (hasItemList) {
    for (const item of uniqueItems) {
      const existingLog = pointLogsMap.get(item.questionId) || null;
      if (requestedMode === "retry") {
        retryCount += 1;
        itemResults.push({
          questionId: item.questionId,
          classification: "retry",
          pointsAwarded: 0,
          reason: "RETRY_NO_POINTS",
        });
      } else if (requestedMode === "review") {
        if (!existingLog) {
          reviewSkippedCount += 1;
          itemResults.push({
            questionId: item.questionId,
            classification: "review_ineligible",
            pointsAwarded: 0,
            reason: "NOT_PREVIOUSLY_SOLVED",
          });
        } else if (!item.isCorrect) {
          reviewSkippedCount += 1;
          itemResults.push({
            questionId: item.questionId,
            classification: "review",
            pointsAwarded: 0,
            reason: "REVIEW_WRONG_ANSWER",
          });
        } else if (existingLog.lastReviewRewardDate === todayStr) {
          reviewSkippedCount += 1;
          itemResults.push({
            questionId: item.questionId,
            classification: "review_capped",
            pointsAwarded: 0,
            reason: "REVIEW_DAILY_QUESTION_LIMIT",
          });
        } else if (nextDailyReviewCount >= RANK_RULES.maxDailyReviewRewardCount) {
          reviewSkippedCount += 1;
          itemResults.push({
            questionId: item.questionId,
            classification: "review_capped",
            pointsAwarded: 0,
            reason: "REVIEW_DAILY_CAP_REACHED",
          });
        } else {
          const pts = RANK_RULES.reviewCorrectPoints;
          reviewBasePoints += pts;
          reviewRewardedCount += 1;
          nextDailyReviewCount += 1;
          nextDailyReviewPoints += pts;
          existingLog.lastReviewRewardDate = todayStr;
          logStatements.push(
            db
              .prepare(
                `UPDATE user_question_point_logs
                 SET last_review_reward_date = ?1,
                     review_reward_count = review_reward_count + 1,
                     total_review_points = total_review_points + ?2
                 WHERE user_key = ?3 AND question_id = ?4`
              )
              .bind(todayStr, pts, trimmedUser, item.questionId)
          );
          itemResults.push({
            questionId: item.questionId,
            classification: "review",
            pointsAwarded: pts,
            reason: null,
          });
        }
      } else if (existingLog) {
        retryCount += 1;
        itemResults.push({
          questionId: item.questionId,
          classification: "retry",
          pointsAwarded: 0,
          reason: "ALREADY_SOLVED_RETRY",
        });
      } else {
        const pts = item.isCorrect ? RANK_RULES.correctPoints : RANK_RULES.wrongPoints;
        normalBasePoints += pts;
        newSolvedCount += 1;
        if (item.isCorrect) {
          newCorrectCount += 1;
        }
        const resolvedCategory = item.category || missingCategoriesMap.get(item.questionId) || null;
        const hitMissRecorded = isHitMissEligibleCategory(resolvedCategory);
        if (hitMissRecorded) {
          if (item.isCorrect) {
            essentialFirstHitDelta += 1;
          } else {
            essentialFirstMissDelta += 1;
          }
        }
        pointLogsMap.set(item.questionId, {
          questionId: item.questionId,
          lastReviewRewardDate: null,
        });
        logStatements.push(
          db
            .prepare(
              `INSERT OR IGNORE INTO user_question_point_logs (
                 user_key, question_id, initial_awarded_at, initial_is_correct, initial_points
               ) VALUES (?1, ?2, datetime('now'), ?3, ?4)`
            )
            .bind(trimmedUser, item.questionId, item.isCorrect ? 1 : 0, pts)
        );
        itemResults.push({
          questionId: item.questionId,
          ...(resolvedCategory ? { category: resolvedCategory } : {}),
          classification: "first",
          pointsAwarded: pts,
          hitMissRecorded,
          reason: null,
        });
      }
    }

    if (essentialFirstHitDelta > 0 || essentialFirstMissDelta > 0) {
      logStatements.push(
        db
          .prepare(
            `INSERT INTO user_category_hit_miss (
               user_key, category, hit_count, miss_count, updated_at
             ) VALUES (?1, 'essential', ?2, ?3, datetime('now'))
             ON CONFLICT(user_key, category) DO UPDATE SET
               hit_count = user_category_hit_miss.hit_count + excluded.hit_count,
               miss_count = user_category_hit_miss.miss_count + excluded.miss_count,
               updated_at = datetime('now')`
          )
          .bind(trimmedUser, essentialFirstHitDelta, essentialFirstMissDelta)
      );
    }

    for (const dupId of duplicateRequestIds) {
      retryCount += 1;
      itemResults.push({
        questionId: dupId,
        classification: "retry",
        pointsAwarded: 0,
        reason: "DUPLICATE_IN_REQUEST",
      });
    }
  } else if (requestedMode === "normal") {
    newSolvedCount = safeAnsweredFallback;
    newCorrectCount = safeCorrectFallback;
    const wrongCount = newSolvedCount - newCorrectCount;
    normalBasePoints =
      newCorrectCount * RANK_RULES.correctPoints + wrongCount * RANK_RULES.wrongPoints;
  }

  const nextDailyAnswered = prevDailyAnswered + newSolvedCount;
  const nextDailyCorrect = prevDailyCorrect + newCorrectCount;
  const nextDailyBase = prevDailyBase + normalBasePoints;

  let dailyGoalBonus = 0;
  let streakBonus = 0;
  let dailyGoalJustCompleted = false;
  let nextGoalCompleted = wasGoalCompleted;
  let nextCurrentStreak = computeEffectiveStreak(prevStoredStreak, prevLastGoalDate, todayStr);
  let nextLastGoalDate = prevLastGoalDate;

  if (newSolvedCount > 0 && !wasGoalCompleted && nextDailyAnswered >= RANK_RULES.dailyGoalCount) {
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
  const totalAwarded = normalBasePoints + reviewBasePoints + bonusPoints;
  const nextTotalPoints = prevPoints + totalAwarded;
  const nextLongestStreak = Math.max(prevLongestStreak, nextCurrentStreak);
  const nextDailyBonus = prevDailyBonus + bonusPoints;
  const nextTotalAnswered = prevTotalAnswered + newSolvedCount;
  const nextTotalCorrect = prevTotalCorrect + newCorrectCount;
  const existingDisplayName = existingRank?.display_name ? String(existingRank.display_name).trim() : null;
  const nextDisplayName =
    profileNickname ||
    (fallbackDisplayNameOnlyIfEmpty
      ? existingDisplayName || cleanDisplayName || null
      : cleanDisplayName || existingDisplayName || null);
  const currentTier = resolveRankTier(nextTotalPoints);
  const promoted = currentTier.minPoints > previousTier.minPoints;

  const hasScoreOrProgressChange =
    totalAwarded > 0 || newSolvedCount > 0 || reviewRewardedCount > 0 || logStatements.length > 0;

  let pos;
  if (hasScoreOrProgressChange) {
    await db.batch([
      db
        .prepare(
          `INSERT INTO user_ranks (
             user_key, display_name, total_points, current_streak, longest_streak,
             total_answered, total_correct, last_goal_date, last_active_date, start_day, updated_at
           ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, datetime('now'))
           ON CONFLICT(user_key) DO UPDATE SET
             display_name = COALESCE(excluded.display_name, user_ranks.display_name),
             total_points = excluded.total_points,
             current_streak = excluded.current_streak,
             longest_streak = excluded.longest_streak,
             total_answered = excluded.total_answered,
             total_correct = excluded.total_correct,
             last_goal_date = excluded.last_goal_date,
             last_active_date = excluded.last_active_date,
             start_day = COALESCE(user_ranks.start_day, excluded.start_day),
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
          todayStr,
          getKstDayOfYear(nowMs)
        ),
      db
        .prepare(
          `INSERT INTO user_daily_progress (
             user_key, activity_date, answered_count, correct_count,
             base_points, bonus_points, review_answered_count, review_points,
             daily_goal_completed, updated_at
           ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, datetime('now'))
           ON CONFLICT(user_key, activity_date) DO UPDATE SET
             answered_count = excluded.answered_count,
             correct_count = excluded.correct_count,
             base_points = excluded.base_points,
             bonus_points = excluded.bonus_points,
             review_answered_count = excluded.review_answered_count,
             review_points = excluded.review_points,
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
          nextDailyReviewCount,
          nextDailyReviewPoints,
          nextGoalCompleted ? 1 : 0
        ),
      ...logStatements,
    ]);

    const savedRow = await db
      .prepare("SELECT updated_at FROM user_ranks WHERE user_key = ?1")
      .bind(trimmedUser)
      .first();
    pos = await computeRankPosition(db, nextTotalPoints, savedRow?.updated_at);
  } else if (existingRank) {
    pos = await computeRankPosition(db, prevPoints, existingRank.updated_at);
  } else {
    const totalRow = await db
      .prepare(
        `SELECT COUNT(*) AS cnt
         FROM user_ranks ur
         LEFT JOIN user_profiles up ON up.user_key = ur.user_key
         WHERE ${ACTIVE_RANK_ROW_SQL}`
      )
      .first();
    pos = { position: null, totalUsers: Number(totalRow?.cnt ?? 0) };
  }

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
      reviewCount: nextDailyReviewCount,
      reviewPoints: nextDailyReviewPoints,
      maxDailyReviewRewardCount: RANK_RULES.maxDailyReviewRewardCount,
    },
    awarded: {
      requestedMode,
      basePoints: normalBasePoints,
      reviewPoints: reviewBasePoints,
      dailyGoalBonus,
      streakBonus,
      totalAwarded,
      dailyGoalJustCompleted,
      promoted,
      previousTier: { key: previousTier.key, label: previousTier.label },
      currentTier: { key: currentTier.key, label: currentTier.label },
      firstSolvedCount: newSolvedCount,
      retryCount,
      reviewRewardedCount,
      reviewSkippedCount,
      hitMissDelta: {
        essential: {
          hit: essentialFirstHitDelta,
          miss: essentialFirstMissDelta,
        },
      },
      ...(itemResults.length > 0 ? { items: itemResults } : {}),
    },
  };
}

export async function getUserCategoryHitMissFromDb(db, userKey) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    const err = new Error("userKey 쿼리 파라미터 또는 Authorization: Bearer <Supabase JWT> 헤더가 필요합니다.");
    err.status = 400;
    throw err;
  }

  let rows = [];
  try {
    const res = await db
      .prepare(
        `SELECT category, hit_count, miss_count, updated_at
         FROM user_category_hit_miss
         WHERE user_key = ?1`
      )
      .bind(trimmedUser)
      .all();
    rows = res?.results || [];
  } catch {
    rows = [];
  }

  const essentialRow = rows.find((r) => r?.category === "essential") || null;
  const hitCount = Number(essentialRow?.hit_count ?? 0);
  const missCount = Number(essentialRow?.miss_count ?? 0);
  const totalCount = hitCount + missCount;
  const hitRate = totalCount > 0 ? roundOneDecimal((hitCount / totalCount) * 100) : 0;

  return {
    userKey: trimmedUser,
    eligibleCategories: [...HIT_MISS_ELIGIBLE_CATEGORIES],
    excludedCategories: [...HIT_MISS_EXCLUDED_CATEGORIES],
    totalHit: hitCount,
    totalMiss: missCount,
    totalAttempts: totalCount,
    hitRate,
    byCategory: {
      essential: {
        category: "essential",
        label: QUESTION_CATEGORIES.essential.label,
        hitCount,
        missCount,
        totalCount,
        hitRate,
        updatedAt: essentialRow?.updated_at || null,
      },
    },
  };
}

export async function getUserTopicHitMissFromDb(
  db,
  userKey,
  { questionsMetaMap = null } = {}
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  if (!trimmedUser) {
    const err = new Error("userKey 쿼리 파라미터 또는 Authorization: Bearer <Supabase JWT> 헤더가 필요합니다.");
    err.status = 400;
    throw err;
  }

  let logRows = [];
  try {
    const res = await db
      .prepare(
        `SELECT question_id, initial_is_correct
         FROM user_question_point_logs
         WHERE user_key = ?1`
      )
      .bind(trimmedUser)
      .all();
    logRows = res?.results || [];
  } catch {
    logRows = [];
  }

  const metaMap = questionsMetaMap instanceof Map ? new Map(questionsMetaMap) : new Map();
  const missingIds = [];
  const missingSeen = new Set();
  for (const row of logRows) {
    const qId = String(row?.question_id ?? "").trim();
    if (!qId) continue;
    if (!metaMap.has(qId) && !missingSeen.has(qId)) {
      missingSeen.add(qId);
      missingIds.push(qId);
    }
  }

  if (missingIds.length > 0) {
    const chunkSize = 80;
    for (let i = 0; i < missingIds.length; i += chunkSize) {
      const chunk = missingIds.slice(i, i + chunkSize);
      const placeholders = chunk.map((_, idx) => `?${idx + 1}`).join(", ");
      try {
        const qRes = await db
          .prepare(`SELECT id, category, topic FROM questions WHERE id IN (${placeholders})`)
          .bind(...chunk)
          .all();
        for (const qRow of qRes?.results || []) {
          const qId = String(qRow?.id ?? "").trim();
          if (qId) {
            metaMap.set(qId, {
              category: normalizeQuestionCategory(qRow.category),
              topic: String(qRow.topic ?? "").trim() || "기타",
            });
          }
        }
      } catch {
        // Ignore lookup error; items without verified metadata are excluded
      }
    }
  }

  const topicBuckets = new Map();
  let totalHit = 0;
  let totalMiss = 0;

  for (const row of logRows) {
    const qId = String(row?.question_id ?? "").trim();
    if (!qId) continue;
    const meta = metaMap.get(qId);
    if (!meta) continue;
    if (!isHitMissEligibleCategory(normalizeQuestionCategory(meta.category))) continue;

    const topicName = String(meta.topic ?? "").trim() || "기타";
    let bucket = topicBuckets.get(topicName);
    if (!bucket) {
      bucket = { topic: topicName, hitCount: 0, missCount: 0, totalCount: 0 };
      topicBuckets.set(topicName, bucket);
    }
    if (Number(row?.initial_is_correct ?? 0) === 1) {
      bucket.hitCount += 1;
      totalHit += 1;
    } else {
      bucket.missCount += 1;
      totalMiss += 1;
    }
    bucket.totalCount = bucket.hitCount + bucket.missCount;
  }

  const topics = Array.from(topicBuckets.values()).sort(
    (a, b) => b.totalCount - a.totalCount || a.topic.localeCompare(b.topic, "ko")
  );

  return {
    userKey: trimmedUser,
    eligibleCategories: [...HIT_MISS_ELIGIBLE_CATEGORIES],
    excludedCategories: [...HIT_MISS_EXCLUDED_CATEGORIES],
    totalHit,
    totalMiss,
    totalAttempts: totalHit + totalMiss,
    topics,
  };
}

export async function getUserRankFromDb(
  db,
  userKey,
  nowMs = Date.now(),
  { includeInactive = false } = {}
) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(userKey ?? "").trim();
  const todayStr = getKstDateString(nowMs);

  const [row, dailyRow, totalRow, profileRow, hitMiss] = await Promise.all([
    db
      .prepare(
        `SELECT user_key, display_name, total_points, current_streak, longest_streak,
                total_answered, total_correct, last_goal_date, last_active_date, start_day, updated_at
         FROM user_ranks WHERE user_key = ?1`
      )
      .bind(trimmedUser)
      .first(),
    db
      .prepare(
        `SELECT answered_count, correct_count, base_points, bonus_points,
                comment_count, comment_points, review_answered_count, review_points, daily_goal_completed
         FROM user_daily_progress WHERE user_key = ?1 AND activity_date = ?2`
      )
      .bind(trimmedUser, todayStr)
      .first(),
    (includeInactive
      ? db.prepare("SELECT COUNT(*) AS cnt FROM user_ranks")
      : db.prepare(
          `SELECT COUNT(*) AS cnt
           FROM user_ranks ur
           LEFT JOIN user_profiles up ON up.user_key = ur.user_key
           WHERE ${ACTIVE_RANK_ROW_SQL}`
        )
    ).first(),
    db
      .prepare("SELECT nickname, provider FROM user_profiles WHERE user_key = ?1 LIMIT 1")
      .bind(trimmedUser)
      .first(),
    getUserCategoryHitMissFromDb(db, trimmedUser),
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

  const profileNickname = profileRow?.nickname ? String(profileRow.nickname).trim() : null;
  const rawDisplayName = row?.display_name ? String(row.display_name).trim() : null;
  const identity = resolveUserIdentityFlags(trimmedUser, profileRow?.provider);
  const isActiveRow =
    Boolean(row) &&
    (totalPoints > 0 || totalAnswered > 0 || Boolean(rawDisplayName) || Boolean(profileNickname));

  let position = null;
  if (row && (includeInactive || isActiveRow)) {
    const pos = await computeRankPosition(db, totalPoints, row.updated_at, { includeInactive });
    position = pos.position;
  }

  const parsedStartDay = Number(row?.start_day);
  const startDay =
    Number.isInteger(parsedStartDay) && parsedStartDay >= 1 && parsedStartDay <= 365
      ? parsedStartDay
      : null;

  return {
    position,
    totalUsers,
    userKey: trimmedUser,
    nickname: profileNickname,
    displayName: profileNickname || maskDisplayName(row?.display_name, trimmedUser),
    provider: identity.provider,
    isAnonymous: identity.isAnonymous,
    totalPoints,
    tier: resolveRankTier(totalPoints),
    currentStreak,
    longestStreak,
    totalAnswered,
    totalCorrect,
    accuracyRate,
    startDay,
    hitMiss,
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
      reviewCount: Number(dailyRow?.review_answered_count ?? 0),
      reviewPoints: Number(dailyRow?.review_points ?? 0),
      maxDailyReviewRewardCount: RANK_RULES.maxDailyReviewRewardCount,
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

export async function getRankLeaderboardFromDb(
  db,
  { limit = 20, currentUserKey = "", includeInactive = false, nowMs = Date.now() } = {}
) {
  await ensureQuestionsSchema(db);
  const safeLimit = Math.min(100, Math.max(1, Math.trunc(Number(limit) || 20)));
  const todayStr = getKstDateString(nowMs);
  const whereClause = includeInactive ? "" : `WHERE ${ACTIVE_RANK_ROW_SQL}`;

  const [listRes, totalRow] = await Promise.all([
    db
      .prepare(
        `SELECT ur.user_key, ur.display_name, ur.total_points, ur.current_streak, ur.longest_streak,
                ur.total_answered, ur.total_correct, ur.last_goal_date, ur.last_active_date, ur.updated_at,
                up.nickname AS profile_nickname, up.provider AS profile_provider
         FROM user_ranks ur
         LEFT JOIN user_profiles up ON up.user_key = ur.user_key
         ${whereClause}
         ORDER BY ur.total_points DESC, ur.updated_at ASC
         LIMIT ?1`
      )
      .bind(safeLimit)
      .all(),
    db
      .prepare(
        includeInactive
          ? "SELECT COUNT(*) AS cnt FROM user_ranks"
          : `SELECT COUNT(*) AS cnt
             FROM user_ranks ur
             LEFT JOIN user_profiles up ON up.user_key = ur.user_key
             ${whereClause}`
      )
      .first(),
  ]);

  const totalUsers = Number(totalRow?.cnt ?? 0);
  const leaderboard = (listRes?.results || []).map((row, idx) => {
    const totalPoints = Number(row.total_points ?? 0);
    const totalAnswered = Number(row.total_answered ?? 0);
    const totalCorrect = Number(row.total_correct ?? 0);
    const accuracyRate = totalAnswered > 0 ? roundOneDecimal((totalCorrect / totalAnswered) * 100) : 0;
    const profileNickname = row.profile_nickname ? String(row.profile_nickname).trim() : null;
    const identity = resolveUserIdentityFlags(row.user_key, row.profile_provider);
    return {
      position: idx + 1,
      userKey: row.user_key,
      nickname: profileNickname,
      displayName: profileNickname || maskDisplayName(row.display_name, row.user_key),
      provider: identity.provider,
      isAnonymous: identity.isAnonymous,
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
    myRank = await getUserRankFromDb(db, trimmedUser, nowMs, { includeInactive });
  }

  return {
    totalUsers,
    includeInactive: Boolean(includeInactive),
    leaderboard,
    myRank,
    rules: RANK_RULES,
    tiers: RANK_TIERS,
  };
}

export async function mergeGuestUserDataInDb(
  db,
  { fromUserKey, toUserKey, email = null, provider = null }
) {
  await ensureQuestionsSchema(db);
  const srcKey = String(fromUserKey ?? "").trim();
  const dstKey = String(toUserKey ?? "").trim();

  if (!srcKey || !dstKey) {
    const err = new Error("fromUserKey와 정식 로그인 사용자 식별자(sub)가 모두 필요합니다.");
    err.status = 400;
    throw err;
  }
  if (srcKey === dstKey) {
    const err = new Error("동일한 계정으로는 병합할 수 없습니다.");
    err.status = 400;
    throw err;
  }

  // 보안 검증: 정식(비익명) 계정은 다른 사용자가 게스트로 병합할 수 없도록 차단
  const srcProfile = await getUserProfileFromDb(db, srcKey);
  if (
    srcProfile &&
    srcProfile.provider &&
    srcProfile.provider !== "anonymous" &&
    srcProfile.provider !== "guest"
  ) {
    const err = new Error("이미 정식 계정으로 등록된 사용자는 게스트 기록 병합 대상이 될 수 없습니다.");
    err.status = 403;
    throw err;
  }
  if (srcProfile && srcProfile.email) {
    const err = new Error("이메일이 연결된 정식 계정은 게스트 기록 병합 대상이 될 수 없습니다.");
    err.status = 403;
    throw err;
  }

  const [dstProfile, srcRank, dstRank, srcDailyRes, dstDailyRes] = await Promise.all([
    getUserProfileFromDb(db, dstKey),
    db
      .prepare(
        `SELECT user_key, display_name, total_points, current_streak, longest_streak,
                total_answered, total_correct, last_goal_date, last_active_date, start_day
         FROM user_ranks WHERE user_key = ?1`
      )
      .bind(srcKey)
      .first(),
    db
      .prepare(
        `SELECT user_key, display_name, total_points, current_streak, longest_streak,
                total_answered, total_correct, last_goal_date, last_active_date, start_day
         FROM user_ranks WHERE user_key = ?1`
      )
      .bind(dstKey)
      .first(),
    db
      .prepare(
        `SELECT activity_date, answered_count, correct_count, base_points, bonus_points,
                comment_count, comment_points, review_answered_count, review_points, daily_goal_completed
         FROM user_daily_progress WHERE user_key = ?1`
      )
      .bind(srcKey)
      .all(),
    db
      .prepare(
        `SELECT activity_date, answered_count, correct_count, base_points, bonus_points,
                comment_count, comment_points, review_answered_count, review_points, daily_goal_completed
         FROM user_daily_progress WHERE user_key = ?1`
      )
      .bind(dstKey)
      .all(),
  ]);

  const [subCountRow, favCountRow, reactCountRow, commentCountRow] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS cnt FROM submissions WHERE user_key = ?1").bind(srcKey).first(),
    db.prepare("SELECT COUNT(*) AS cnt FROM favorites WHERE user_key = ?1").bind(srcKey).first(),
    db.prepare("SELECT COUNT(*) AS cnt FROM question_reactions WHERE user_key = ?1").bind(srcKey).first(),
    db.prepare("SELECT COUNT(*) AS cnt FROM question_comments WHERE user_key = ?1").bind(srcKey).first(),
  ]);

  const targetAuthorName =
    dstProfile?.nickname ||
    dstRank?.display_name ||
    srcProfile?.nickname ||
    srcRank?.display_name ||
    null;

  const statements = [
    db.prepare("UPDATE submissions SET user_key = ?1 WHERE user_key = ?2").bind(dstKey, srcKey),
    db
      .prepare(
        `INSERT INTO user_question_point_logs (
           user_key, question_id, initial_awarded_at, initial_is_correct, initial_points,
           last_review_reward_date, review_reward_count, total_review_points
         )
         SELECT ?1, question_id, initial_awarded_at, initial_is_correct, initial_points,
                last_review_reward_date, review_reward_count, total_review_points
         FROM user_question_point_logs
         WHERE user_key = ?2
         ON CONFLICT(user_key, question_id) DO UPDATE SET
           initial_is_correct = MAX(user_question_point_logs.initial_is_correct, excluded.initial_is_correct),
           initial_points = MAX(user_question_point_logs.initial_points, excluded.initial_points),
           last_review_reward_date = CASE
             WHEN excluded.last_review_reward_date IS NOT NULL
              AND (user_question_point_logs.last_review_reward_date IS NULL
                   OR excluded.last_review_reward_date > user_question_point_logs.last_review_reward_date)
             THEN excluded.last_review_reward_date
             ELSE user_question_point_logs.last_review_reward_date
           END,
           review_reward_count = user_question_point_logs.review_reward_count + excluded.review_reward_count,
           total_review_points = user_question_point_logs.total_review_points + excluded.total_review_points`
      )
      .bind(dstKey, srcKey),
    db.prepare("DELETE FROM user_question_point_logs WHERE user_key = ?1").bind(srcKey),
    db
      .prepare(
        `INSERT INTO user_category_hit_miss (
           user_key, category, hit_count, miss_count, updated_at
         )
         SELECT ?1, category, hit_count, miss_count, updated_at
         FROM user_category_hit_miss
         WHERE user_key = ?2
         ON CONFLICT(user_key, category) DO UPDATE SET
           hit_count = user_category_hit_miss.hit_count + excluded.hit_count,
           miss_count = user_category_hit_miss.miss_count + excluded.miss_count,
           updated_at = datetime('now')`
      )
      .bind(dstKey, srcKey),
    db.prepare("DELETE FROM user_category_hit_miss WHERE user_key = ?1").bind(srcKey),
    db
      .prepare(
        `INSERT OR IGNORE INTO favorites (user_key, question_id, created_at)
         SELECT ?1, question_id, created_at FROM favorites WHERE user_key = ?2`
      )
      .bind(dstKey, srcKey),
    db.prepare("DELETE FROM favorites WHERE user_key = ?1").bind(srcKey),
    db
      .prepare(
        `INSERT OR IGNORE INTO question_reactions (question_id, user_key, reaction, created_at)
         SELECT question_id, ?1, reaction, created_at FROM question_reactions WHERE user_key = ?2`
      )
      .bind(dstKey, srcKey),
    db.prepare("DELETE FROM question_reactions WHERE user_key = ?1").bind(srcKey),
    db
      .prepare(
        `UPDATE question_comments
         SET user_key = ?1, author_name = COALESCE(?3, author_name)
         WHERE user_key = ?2`
      )
      .bind(dstKey, srcKey, targetAuthorName),
    db
      .prepare("UPDATE user_fcm_tokens SET user_key = ?1, updated_at = datetime('now') WHERE user_key = ?2")
      .bind(dstKey, srcKey),
    db
      .prepare(
        `INSERT OR IGNORE INTO user_notification_settings (user_key, notifications_enabled, topics_json, permission_status, updated_at)
         SELECT ?1, notifications_enabled, topics_json, permission_status, updated_at
         FROM user_notification_settings WHERE user_key = ?2`
      )
      .bind(dstKey, srcKey),
    db.prepare("DELETE FROM user_notification_settings WHERE user_key = ?1").bind(srcKey),
  ];

  // Merge user_ranks
  let mergedRank = false;
  if (srcRank) {
    mergedRank = true;
    const totalPoints = Number(dstRank?.total_points ?? 0) + Number(srcRank.total_points ?? 0);
    const currentStreak = Math.max(Number(dstRank?.current_streak ?? 0), Number(srcRank.current_streak ?? 0));
    const longestStreak = Math.max(Number(dstRank?.longest_streak ?? 0), Number(srcRank.longest_streak ?? 0));
    const totalAnswered = Number(dstRank?.total_answered ?? 0) + Number(srcRank.total_answered ?? 0);
    const totalCorrect = Number(dstRank?.total_correct ?? 0) + Number(srcRank.total_correct ?? 0);
    const lastGoalDate =
      [dstRank?.last_goal_date, srcRank.last_goal_date].filter(Boolean).sort().pop() || null;
    const lastActiveDate =
      [dstRank?.last_active_date, srcRank.last_active_date].filter(Boolean).sort().pop() || null;
    const startDay = dstRank?.start_day ?? srcRank.start_day ?? null;
    const displayName = dstProfile?.nickname || dstRank?.display_name || srcRank.display_name || null;

    statements.push(
      db
        .prepare(
          `INSERT INTO user_ranks (
             user_key, display_name, total_points, current_streak, longest_streak,
             total_answered, total_correct, last_goal_date, last_active_date, start_day, updated_at
           ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, datetime('now'))
           ON CONFLICT(user_key) DO UPDATE SET
             display_name = COALESCE(excluded.display_name, user_ranks.display_name),
             total_points = excluded.total_points,
             current_streak = excluded.current_streak,
             longest_streak = excluded.longest_streak,
             total_answered = excluded.total_answered,
             total_correct = excluded.total_correct,
             last_goal_date = excluded.last_goal_date,
             last_active_date = excluded.last_active_date,
             start_day = COALESCE(user_ranks.start_day, excluded.start_day),
             updated_at = datetime('now')`
        )
        .bind(
          dstKey,
          displayName,
          totalPoints,
          currentStreak,
          longestStreak,
          totalAnswered,
          totalCorrect,
          lastGoalDate,
          lastActiveDate,
          startDay
        ),
      db.prepare("DELETE FROM user_ranks WHERE user_key = ?1").bind(srcKey)
    );
  }

  // Merge user_daily_progress
  const dstDailyByDate = new Map();
  for (const row of dstDailyRes?.results || []) {
    dstDailyByDate.set(String(row.activity_date), row);
  }
  for (const row of srcDailyRes?.results || []) {
    const dateKey = String(row.activity_date);
    const existing = dstDailyByDate.get(dateKey);
    const answeredCount = Number(existing?.answered_count ?? 0) + Number(row.answered_count ?? 0);
    const correctCount = Number(existing?.correct_count ?? 0) + Number(row.correct_count ?? 0);
    const basePoints = Number(existing?.base_points ?? 0) + Number(row.base_points ?? 0);
    const bonusPoints = Number(existing?.bonus_points ?? 0) + Number(row.bonus_points ?? 0);
    const commentCount = Number(existing?.comment_count ?? 0) + Number(row.comment_count ?? 0);
    const commentPoints = Number(existing?.comment_points ?? 0) + Number(row.comment_points ?? 0);
    const reviewAnsweredCount =
      Number(existing?.review_answered_count ?? 0) + Number(row.review_answered_count ?? 0);
    const reviewPoints = Number(existing?.review_points ?? 0) + Number(row.review_points ?? 0);
    const goalCompleted =
      Number(existing?.daily_goal_completed ?? 0) || Number(row.daily_goal_completed ?? 0) ? 1 : 0;

    statements.push(
      db
        .prepare(
          `INSERT INTO user_daily_progress (
             user_key, activity_date, answered_count, correct_count,
             base_points, bonus_points, comment_count, comment_points,
             review_answered_count, review_points, daily_goal_completed, updated_at
           ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, datetime('now'))
           ON CONFLICT(user_key, activity_date) DO UPDATE SET
             answered_count = excluded.answered_count,
             correct_count = excluded.correct_count,
             base_points = excluded.base_points,
             bonus_points = excluded.bonus_points,
             comment_count = excluded.comment_count,
             comment_points = excluded.comment_points,
             review_answered_count = excluded.review_answered_count,
             review_points = excluded.review_points,
             daily_goal_completed = excluded.daily_goal_completed,
             updated_at = datetime('now')`
        )
        .bind(
          dstKey,
          dateKey,
          answeredCount,
          correctCount,
          basePoints,
          bonusPoints,
          commentCount,
          commentPoints,
          reviewAnsweredCount,
          reviewPoints,
          goalCompleted
        )
    );
  }
  if ((srcDailyRes?.results || []).length > 0) {
    statements.push(
      db.prepare("DELETE FROM user_daily_progress WHERE user_key = ?1").bind(srcKey)
    );
  }

  // Carry over anonymous nickname if destination account has no nickname yet
  let transferredNickname = null;
  if (srcProfile && srcProfile.nickname && (!dstProfile || !dstProfile.nickname)) {
    transferredNickname = srcProfile.nickname;
    statements.push(
      db.prepare("DELETE FROM user_profiles WHERE user_key = ?1").bind(srcKey),
      db
        .prepare(
          `INSERT INTO user_profiles (
             user_key, nickname, nickname_normalized, email, provider, needs_nickname_setup, ad_mode_enabled, created_at, updated_at
           ) VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6, datetime('now'), datetime('now'))
           ON CONFLICT(user_key) DO UPDATE SET
             nickname = COALESCE(NULLIF(TRIM(user_profiles.nickname), ''), excluded.nickname),
             nickname_normalized = COALESCE(user_profiles.nickname_normalized, excluded.nickname_normalized),
             email = COALESCE(excluded.email, user_profiles.email),
             provider = COALESCE(excluded.provider, user_profiles.provider),
             needs_nickname_setup = 0,
             ad_mode_enabled = CASE
               WHEN user_profiles.ad_mode_enabled = 1 OR excluded.ad_mode_enabled = 1 THEN 1
               ELSE 0
             END,
             updated_at = datetime('now')`
        )
        .bind(
          dstKey,
          srcProfile.nickname,
          String(srcProfile.nickname).trim().replace(/\s+/g, " ").toLowerCase(),
          email ? String(email).trim() : null,
          provider ? String(provider).trim() : null,
          srcProfile.adModeEnabled ? 1 : 0
        )
    );
  } else if (srcProfile) {
    statements.push(db.prepare("DELETE FROM user_profiles WHERE user_key = ?1").bind(srcKey));
  }

  await db.batch(statements);

  const updatedRank = await getUserRankFromDb(db, dstKey).catch(() => null);
  return {
    fromUserKey: srcKey,
    toUserKey: dstKey,
    merged: {
      submissions: Number(subCountRow?.cnt ?? 0),
      favorites: Number(favCountRow?.cnt ?? 0),
      reactions: Number(reactCountRow?.cnt ?? 0),
      comments: Number(commentCountRow?.cnt ?? 0),
      rank: mergedRank,
      dailyProgressDays: (srcDailyRes?.results || []).length,
      transferredNickname,
    },
    rank: updatedRank,
  };
}

export const SUPPORTED_AI_MODELS = [
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    description: "빠른 응답 속도와 경제적인 비용, 4지선다 경매 퀴즈 및 학습 정보 생성 최적화 (기본 권장)",
    isDefault: true,
  },
  {
    id: "gemini-helium",
    name: "Gemini Helium",
    description: "일반 텍스트·용어 사전·학습 요약에 최적화된 균형형 Flash 모델",
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    description: "경량 고속 추론 및 출제 모델",
  },
  {
    id: "gemini-3.8-flash",
    name: "Gemini 3.8 Flash",
    description: "복합 권리분석 및 심화 법리 문제에 뛰어난 모델",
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

export async function getCommentReplyPushTargetInDb(db, parentUserKey) {
  await ensureQuestionsSchema(db);
  const trimmedUser = String(parentUserKey ?? "").trim();
  if (!trimmedUser) {
    return { eligible: false, tokens: [] };
  }

  const [settingsRow, tokensRes] = await Promise.all([
    db
      .prepare(
        `SELECT notifications_enabled, topics_json
         FROM user_notification_settings
         WHERE user_key = ?1
         LIMIT 1`
      )
      .bind(trimmedUser)
      .first(),
    db
      .prepare(
        `SELECT fcm_token
         FROM user_fcm_tokens
         WHERE user_key = ?1 AND is_active = 1
         ORDER BY updated_at DESC, id DESC`
      )
      .bind(trimmedUser)
      .all(),
  ]);

  if (!settingsRow || Number(settingsRow.notifications_enabled) !== 1) {
    return { eligible: false, tokens: [] };
  }

  let parsedTopics = null;
  if (settingsRow.topics_json) {
    try {
      const obj = JSON.parse(settingsRow.topics_json);
      if (obj && typeof obj === "object" && !Array.isArray(obj)) {
        parsedTopics = obj;
      }
    } catch {
      parsedTopics = null;
    }
  }
  const topics = normalizeFcmTopicsConsentMap(undefined, parsedTopics);
  if (topics.comment !== true) {
    return { eligible: false, tokens: [] };
  }

  const tokens = (tokensRes?.results || [])
    .map((r) => String(r.fcm_token ?? "").trim())
    .filter(Boolean);

  return {
    eligible: tokens.length > 0,
    tokens,
  };
}

export async function deactivateFcmTokensInDb(db, tokens = []) {
  await ensureQuestionsSchema(db);
  const cleanTokens = [
    ...new Set(
      (Array.isArray(tokens) ? tokens : [])
        .map((t) => String(t ?? "").trim())
        .filter(Boolean)
    ),
  ];
  if (cleanTokens.length === 0) return 0;

  let updated = 0;
  const CHUNK = 50;
  for (let i = 0; i < cleanTokens.length; i += CHUNK) {
    const chunk = cleanTokens.slice(i, i + CHUNK);
    const placeholders = chunk.map((_, idx) => `?${idx + 1}`).join(", ");
    const res = await db
      .prepare(
        `UPDATE user_fcm_tokens
         SET is_active = 0, updated_at = datetime('now')
         WHERE fcm_token IN (${placeholders})`
      )
      .bind(...chunk)
      .run();
    updated += Number(res?.meta?.changes ?? 0);
  }
  return updated;
}

export function getKstDateAndHourInfo(nowMs = Date.now()) {
  const kstDateObj = new Date(nowMs + 9 * 60 * 60 * 1000);
  const kstDate = kstDateObj.toISOString().slice(0, 10);
  const kstHour = kstDateObj.getUTCHours();
  const kstMinute = kstDateObj.getUTCMinutes();
  const kstMidnightUtcMs = Date.parse(`${kstDate}T00:00:00+09:00`);
  const kstDayStartUtcSqlite = new Date(kstMidnightUtcMs)
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");
  return {
    kstDate,
    kstHour,
    kstMinute,
    kstDayStartUtcSqlite,
  };
}

export async function getDailyReminderPushCandidatesFromDb(
  db,
  { kstDate, kstDayStartUtcSqlite, limit = 300 }
) {
  await ensureQuestionsSchema(db);
  const safeLimit = Math.min(1000, Math.max(1, Math.trunc(Number(limit) || 300)));

  const res = await db
    .prepare(
      `SELECT uns.user_key, uns.topics_json, uft.fcm_token
       FROM user_notification_settings uns
       INNER JOIN user_fcm_tokens uft
         ON uft.user_key = uns.user_key
        AND uft.is_active = 1
       WHERE uns.notifications_enabled = 1
         AND NOT EXISTS (
           SELECT 1 FROM submissions s
           WHERE s.user_key = uns.user_key
             AND s.created_at >= ?1
         )
         AND NOT EXISTS (
           SELECT 1 FROM fcm_reminder_logs r
           WHERE r.user_key = uns.user_key
             AND r.reminder_date = ?2
         )
       LIMIT ?3`
    )
    .bind(kstDayStartUtcSqlite, kstDate, safeLimit)
    .all();

  const grouped = new Map();
  for (const row of res?.results || []) {
    const userKey = String(row.user_key ?? "").trim();
    const token = String(row.fcm_token ?? "").trim();
    if (!userKey || !token) continue;

    let parsedTopics = null;
    if (row.topics_json) {
      try {
        const obj = JSON.parse(row.topics_json);
        if (obj && typeof obj === "object" && !Array.isArray(obj)) {
          parsedTopics = obj;
        }
      } catch {
        parsedTopics = null;
      }
    }
    const topics = normalizeFcmTopicsConsentMap(undefined, parsedTopics);
    if (topics.today_question !== true) continue;

    let entry = grouped.get(userKey);
    if (!entry) {
      entry = { userKey, tokens: [] };
      grouped.set(userKey, entry);
    }
    entry.tokens.push(token);
  }

  return Array.from(grouped.values());
}

export async function recordDailyReminderSentInDb(db, kstDate, userEntries = []) {
  await ensureQuestionsSchema(db);
  if (!kstDate || !Array.isArray(userEntries) || userEntries.length === 0) return 0;

  const statements = userEntries
    .filter((e) => e?.userKey)
    .map((e) =>
      db
        .prepare(
          `INSERT INTO fcm_reminder_logs (user_key, reminder_date, sent_count, sent_at)
           VALUES (?1, ?2, ?3, datetime('now'))
           ON CONFLICT(user_key, reminder_date) DO UPDATE SET
             sent_count = fcm_reminder_logs.sent_count + excluded.sent_count,
             sent_at = datetime('now')`
        )
        .bind(String(e.userKey), String(kstDate), Math.max(1, Number(e.sentCount) || 1))
    );

  let recorded = 0;
  const CHUNK = 50;
  for (let i = 0; i < statements.length; i += CHUNK) {
    await db.batch(statements.slice(i, i + CHUNK));
    recorded += Math.min(CHUNK, statements.length - i);
  }
  return recorded;
}

// (Glossary normalization & validation helpers moved earlier for question ingestion hooks)

export const SEED_GLOSSARY_TERMS = [
  {
    term: "말소기준권리",
    category: "권리분석",
    summary: "경매 낙찰 시 등기부상 권리가 소멸되는지 인수되는지를 가르는 기준이 되는 최선순위 권리입니다.",
    meaning: "부동산 경매에서 매각으로 소멸하는 권리와 매수인(낙찰자)이 떠안아야 하는 권리를 구분하는 기준 권리입니다. (근)저당권, (가)압류, 담보가등기, 경매개시결정등기, 배당요구한 선순위 전세권 중 등기 접수일이 가장 빠른 권리가 말소기준권리가 됩니다.",
    easyExplanation: "등기부에 줄지어 있는 여러 권리들 가운데 '여기서부터 아래는 경매로 다 지워집니다'라고 선을 그어주는 기준선입니다. 기준선보다 날짜가 빠른 권리는 살아남아 낙찰자가 인수할 수 있고, 기준선과 같거나 늦은 권리는 경매 후 말소됩니다.",
    auctionPoint: "말소기준권리보다 앞선 선순위 임차인, 선순위 가처분, 선순위 전세권(배당요구 미신청)이 있는 경우 낙찰자가 추가 인수 부담을 질 수 있으므로 등기부등본과 매각물건명세서를 반드시 대조해야 합니다.",
    example: "1순위 근저당(2021.3.1), 2순위 임차인 전입(2021.5.1), 3순위 가압류(2022.1.1)라면 1순위 근저당이 말소기준권리가 되어 2·3순위는 소멸합니다.",
    relatedTerms: ["인수주의", "소멸주의", "대항력", "선순위임차인"],
  },
  {
    term: "대항력",
    category: "임대차",
    summary: "임차인이 집주인이 바뀌더라도 계약 기간 동안 거주하고 보증금을 돌려받을 때까지 버틸 수 있는 법적 힘입니다.",
    meaning: "주택임대차보호법상 임차인이 주택의 인도(실제 점유·입주)와 주민등록(전입신고)을 마친 때 그 다음 날 오전 0시부터 제3자(경매 낙찰자, 새 집주인 등)에게 임대차의 효력을 주장할 수 있는 권리입니다.",
    easyExplanation: "집이 경매로 다른 사람에게 넘어가도 '나는 이미 전입신고하고 살고 있으니 보증금을 다 받기 전에는 못 나간다'고 당당히 주장할 수 있는 방패입니다. 전입신고한 당일이 아니라 다음 날 0시부터 효력이 생긴다는 점이 핵심입니다.",
    auctionPoint: "대항력 발생 시점(전입신고 익일 0시)이 말소기준권리 접수일보다 빠르면 '선순위 대항력'이 되어, 보증금을 전액 배당받지 못하면 잔여 보증금을 낙찰자가 인수합니다.",
    example: "3월 10일 입주 및 전입신고를 마쳤다면 대항력은 3월 11일 0시에 발생합니다. 같은 날 3월 10일에 근저당이 설정되었다면 근저당이 먼저 접수되어 선순위가 됩니다.",
    relatedTerms: ["우선변제권", "말소기준권리", "선순위임차인", "확정일자"],
  },
  {
    term: "우선변제권",
    category: "임대차",
    summary: "경매 배당 절차에서 후순위 권리자나 일반 채권자보다 먼저 보증금을 배당받을 수 있는 권리입니다.",
    meaning: "임차인이 대항요건(점유 + 전입신고)과 임대차계약서상의 확정일자를 모두 갖춘 경우, 경매 또는 공매 시 임차주택의 환가대금에서 후순위 권리자보다 우선하여 보증금을 변제받을 수 있는 권리입니다.",
    easyExplanation: "경매로 집이 팔린 돈(배당금)을 채권자들에게 나누어 줄 때, 내 순서가 오면 나보다 늦게 들어온 사람들보다 먼저 보증금을 챙겨 받을 수 있는 '순번표'입니다.",
    auctionPoint: "우선변제권이 있어도 경매에서 배당을 받으려면 반드시 '배당요구종기' 안에 법원에 배당요구를 신청해야 합니다. 배당요구를 안 하면 배당에서 제외됩니다.",
    example: "전입신고(3.10)와 확정일자(3.10)를 모두 마친 임차인은 대항력 발생일(3.11 0시) 기준으로 배당 순위를 인정받습니다.",
    relatedTerms: ["대항력", "최우선변제권", "배당요구종기", "확정일자"],
  },
  {
    term: "최우선변제권",
    category: "임대차",
    summary: "소액임차인이 다른 담보물권자보다도 가장 먼저 보증금 중 일정 금액을 돌려받을 수 있는 권리입니다.",
    meaning: "주택임대차보호법이 정한 소액임차인 기준 보증금 이하에 해당하는 임차인이 경매개시결정 등기 전까지 대항요건(점유·전입신고)을 갖추면, 선순위 저당권 등보다도 우선해 일정 금액(최우선변제금)을 배당받는 제도입니다.",
    easyExplanation: "보증금이 적은 세입자를 보호하기 위해, 은행(근저당)보다도 맨 앞줄에서 최소한의 보증금을 먼저 챙겨주는 특별 보호 장치입니다.",
    auctionPoint: "소액임차인 여부와 최우선변제 한도는 임차인 전입일이 아니라 '최선순위 담보물권(근저당 등) 설정일' 기준 법령을 따라야 하며, 낙찰가(주택가액)의 1/2 범위 내에서만 배당됩니다.",
    example: "선순위 근저당 설정 당시 지역 기준 소액임차인에 해당하고 경매개시결정 전에 전입신고했다면 확정일자가 없어도 배당요구 시 일정액을 최우선 배당받습니다.",
    relatedTerms: ["우선변제권", "대항력", "배당요구종기"],
  },
  {
    term: "배당요구종기",
    category: "경매절차",
    summary: "채권자나 임차인이 경매 배당금을 받기 위해 법원에 배당요구서를 제출해야 하는 최종 마감일입니다.",
    meaning: "민사집행법상 경매개시결정에 따른 압류 효력이 생긴 뒤 집행법원이 정하여 공고하는 날짜로, 배당요구가 필요한 채권자·임차인은 이 날까지 법원에 배당요구를 해야 배당에 참여할 수 있습니다.",
    easyExplanation: "'경매로 나온 돈을 나눠 받고 싶은 사람은 이 날짜까지 꼭 신청하세요'라고 법원이 정해둔 마감 기한입니다. 이 날짜가 지나면 신청해도 배당을 못 받습니다.",
    auctionPoint: "대항력 있는 선순위 임차인이 배당요구종기 내에 배당요구를 했는지 여부에 따라, 낙찰자가 보증금을 인수할지 여부가 결정되므로 매각물건명세서의 배당요구종기와 임차인 배당요구일을 반드시 확인해야 합니다.",
    example: "선순위 임차인이 배당요구종기를 하루 넘겨 배당요구하면 배당받지 못하고, 낙찰자가 보증금을 인수해야 할 수 있습니다.",
    relatedTerms: ["선순위임차인", "우선변제권", "매각물건명세서"],
  },
  {
    term: "임차권등기명령",
    category: "임대차",
    summary: "계약이 끝났는데 보증금을 못 받은 세입자가 이사를 가도 대항력과 우선변제권을 유지시켜 주는 제도입니다.",
    meaning: "임대차 종료 후 보증금을 반환받지 못한 임차인이 법원의 결정을 받아 등기부에 임차권을 등기하는 절차입니다. 등기가 완료되면 점유를 옮기고 전출하더라도 기존 대항력과 우선변제권이 그대로 유지됩니다.",
    easyExplanation: "집주인이 보증금을 안 돌려줘서 이사를 가야 할 때, 내 권리(전입·확정일자)가 사라지지 않도록 등기부에 도장을 찍어두고 마음 편히 이사할 수 있게 해주는 장치입니다.",
    auctionPoint: "임차권등기명령이 등기된 물건은 집주인이 보증금을 주지 못해 분쟁 중이라는 신호이며, 임차권등기자는 별도 배당요구를 하지 않아도 당연히 배당받는 채권자로 취급되는 경우가 많습니다.",
    example: "보증금 미반환으로 임차권등기를 마친 뒤 이사 간 임차인은 기존 전입일 기준으로 여전히 선순위 대항력을 유지합니다.",
    relatedTerms: ["대항력", "우선변제권", "선순위임차인"],
  },
  {
    term: "선순위임차인",
    category: "권리분석",
    summary: "말소기준권리보다 먼저 대항력을 갖춘 세입자로, 낙찰자의 인수 위험을 판단할 때 가장 중요한 대상입니다.",
    meaning: "등기부상 말소기준권리보다 앞선 일자에 주택 인도와 전입신고를 마쳐 대항력을 취득한 임차인을 말합니다.",
    easyExplanation: "경매의 기준선(말소기준권리)보다 먼저 집에서 살고 있던 세입자입니다. 경매로 보증금을 다 못 받으면 새 집주인(낙찰자)에게 보증금을 내놓으라고 요구할 수 있어 꼼꼼히 따져야 합니다.",
    auctionPoint: "선순위 임차인이 배당요구를 했는지, 했다면 배당순위로 보증금 전액을 배당받을 수 있는지(낙찰가 대비 배당 시뮬레이션) 확인해야 미배당 잔액 인수를 피할 수 있습니다.",
    example: "보증금 2억 원인 선순위 임차인이 배당요구했으나 선순위 배당 후 1억 5천만 원만 배당받았다면, 나머지 5천만 원은 낙찰자가 떠안아야 합니다.",
    relatedTerms: ["말소기준권리", "대항력", "인수주의", "배당요구종기"],
  },
  {
    term: "후순위권리",
    category: "권리분석",
    summary: "말소기준권리보다 늦게 설정되어 경매 낙찰 시 등기부에서 모두 지워지는(소멸하는) 권리입니다.",
    meaning: "부동산 등기부상 말소기준권리보다 접수 일자·순위가 뒤처지는 근저당권, 가압류, 가처분, 전세권, 임차권 등을 말합니다.",
    easyExplanation: "기준선 아래에 줄 서 있는 권리들로, 경매 낙찰자가 잔금을 납부하면 법원이 알아서 등기부에서 깨끗하게 지워주는 권리입니다.",
    auctionPoint: "후순위 임차인은 대항력이 없어 낙찰자에게 보증금을 요구할 수 없지만, 배당으로 보증금을 다 못 받은 점유자는 명도 저항이 있을 수 있으므로 명도 협상 계획을 세워야 합니다.",
    example: "1순위 근저당 이후에 설정된 2순위 가압류, 3순위 전세권, 4순위 임차인은 모두 매각으로 말소됩니다.",
    relatedTerms: ["말소기준권리", "소멸주의", "선순위임차인"],
  },
  {
    term: "인수주의",
    category: "권리분석",
    summary: "경매로 낙찰받은 매수인이 부동산 위의 기존 권리나 채무를 지우지 않고 그대로 떠안아야 하는 원칙입니다.",
    meaning: "부동산 매각 시 매각대금 납부 후에도 소멸하지 않고 매수인(낙찰자)에게 그대로 승계·부담되는 권리 처리 원칙입니다.",
    easyExplanation: "경매로 물건을 사면서 '기존에 남아있는 권리나 빚까지 내가 같이 떠안고 사야 하는 규칙'입니다. 이 금액을 계산하지 않고 입찰하면 예상보다 훨씬 비싸게 사는 꼴이 됩니다.",
    auctionPoint: "인수되는 선순위 임차인 보증금, 선순위 가처분, 유치권, 법정지상권 등은 낙찰가 외 추가 비용이므로 입찰가 산정 시 반드시 차감해야 합니다.",
    example: "인수 보증금이 1억 원인 물건의 시세가 5억 원이라면 입찰 상한가는 추가 비용과 수익을 감안해 4억 원 미만으로 계산해야 합니다.",
    relatedTerms: ["소멸주의", "말소기준권리", "선순위임차인"],
  },
  {
    term: "소멸주의",
    category: "권리분석",
    summary: "경매 낙찰로 매각대금을 내면 해당 부동산의 저당권 등 기존 부담 권리가 소멸되는 원칙입니다.",
    meaning: "경매에서 매수인이 매각대금을 완납하면 말소기준권리와 그 이후의 후순위 담보물권·압류 등이 모두 소멸하여 깨끗한 소유권을 취득하게 되는 원칙입니다.",
    easyExplanation: "경매가 끝나면 집 위에 붙어 있던 복잡한 빚과 권리들이 한꺼번에 싹 지워져서 깨끗한 집을 넘겨받는 규칙입니다.",
    auctionPoint: "금전 채권(근저당, 압류, 가압류, 담보가등기 등)은 원칙적으로 소멸주의 대상이므로 후순위에 아무리 많은 가압류가 붙어 있어도 낙찰 후 말소촉탁으로 정리됩니다.",
    example: "등기부에 근저당 3건과 가압류 5건이 있더라도 모두 소멸주의에 해당하면 낙찰 후 말소됩니다.",
    relatedTerms: ["인수주의", "말소기준권리", "후순위권리"],
  },
  {
    term: "유치권",
    category: "권리분석",
    summary: "물건에 대해 공사비 등을 받지 못한 채권자가 돈을 받을 때까지 물건을 점유하고 인도를 거절할 수 있는 권리입니다.",
    meaning: "민법상 타인의 물건 또는 유가증권을 점유한 자가 그 물건에 관하여 생긴 채권(공사대금, 수리비 등)이 변제기에 있는 경우 변제를 받을 때까지 물건을 유치(점유)할 수 있는 법정담보물권입니다.",
    easyExplanation: "건물을 지어주거나 수리했는데 돈을 못 받은 공사업자가 '밀린 공사비를 줄 때까지 이 건물을 넘겨줄 수 없다'며 현장을 지키고 버틸 수 있는 강력한 권리입니다.",
    auctionPoint: "유치권은 등기부에 나타나지 않고 경매로도 소멸하지 않아 매수인이 인수합니다. 다만 실제 적법한 점유가 계속되고 있는지, 채권이 해당 부동산과 직접 견련성이 있는지 현장 조사로 진위(허위 유치권 여부)를 가려야 합니다.",
    example: "신축 빌라 인테리어 업자가 대금을 받지 못해 입주 전부터 출입문을 잠그고 현수막을 걸어 점유를 유지하는 경우 진정 유치권 가능성이 높습니다.",
    relatedTerms: ["법정지상권", "인수주의", "매각물건명세서"],
  },
  {
    term: "법정지상권",
    category: "권리분석",
    summary: "토지와 건물의 소유자가 경매 등으로 달라졌을 때 건물 소유자가 건물을 철거하지 않고 땅을 쓸 수 있는 법적 권리입니다.",
    meaning: "저당권 설정 당시 동일인 소유였던 토지와 건물이 경매 등의 사유로 소유자가 각각 달라지게 된 경우, 건물의 존속을 위해 법률 규정에 의해 당연히 성립하는 지상권입니다.",
    easyExplanation: "원래 한 사람 거였던 땅과 건물 중 땅만(또는 건물만) 경매로 팔려 주인이 바뀌었을 때, 건물 주인이 '내 건물 부수지 말고 땅 좀 계속 쓰게 해달라'고 법적으로 보장받는 권리입니다.",
    auctionPoint: "토지만 낙찰받았는데 건물에 법정지상권이 성립하면 건물을 철거시킬 수 없고 지료(땅 사용료)만 청구할 수 있어 토지 활용이 크게 제한됩니다.",
    example: "A가 본인 땅 위에 건물을 짓고 토지에만 근저당을 설정했다가 토지가 경매로 B에게 낙찰되면, 건물 소유자 A는 법정지상권을 취득할 수 있습니다.",
    relatedTerms: ["유치권", "인수주의", "제시외건물"],
  },
  {
    term: "가압류",
    category: "등기·물권",
    summary: "채권자가 소송 중 채무자가 재산을 몰래 팔거나 빼돌리지 못하도록 임시로 재산을 묶어두는 보전처분입니다.",
    meaning: "금전채권이나 금전으로 환산할 수 있는 채권의 집행을 보전하기 위해 미리 채무자의 부동산 등을 처분하지 못하게 동결하는 법원의 결정입니다.",
    easyExplanation: "빌려준 돈을 받기 위해 소송하는 동안 집주인이 집을 팔고 도망가지 못하도록 등기부에 '임시 자물쇠'를 채워두는 것입니다.",
    auctionPoint: "가압류는 금전채권이므로 경매에서 말소기준권리가 될 수 있으며 원칙적으로 매각 시 말소됩니다. 단, 전소유자(종전 소유자)의 가압류가 붙은 상태에서 집을 산 현소유자가 경매에 넘겨진 경우 등 특수한 인수 예외는 주의해야 합니다.",
    example: "A 소유의 아파트에 1순위 가압류 등기 후 다른 채권이 없다면 이 가압류가 말소기준권리가 됩니다.",
    relatedTerms: ["말소기준권리", "가처분", "소멸주의"],
  },
  {
    term: "가처분",
    category: "등기·물권",
    summary: "돈이 아닌 특정 부동산 자체에 대한 권리(소유권 이전 등) 분쟁 중 재산 처분을 막기 위한 보전처분입니다.",
    meaning: "금전 외의 특정물이나 권리관계에 관한 다툼(매매계약, 소유권 말소 등)에서 본안 판결 전까지 목적물의 현상 변경이나 처분을 금지하는 법원 처분입니다.",
    easyExplanation: "가압류가 '돈 달라는 자물쇠'라면, 가처분은 '이 집 소유권이 내 거라고 소송 중이니 건드리지 말라는 경고딱지'입니다.",
    auctionPoint: "말소기준권리보다 앞선 '선순위 가처분'은 경매로 소멸하지 않고 낙찰자가 인수합니다. 가처분권자가 본안 소송에서 승소하면 낙찰자라도 소유권을 잃을 수 있어 매우 위험합니다.",
    example: "근저당보다 앞서 소유권이전등기청구권 보전 가처분이 등기되어 있다면 가처분권자 승소 시 낙찰자의 소유권이 말소될 수 있습니다.",
    relatedTerms: ["가압류", "가등기", "인수주의", "말소기준권리"],
  },
  {
    term: "가등기",
    category: "등기·물권",
    summary: "장래의 본등기 순위를 미리 확보해 두기 위해 임시로 해두는 예비 등기입니다.",
    meaning: "부동산 물권 변동을 청구할 권리를 보전하기 위해 하는 예비등기로, 목적에 따라 소유권이전청구권 보전가등기와 채권 담보 목적의 담보가등기로 나뉩니다.",
    easyExplanation: "나중에 정식 등기(본등기)를 할 때 다른 사람에게 순서가 밀리지 않도록 미리 '자리 맡아두기'를 해놓는 등기입니다.",
    auctionPoint: "선순위 가등기가 '담보가등기'라면 경매로 배당받고 소멸하지만, 매매예약 등의 '소유권이전청구권 보전가등기'라면 낙찰자가 인수하여 가등기권자가 본등기 시 소유권을 상실할 수 있으므로 구분이 필수입니다.",
    example: "법원이 가등기권자에게 채권신고 최고를 했을 때 담보권 신고를 하면 담보가등기로 보고 배당 후 말소합니다.",
    relatedTerms: ["가처분", "인수주의", "말소기준권리"],
  },
  {
    term: "근저당권",
    category: "등기·물권",
    summary: "계속적인 거래에서 발생하는 불특정 다수의 채권을 일정 한도(채권최고액)까지 담보하는 저당권입니다.",
    meaning: "은행 대출 등에서 향후 발생할 이자·연체이자 등을 포함하여 등기부상 정해진 채권최고액 한도 내에서 우선 변제받을 수 있도록 설정하는 담보물권입니다.",
    easyExplanation: "은행에서 집을 담보로 돈을 빌릴 때 실제 빌린 원금(예: 1억)보다 110~120% 정도 여유를 두고(채권최고액 1.2억) 등기부에 잡는 담보권입니다.",
    auctionPoint: "경매에서 가장 흔한 말소기준권리이며, 실제 채권액은 채권최고액 이하이므로 배당 계산 시 등기부상 채권최고액과 경매 채권계산서 금액을 함께 살펴야 합니다.",
    example: "대출 원금이 1억 원이라도 이자·연체 비용을 대비해 채권최고액 1억 2천만 원으로 근저당권이 설정되는 것이 일반적입니다.",
    relatedTerms: ["말소기준권리", "소멸주의", "우선변제권"],
  },
  {
    term: "전세권",
    category: "등기·물권",
    summary: "전세금을 내고 타인의 부동산을 사용·수익하며 등기까지 마쳐 보호받는 물권입니다.",
    meaning: "전세금을 지급하고 타인의 부동산을 점유하여 그 부동산의 용도에 좇아 사용·수익하며, 전세금 반환 시 후순위 권리자보다 우선변제를 받을 수 있는 등기된 용익·담보물권입니다.",
    easyExplanation: "일반 전세 계약에 더해 집주인 동의를 얻어 등기부등본에도 이름을 올려두는 권리입니다. 집주인이 전세금을 안 주면 소송 없이도 바로 경매를 신청할 수 있는 힘이 있습니다.",
    auctionPoint: "선순위 전세권자는 배당요구를 하거나 직접 경매를 신청한 경우에만 배당받고 소멸하며, 배당요구하지 않은 선순위 전세권은 낙찰자가 인수해야 합니다.",
    example: "1순위 전세권자가 배당요구종기 안에 배당요구를 하지 않았다면 그 전세권은 소멸하지 않고 낙찰자가 전세금을 인수합니다.",
    relatedTerms: ["말소기준권리", "대항력", "인수주의"],
  },
  {
    term: "당해세",
    category: "권리분석",
    summary: "경매 부동산 자체에 부과된 세금으로, 법정기일과 관계없이 선순위 담보권보다 우선 배당되는 조세입니다.",
    meaning: "경매 목적물인 부동산 자체에 대해 부과된 국세(상속세·증여세·종합부동산세 등)와 지방세(재산세·자동차세 등)로서, 일반 조세와 달리 선순위 근저당보다도 우선 징수되는 특례 조세입니다.",
    easyExplanation: "집주인이 밀린 세금 중에서도 '바로 이 집 때문에 나온 세금(재산세·종부세 등)'은 은행 근저당보다도 나라가 먼저 가져가는 세금입니다.",
    auctionPoint: "선순위 근저당보다 당해세가 먼저 배당되면, 뒤에 있는 선순위 임차인 배당금이 줄어들어 낙찰자가 임차인의 미배당 보증금을 인수하게 될 수 있으니 조세 교부청구 내역을 확인해야 합니다.",
    example: "매각대금 배당 시 종부세(당해세)가 1순위로 먼저 빠지면서 2순위 임차인이 전액 배당받지 못하는 사례가 생길 수 있습니다.",
    relatedTerms: ["우선변제권", "선순위임차인", "매각물건명세서"],
  },
  {
    term: "매각물건명세서",
    category: "경매절차",
    summary: "법원이 경매 물건의 권리관계, 임차인 현황, 인수 조건 등을 정리해 공개하는 가장 중요한 공식 서류입니다.",
    meaning: "집행법원이 매각기일 1주일 전까지 작성해 비치·공개하는 법정 문서로, 최선순위 설정일자, 임차인의 전입·확정일자·배당요구 여부, 매각으로 소멸되지 않는 권리, 비고란의 특이사항이 기재됩니다.",
    easyExplanation: "경매 입찰 전에 법원이 '이 집에 어떤 세입자가 살고, 낙찰자가 떠안아야 할 특이사항은 무엇인지' 최종 정리해 보여주는 공식 안내서입니다.",
    auctionPoint: "입찰 전 가장 마지막까지 변동 사항(비고란 정정, 재작성 여부)을 확인해야 하는 서류이며, 법원 중대 하자로 명세서 기재가 잘못된 경우 매각불허가 사유가 될 수 있습니다.",
    example: "매각물건명세서의 '등기된 부동산에 관한 권리 또는 가처분으로 매각으로 그 효력이 소멸되지 아니하는 것' 란에 권리가 적혀 있으면 낙찰자 인수 대상입니다.",
    relatedTerms: ["말소기준권리", "배당요구종기", "인수주의"],
  },
  {
    term: "공유물분할경매",
    category: "경매절차",
    summary: "여러 명이 공동 소유한 부동산을 현물로 나누기 어려울 때 판결을 받아 경매에 넘겨 대금을 나누는 형식적 경매입니다.",
    meaning: "공유자 간 분할 협의가 성립하지 않아 공유물분할청구 소송을 통해 법원이 부동산을 경매(대금분할)로 매각하여 지분 비율대로 매각대금을 분배하도록 명하는 경매 절차입니다.",
    easyExplanation: "한 부동산을 여러 명이 나눠 갖고 있는데 합의가 안 될 때, 차라리 경매로 다 팔아서 현금으로 지분만큼 나눠 갖기 위해 여는 경매입니다.",
    auctionPoint: "공유물분할경매는 원칙적으로 소멸주의로 진행되는 경우가 많지만, 일부 지분 위의 담보권·인수 조건이 특별매각조건으로 남는지 문건과 명세서를 면밀히 검토해야 합니다.",
    example: "A(지분 50%)와 B(지분 50%)가 공유 토지 분할에 합의하지 못해 법원 판결로 토지 전체가 공유물분할경매에 매각됩니다.",
    relatedTerms: ["소멸주의", "인수주의", "매각물건명세서"],
  },
];

function formatGlossaryRow(row) {
  if (!row) return null;
  let relatedTerms = [];
  if (row.related_terms) {
    try {
      const parsed = JSON.parse(row.related_terms);
      if (Array.isArray(parsed)) {
        relatedTerms = parsed.map((item) => String(item ?? "").trim()).filter(Boolean);
      }
    } catch {
      relatedTerms = [];
    }
  }
  const summary = String(row.summary || "");
  const meaning = String(row.meaning || "");
  const hasDescription =
    row.has_glossary_desc !== undefined && row.has_glossary_desc !== null
      ? Number(row.has_glossary_desc) === 1
      : Boolean(summary.trim() && meaning.trim());
  return {
    id: Number(row.id),
    term: String(row.term || ""),
    normalizedTerm: String(row.term_normalized || ""),
    category: String(row.category || "부동산 경매"),
    summary,
    meaning,
    easyExplanation: String(row.easy_explanation || ""),
    auctionPoint: String(row.auction_point || ""),
    example: String(row.example || ""),
    relatedTerms,
    hasDescription,
    status: hasDescription ? "ready" : "term_only",
    source: String(row.source || "seed"),
    model: row.model ? String(row.model) : null,
    lookupCount: Number(row.lookup_count ?? 0),
    versionNo: Number(row.version_no ?? 1),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

export async function seedGlossaryTermsIfEmpty(db) {
  const countRow = await db.prepare("SELECT 1 AS cnt FROM glossary_terms LIMIT 1").first();
  if (Number(countRow?.cnt ?? 0) > 0) {
    return 0;
  }

  const sql = `
    INSERT OR IGNORE INTO glossary_terms (
      term, term_normalized, category, summary, meaning, easy_explanation,
      auction_point, example, related_terms, source, model, lookup_count, has_glossary_desc, version_no
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'seed', NULL, 0, ?10, ?11)
  `;

  const statements = SEED_GLOSSARY_TERMS.map((item, idx) => {
    const normalized = normalizeGlossaryTermKey(item.term);
    const hasGlossaryDesc =
      String(item.summary ?? "").trim() !== "" && String(item.meaning ?? "").trim() !== "" ? 1 : 0;
    return db
      .prepare(sql)
      .bind(
        item.term,
        normalized,
        item.category || "부동산 경매",
        item.summary,
        item.meaning,
        item.easyExplanation || "",
        item.auctionPoint || "",
        item.example || "",
        JSON.stringify(Array.isArray(item.relatedTerms) ? item.relatedTerms : []),
        hasGlossaryDesc,
        idx + 1
      );
  });

  if (statements.length > 0) {
    await db.batch(statements);
  }
  return statements.length;
}

export async function incrementGlossaryLookupCountInDb(db, id) {
  await ensureQuestionsSchema(db);
  if (!id) return;
  try {
    await db
      .prepare("UPDATE glossary_terms SET lookup_count = lookup_count + 1 WHERE id = ?1")
      .bind(id)
      .run();
  } catch {
    // ignore lookup counter increment error
  }
}

export async function getGlossaryTermFromDb(db, rawTerm, { incrementLookup = false } = {}) {
  await ensureQuestionsSchema(db);
  const { normalized } = validateGlossaryTermInput(rawTerm);

  const row = await db
    .prepare(
      `SELECT id, term, term_normalized, category, summary, meaning, easy_explanation,
              auction_point, example, related_terms, source, model, lookup_count, has_glossary_desc, version_no, created_at, updated_at
       FROM glossary_terms
       WHERE term_normalized = ?1
       LIMIT 1`
    )
    .bind(normalized)
    .first();

  if (!row) {
    return null;
  }

  if (incrementLookup) {
    await incrementGlossaryLookupCountInDb(db, row.id);
    row.lookup_count = Number(row.lookup_count ?? 0) + 1;
  }

  return formatGlossaryRow(row);
}

export async function listGlossaryTermsFromDb(
  db,
  {
    search = "",
    category = "",
    source = "",
    status = "",
    hasDescription = null,
    limit = 50,
    offset = 0,
    since = null,
    modifiedAfter = null,
    sinceUpdatedAt = null,
    sinceVersion = null,
    includeStats = true,
    includeTotal = true,
  } = {}
) {
  await ensureQuestionsSchema(db);
  const maxPageLimit = includeStats === false && includeTotal === false ? 500 : 200;
  const safeLimit = Math.min(maxPageLimit, Math.max(1, Math.trunc(Number(limit) || 50)));
  const safeOffset = Math.max(0, Math.trunc(Number(offset) || 0));

  const conditions = [];
  const bindings = [];

  if (sinceVersion !== undefined && sinceVersion !== null && String(sinceVersion).trim() !== "") {
    const parsedVersion = Number(sinceVersion);
    if (Number.isInteger(parsedVersion) && parsedVersion >= 0) {
      bindings.push(parsedVersion);
      conditions.push(`version_no > ?${bindings.length}`);
    }
  }

  const sinceParam = since || modifiedAfter || sinceUpdatedAt;
  const normalizedSince = normalizeSqliteUtcDateTime(sinceParam);
  if (normalizedSince) {
    bindings.push(normalizedSince);
    conditions.push(`updated_at >= ?${bindings.length}`);
  }

  const trimmedSearch = String(search ?? "").trim();
  if (trimmedSearch) {
    const pattern = `%${escapeLikePattern(trimmedSearch)}%`;
    const normalizedPattern = `%${escapeLikePattern(normalizeGlossaryTermKey(trimmedSearch))}%`;
    bindings.push(pattern);
    const p1 = `?${bindings.length}`;
    bindings.push(normalizedPattern);
    const p2 = `?${bindings.length}`;
    conditions.push(
      `(LOWER(term) LIKE LOWER(${p1}) ESCAPE '\\' OR term_normalized LIKE ${p2} ESCAPE '\\' OR LOWER(summary) LIKE LOWER(${p1}) ESCAPE '\\' OR LOWER(meaning) LIKE LOWER(${p1}) ESCAPE '\\' OR LOWER(easy_explanation) LIKE LOWER(${p1}) ESCAPE '\\')`
    );
  }

  const trimmedCategory = String(category ?? "").trim();
  if (trimmedCategory && trimmedCategory.toLowerCase() !== "all") {
    bindings.push(trimmedCategory);
    conditions.push(`LOWER(category) = LOWER(?${bindings.length})`);
  }

  const trimmedSource = String(source ?? "").trim().toLowerCase();
  if (trimmedSource && trimmedSource !== "all") {
    bindings.push(trimmedSource);
    conditions.push(`LOWER(source) = LOWER(?${bindings.length})`);
  }

  const normalizedStatus = String(status ?? "").trim().toLowerCase();
  const resolvedHasDesc =
    hasDescription === true || normalizedStatus === "ready"
      ? true
      : hasDescription === false ||
          normalizedStatus === "term_only" ||
          normalizedStatus === "pending" ||
          normalizedStatus === "pending_description"
        ? false
        : null;

  if (resolvedHasDesc === true) {
    conditions.push("has_glossary_desc = 1");
  } else if (resolvedHasDesc === false) {
    conditions.push("has_glossary_desc = 0");
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countPromise = includeTotal
    ? bindings.length > 0
      ? db.prepare(`SELECT COUNT(*) AS cnt FROM glossary_terms ${whereClause}`).bind(...bindings).first()
      : db.prepare(`SELECT COUNT(*) AS cnt FROM glossary_terms ${whereClause}`).first()
    : Promise.resolve(null);

  const statsPromise = includeStats
    ? db
        .prepare(
          `SELECT COUNT(*) AS totalCount,
                  SUM(has_glossary_desc) AS readyCount,
                  SUM(1 - has_glossary_desc) AS termOnlyCount
           FROM glossary_terms`
        )
        .first()
    : Promise.resolve(null);

  const listBindings = [...bindings, safeLimit, safeOffset];
  const limitParam = `?${bindings.length + 1}`;
  const offsetParam = `?${bindings.length + 2}`;

  const [countRow, statsRow, listRes] = await Promise.all([
    countPromise,
    statsPromise,
    db
      .prepare(
        `SELECT id, term, term_normalized, category, summary, meaning, easy_explanation,
                auction_point, example, related_terms, source, model, lookup_count, has_glossary_desc, version_no, created_at, updated_at
         FROM glossary_terms
         ${whereClause}
         ORDER BY lookup_count DESC, (1 - has_glossary_desc) ASC, id ASC
         LIMIT ${limitParam} OFFSET ${offsetParam}`
      )
      .bind(...listBindings)
      .all(),
  ]);

  const items = (listRes?.results || []).map(formatGlossaryRow);
  const total = countRow ? Number(countRow.cnt ?? 0) : items.length;

  return {
    total,
    limit: safeLimit,
    offset: safeOffset,
    ...(statsRow
      ? {
          stats: {
            total: Number(statsRow.totalCount ?? 0),
            readyCount: Number(statsRow.readyCount ?? 0),
            termOnlyCount: Number(statsRow.termOnlyCount ?? 0),
          },
        }
      : { stats: null }),
    items,
  };
}

export async function upsertGlossaryTermToDb(db, data) {
  await ensureQuestionsSchema(db);
  const { term, normalized } = validateGlossaryTermInput(data?.term);

  const category = String(data?.category ?? "부동산 경매").trim().slice(0, 60) || "부동산 경매";
  const summary = String(data?.summary ?? "").trim();
  const meaning = String(data?.meaning ?? "").trim();
  const easyExplanation = String(data?.easyExplanation ?? data?.easy_explanation ?? "").trim();
  const auctionPoint = String(data?.auctionPoint ?? data?.auction_point ?? "").trim();
  const example = String(data?.example ?? "").trim();
  const termOnly = Boolean(data?.termOnly === true || data?.allowEmptyDescription === true);
  const source =
    String(data?.source ?? (termOnly ? "extracted" : "ai")).trim().toLowerCase() || "ai";
  const model = data?.model ? String(data.model).trim().slice(0, 100) : null;
  const relatedTerms = Array.isArray(data?.relatedTerms ?? data?.related_terms)
    ? (data.relatedTerms ?? data.related_terms)
        .map((item) => String(item ?? "").trim())
        .filter(Boolean)
        .slice(0, 8)
    : [];
  const incrementLookup = data?.incrementLookup !== false;
  const hasGlossaryDesc = (summary !== '' && meaning !== '') ? 1 : 0;

  if (!termOnly && (!summary || !meaning)) {
    const err = new Error("용어 요약(summary)과 의미(meaning)가 필요합니다. (용어만 선등록하려면 termOnly: true를 전달하세요)");
    err.status = 400;
    throw err;
  }

  if (termOnly && (!summary || !meaning)) {
    const existing = await getGlossaryTermFromDb(db, term, { incrementLookup: false });
    if (existing) {
      return existing;
    }
    const nextVersionNo = (await getMaxTableVersionNo(db, "glossary_terms")) + 1;
    await db
      .prepare(
        `INSERT OR IGNORE INTO glossary_terms (
           term, term_normalized, category, summary, meaning, easy_explanation,
           auction_point, example, related_terms, source, model, lookup_count, has_glossary_desc, version_no, created_at, updated_at
         ) VALUES (?1, ?2, ?3, '', '', '', '', '', '[]', ?4, NULL, 0, 0, ?5, datetime('now'), datetime('now'))`
      )
      .bind(term, normalized, category, source, nextVersionNo)
      .run();
    return getGlossaryTermFromDb(db, term, { incrementLookup: false });
  }

  const nextVersionNo = (await getMaxTableVersionNo(db, "glossary_terms")) + 1;

  await db
    .prepare(
      `INSERT INTO glossary_terms (
         term, term_normalized, category, summary, meaning, easy_explanation,
         auction_point, example, related_terms, source, model, lookup_count, has_glossary_desc, version_no, created_at, updated_at
       ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?15, datetime('now'), datetime('now'))
       ON CONFLICT(term_normalized) DO UPDATE SET
         term = excluded.term,
         category = excluded.category,
         summary = excluded.summary,
         meaning = excluded.meaning,
         easy_explanation = excluded.easy_explanation,
         auction_point = excluded.auction_point,
         example = excluded.example,
         related_terms = excluded.related_terms,
         source = excluded.source,
         model = excluded.model,
         lookup_count = CASE
           WHEN ?14 = 1 THEN glossary_terms.lookup_count + 1
           ELSE glossary_terms.lookup_count
         END,
         has_glossary_desc = excluded.has_glossary_desc,
         version_no = excluded.version_no,
         updated_at = datetime('now')`
    )
    .bind(
      term,
      normalized,
      category,
      summary,
      meaning,
      easyExplanation,
      auctionPoint,
      example,
      JSON.stringify(relatedTerms),
      source,
      model,
      incrementLookup ? 1 : 0,
      hasGlossaryDesc,
      incrementLookup ? 1 : 0,
      nextVersionNo
    )
    .run();

  return getGlossaryTermFromDb(db, term, { incrementLookup: false });
}

function normalizeSqliteUtcDateTime(raw) {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const parsedMs = Date.parse(trimmed);
  if (!Number.isFinite(parsedMs)) return null;
  return new Date(parsedMs).toISOString().slice(0, 19).replace("T", " ");
}

function parseDbTimestampMs(raw) {
  if (!raw) return NaN;
  const s = String(raw).trim();
  if (!s) return NaN;
  const normalized = s.includes("T")
    ? s.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(s)
      ? s
      : `${s}Z`
    : /^\d{4}-\d{2}-\d{2}$/.test(s)
      ? `${s}T00:00:00.000Z`
      : `${s.replace(" ", "T")}Z`;
  return Date.parse(normalized);
}

export async function extractAndRegisterGlossaryTermsFromAllQuestionsInDb(
  db,
  {
    questionId = null,
    questionIds = [],
    no = null,
    fromNo = null,
    toNo = null,
    category = null,
    limit = 5,
    offset = 0,
    dryRun = false,
    sinceUpdatedAt = null,
    preloadedQuestions = null,
    existingNormalizedSet = null,
  } = {}
) {
  const parsedLimit = Number(limit);
  const safeLimit = Number.isFinite(parsedLimit)
    ? Math.min(2000, Math.max(1, Math.trunc(parsedLimit)))
    : 5;
  const parsedOffset = Number(offset);
  const safeOffset = Number.isFinite(parsedOffset) ? Math.max(0, Math.trunc(parsedOffset)) : 0;
  const normalizedSince = normalizeSqliteUtcDateTime(sinceUpdatedAt);

  const mergedIds = [
    ...(questionId ? [questionId] : []),
    ...(Array.isArray(questionIds) ? questionIds : []),
  ]
    .map((id) => String(id ?? "").trim())
    .filter(Boolean);
  const uniqueIds = [...new Set(mergedIds)].slice(0, 200);

  let effectiveFromNo = fromNo !== null && fromNo !== undefined && String(fromNo).trim() !== ""
    ? Math.trunc(Number(fromNo))
    : null;
  let effectiveToNo = toNo !== null && toNo !== undefined && String(toNo).trim() !== ""
    ? Math.trunc(Number(toNo))
    : null;
  if (no !== null && no !== undefined && String(no).trim() !== "") {
    const exactNo = Math.trunc(Number(no));
    if (!Number.isInteger(exactNo) || exactNo < 1) {
      const err = new Error("no(문항 번호)는 1 이상의 정수여야 합니다.");
      err.status = 400;
      throw err;
    }
    effectiveFromNo = exactNo;
    effectiveToNo = exactNo;
  }
  if (effectiveFromNo !== null && (!Number.isInteger(effectiveFromNo) || effectiveFromNo < 1)) {
    const err = new Error("fromNo(시작 번호)는 1 이상의 정수여야 합니다.");
    err.status = 400;
    throw err;
  }
  if (effectiveToNo !== null && (!Number.isInteger(effectiveToNo) || effectiveToNo < 1)) {
    const err = new Error("toNo(종료 번호)는 1 이상의 정수여야 합니다.");
    err.status = 400;
    throw err;
  }
  if (effectiveFromNo !== null && effectiveToNo !== null && effectiveFromNo > effectiveToNo) {
    const err = new Error("fromNo(시작 번호)는 toNo(종료 번호)보다 작거나 같아야 합니다.");
    err.status = 400;
    throw err;
  }

  let effectiveCategory = null;
  if (category !== null && category !== undefined && String(category).trim() !== "") {
    const normalizedCat = normalizeCategoryValue(category);
    if (normalizedCat === undefined) {
      const err = new Error("category는 all, essential, practice 또는 anyone이어야 합니다.");
      err.status = 400;
      throw err;
    }
    if (normalizedCat === "essential" || normalizedCat === "practice" || normalizedCat === "anyone") {
      effectiveCategory = normalizedCat;
    }
  }

  let rows = [];
  let totalTargetQuestions = 0;

  if (Array.isArray(preloadedQuestions)) {
    const uniqueIdSet = uniqueIds.length > 0 ? new Set(uniqueIds) : null;
    const sinceMs = normalizedSince ? parseDbTimestampMs(normalizedSince) : NaN;
    let filtered = preloadedQuestions.filter((item) => {
      if (!item || typeof item !== "object") return false;
      const itemId = String(item.id ?? "");
      if (uniqueIdSet && !uniqueIdSet.has(itemId)) return false;
      if (!uniqueIdSet && Number.isFinite(sinceMs)) {
        const updatedMs = parseDbTimestampMs(item.updatedAt ?? item.updated_at);
        if (!Number.isFinite(updatedMs) || updatedMs < sinceMs) return false;
      }
      const itemNo = Number(item.no);
      if (effectiveFromNo !== null && (!Number.isFinite(itemNo) || itemNo < effectiveFromNo)) return false;
      if (effectiveToNo !== null && (!Number.isFinite(itemNo) || itemNo > effectiveToNo)) return false;
      if (effectiveCategory) {
        const itemCat = normalizeQuestionCategory(item.category);
        if (itemCat !== effectiveCategory) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (!uniqueIdSet && normalizedSince) {
        const aMs = parseDbTimestampMs(a.updatedAt ?? a.updated_at) || 0;
        const bMs = parseDbTimestampMs(b.updatedAt ?? b.updated_at) || 0;
        if (aMs !== bMs) return aMs - bMs;
      }
      return Number(a.no ?? 0) - Number(b.no ?? 0);
    });

    totalTargetQuestions = filtered.length;
    rows = filtered.slice(safeOffset, safeOffset + safeLimit).map((item) => ({
      id: item.id,
      no: item.no,
      topic: item.topic,
      q: item.q,
      options: Array.isArray(item.options) ? item.options : item.options || "[]",
      explain: item.explain,
      study_info: item.studyInfo ?? item.study_info ?? "",
    }));
  } else if (uniqueIds.length > 0) {
    await ensureQuestionsSchema(db);
    const placeholders = uniqueIds.map((_, idx) => `?${idx + 1}`).join(", ");
    const conditions = [`id IN (${placeholders})`];
    const bindings = [...uniqueIds];
    let pIdx = bindings.length + 1;
    if (effectiveFromNo !== null) {
      conditions.push(`no >= ?${pIdx++}`);
      bindings.push(effectiveFromNo);
    }
    if (effectiveToNo !== null) {
      conditions.push(`no <= ?${pIdx++}`);
      bindings.push(effectiveToNo);
    }
    if (effectiveCategory) {
      conditions.push(`category = ?${pIdx++}`);
      bindings.push(effectiveCategory);
    }
    const whereClause = `WHERE ${conditions.join(" AND ")}`;
    const [countRow, res] = await Promise.all([
      db.prepare(`SELECT COUNT(*) AS cnt FROM questions ${whereClause}`).bind(...bindings).first(),
      db
        .prepare(
          `SELECT id, no, topic, q, options, explain, study_info
           FROM questions
           ${whereClause}
           ORDER BY no ASC
           LIMIT ?${pIdx} OFFSET ?${pIdx + 1}`
        )
        .bind(...bindings, safeLimit, safeOffset)
        .all(),
    ]);
    totalTargetQuestions = Number(countRow?.cnt ?? 0);
    rows = res?.results || [];
  } else {
    await ensureQuestionsSchema(db);
    const conditions = [];
    const bindings = [];
    let pIdx = 1;
    if (normalizedSince) {
      conditions.push(`updated_at >= ?${pIdx++}`);
      bindings.push(normalizedSince);
    }
    if (effectiveFromNo !== null) {
      conditions.push(`no >= ?${pIdx++}`);
      bindings.push(effectiveFromNo);
    }
    if (effectiveToNo !== null) {
      conditions.push(`no <= ?${pIdx++}`);
      bindings.push(effectiveToNo);
    }
    if (effectiveCategory) {
      conditions.push(`category = ?${pIdx++}`);
      bindings.push(effectiveCategory);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const orderByClause = normalizedSince ? "ORDER BY updated_at ASC, no ASC" : "ORDER BY no ASC";
    const [countRow, res] = await Promise.all([
      db.prepare(`SELECT COUNT(*) AS cnt FROM questions ${whereClause}`).bind(...bindings).first(),
      db
        .prepare(
          `SELECT id, no, topic, q, options, explain, study_info
           FROM questions
           ${whereClause}
           ${orderByClause}
           LIMIT ?${pIdx} OFFSET ?${pIdx + 1}`
        )
        .bind(...bindings, safeLimit, safeOffset)
        .all(),
    ]);
    totalTargetQuestions = Number(countRow?.cnt ?? 0);
    rows = res?.results || [];
  }

  const nextOffset = safeOffset + rows.length;
  const hasMore = nextOffset < totalTargetQuestions;
  const remainingQuestions = Math.max(0, totalTargetQuestions - nextOffset);
  const processedQuestionIds = rows.map((row) => String(row.id));
  const processedNos = rows.map((row) => Number(row.no)).filter((n) => Number.isFinite(n));
  const filters = {
    ...(uniqueIds.length > 0 ? { questionIds: uniqueIds } : {}),
    ...(effectiveFromNo !== null ? { fromNo: effectiveFromNo } : {}),
    ...(effectiveToNo !== null ? { toNo: effectiveToNo } : {}),
    ...(effectiveCategory ? { category: effectiveCategory } : {}),
    ...(normalizedSince ? { sinceUpdatedAt: normalizedSince } : {}),
  };

  if (rows.length === 0) {
    return {
      totalTargetQuestions,
      scannedQuestions: 0,
      limit: safeLimit,
      offset: safeOffset,
      nextOffset: safeOffset,
      hasMore: false,
      remainingQuestions,
      processedQuestionIds: [],
      processedNos: [],
      totalUniqueTermsFound: 0,
      newlyRegisteredCount: 0,
      skippedExistingCount: 0,
      dryRun: Boolean(dryRun),
      sinceUpdatedAt: normalizedSince,
      filters,
      terms: [],
    };
  }

  const uniqueMap = new Map();
  for (const row of rows) {
    let parsedOptions = [];
    if (Array.isArray(row.options)) {
      parsedOptions = row.options;
    } else {
      try {
        const parsed = JSON.parse(row.options || "[]");
        parsedOptions = Array.isArray(parsed) ? parsed : [];
      } catch {
        parsedOptions = [];
      }
    }
    const extracted = extractGlossaryTermsFromQuestion({
      topic: row.topic,
      q: row.q,
      options: parsedOptions,
      explain: row.explain,
      studyInfo: row.study_info,
    });
    for (const item of extracted) {
      if (!uniqueMap.has(item.normalizedTerm)) {
        uniqueMap.set(item.normalizedTerm, item);
      }
    }
  }

  const uniqueTerms = Array.from(uniqueMap.values());
  let newlyRegisteredCount = 0;
  let newUniqueTerms = [];

  if (uniqueTerms.length > 0) {
    if (existingNormalizedSet instanceof Set) {
      newUniqueTerms = uniqueTerms.filter((item) => !existingNormalizedSet.has(item.normalizedTerm));
    } else {
      await ensureQuestionsSchema(db);
      const existingNormalized = new Set();
      const LOOKUP_BATCH = 90;
      for (let i = 0; i < uniqueTerms.length; i += LOOKUP_BATCH) {
        const chunk = uniqueTerms.slice(i, i + LOOKUP_BATCH);
        const placeholders = chunk.map((_, idx) => `?${idx + 1}`).join(", ");
        const res = await db
          .prepare(`SELECT term_normalized FROM glossary_terms WHERE term_normalized IN (${placeholders})`)
          .bind(...chunk.map((e) => e.normalizedTerm))
          .all();
        for (const row of res?.results || []) {
          if (row?.term_normalized) {
            existingNormalized.add(String(row.term_normalized));
          }
        }
      }
      newUniqueTerms = uniqueTerms.filter((item) => !existingNormalized.has(item.normalizedTerm));
    }
  }

  if (!dryRun && newUniqueTerms.length > 0) {
    const regRes = await registerGlossaryTermNamesInDb(db, newUniqueTerms, {
      source: "extracted",
      skipExistingLookup: true,
      existingNormalizedSet,
    });
    newlyRegisteredCount = regRes.insertedCount;
  }

  return {
    totalTargetQuestions,
    scannedQuestions: rows.length,
    limit: safeLimit,
    offset: safeOffset,
    nextOffset,
    hasMore,
    remainingQuestions,
    processedQuestionIds,
    processedNos,
    totalUniqueTermsFound: uniqueTerms.length,
    newlyRegisteredCount,
    skippedExistingCount: dryRun ? uniqueTerms.length - newUniqueTerms.length : Math.max(0, uniqueTerms.length - newlyRegisteredCount),
    dryRun: Boolean(dryRun),
    sinceUpdatedAt: normalizedSince,
    filters,
    terms: newUniqueTerms.map((item) => item.term),
  };
}

export async function deleteGlossaryTermFromDb(db, rawTerm) {
  await ensureQuestionsSchema(db);
  const { term, normalized } = validateGlossaryTermInput(rawTerm);
  const res = await db
    .prepare("DELETE FROM glossary_terms WHERE term_normalized = ?1")
    .bind(normalized)
    .run();
  return {
    term,
    normalizedTerm: normalized,
    deleted: Number(res?.meta?.changes ?? 0) > 0,
    deletedCount: Number(res?.meta?.changes ?? 0),
  };
}

export function formatAppVersionRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    version: String(row.version || "").trim(),
    title: row.title ? String(row.title).trim() : null,
    releaseNotes: row.release_notes ? String(row.release_notes).trim() : null,
    minVersion: row.min_version ? String(row.min_version).trim() : null,
    forceUpdate: Boolean(row.force_update),
    appUrl: row.app_url ? String(row.app_url).trim() : null,
    isCurrent: Boolean(row.is_current),
    createdBy: row.created_by || null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

export async function seedAppVersionIfEmpty(db) {
  try {
    const existing = await db.prepare("SELECT COUNT(*) AS cnt FROM app_versions").first();
    if (Number(existing?.cnt ?? 0) === 0) {
      await db
        .prepare(
          `INSERT INTO app_versions (
             version, title, release_notes, min_version, force_update,
             app_url, is_current, created_by, created_at, updated_at
           ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, 'system', datetime('now'), datetime('now'))`
        )
        .bind(
          "1.0.0",
          "365 퀴즈 · 주택 경매 권리분석 웹앱",
          "365 퀴즈 및 경매 용어 사전 공식 웹앱 릴리스",
          "1.0.0",
          0,
          null
        )
        .run();
    }
  } catch {
    // ignore
  }
}

export async function getLatestAppVersionFromDb(db) {
  await ensureQuestionsSchema(db);
  const row = await db
    .prepare(
      `SELECT id, version, title, release_notes, min_version, force_update,
              app_url, is_current, created_by, created_at, updated_at
       FROM app_versions
       WHERE is_current = 1
       ORDER BY id DESC
       LIMIT 1`
    )
    .first();
  if (row) {
    return formatAppVersionRow(row);
  }
  const fallbackRow = await db
    .prepare(
      `SELECT id, version, title, release_notes, min_version, force_update,
              app_url, is_current, created_by, created_at, updated_at
       FROM app_versions
       ORDER BY id DESC
       LIMIT 1`
    )
    .first();
  return fallbackRow ? formatAppVersionRow(fallbackRow) : null;
}

export async function listAppVersionsFromDb(db, { limit = 20, offset = 0 } = {}) {
  await ensureQuestionsSchema(db);
  const safeLimit = Math.min(100, Math.max(1, Math.trunc(Number(limit) || 20)));
  const safeOffset = Math.max(0, Math.trunc(Number(offset) || 0));

  const [countRow, listRes] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS total FROM app_versions").first(),
    db
      .prepare(
        `SELECT id, version, title, release_notes, min_version, force_update,
                app_url, is_current, created_by, created_at, updated_at
         FROM app_versions
         ORDER BY is_current DESC, id DESC
         LIMIT ?1 OFFSET ?2`
      )
      .bind(safeLimit, safeOffset)
      .all(),
  ]);

  return {
    total: Number(countRow?.total ?? 0),
    versions: (listRes?.results || []).map(formatAppVersionRow),
    limit: safeLimit,
    offset: safeOffset,
  };
}

export async function registerAppVersionInDb(db, payload, createdBy = "admin") {
  await ensureQuestionsSchema(db);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    const err = new Error("JSON 객체 형식의 요청 본문이 필요합니다.");
    err.status = 400;
    throw err;
  }

  const rawVersion = String(payload.version ?? "").trim();
  if (!rawVersion || rawVersion.length > 50) {
    const err = new Error("version(웹앱 버전)은 필수이며 1자 이상 50자 이하여야 합니다. (예: '1.2.0')");
    err.status = 400;
    throw err;
  }

  const title =
    payload.title !== undefined ? String(payload.title ?? "").trim().slice(0, 200) || null : null;
  const releaseNotes =
    payload.releaseNotes !== undefined
      ? String(payload.releaseNotes ?? "").trim().slice(0, 10000) || null
      : payload.release_notes !== undefined
        ? String(payload.release_notes ?? "").trim().slice(0, 10000) || null
        : payload.description !== undefined
          ? String(payload.description ?? "").trim().slice(0, 10000) || null
          : null;
  const minVersion =
    payload.minVersion !== undefined
      ? String(payload.minVersion ?? "").trim().slice(0, 50) || null
      : payload.min_version !== undefined
        ? String(payload.min_version ?? "").trim().slice(0, 50) || null
        : null;
  const forceUpdate = Boolean(payload.forceUpdate ?? payload.force_update);
  const appUrl =
    payload.appUrl !== undefined
      ? String(payload.appUrl ?? "").trim().slice(0, 1000) || null
      : payload.app_url !== undefined
        ? String(payload.app_url ?? "").trim().slice(0, 1000) || null
        : null;
  const isCurrent =
    payload.isCurrent !== undefined
      ? Boolean(payload.isCurrent)
      : payload.is_current !== undefined
        ? Boolean(payload.is_current)
        : true;

  if (isCurrent) {
    await db.prepare("UPDATE app_versions SET is_current = 0 WHERE is_current = 1").run();
  }

  const insertRes = await db
    .prepare(
      `INSERT INTO app_versions (
         version, title, release_notes, min_version, force_update,
         app_url, is_current, created_by, created_at, updated_at
       ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, datetime('now'), datetime('now'))`
    )
    .bind(
      rawVersion,
      title,
      releaseNotes,
      minVersion,
      forceUpdate ? 1 : 0,
      appUrl,
      isCurrent ? 1 : 0,
      String(createdBy || "admin")
    )
    .run();

  const insertedId = insertRes?.meta?.last_row_id;
  const row = await db
    .prepare(
      `SELECT id, version, title, release_notes, min_version, force_update,
              app_url, is_current, created_by, created_at, updated_at
       FROM app_versions WHERE id = ?1`
    )
    .bind(insertedId)
    .first();

  return formatAppVersionRow(row);
}

export async function updateAppVersionInDb(db, id, patch, updatedBy = "admin") {
  await ensureQuestionsSchema(db);
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    const err = new Error("JSON 객체 형식의 수정 데이터가 필요합니다.");
    err.status = 400;
    throw err;
  }

  let targetId = id ? Number(id) : null;
  let targetRow = null;
  if (targetId && Number.isInteger(targetId) && targetId > 0) {
    targetRow = await db.prepare("SELECT * FROM app_versions WHERE id = ?1").bind(targetId).first();
  } else {
    targetRow = await db
      .prepare("SELECT * FROM app_versions WHERE is_current = 1 ORDER BY id DESC LIMIT 1")
      .first();
    if (!targetRow) {
      targetRow = await db.prepare("SELECT * FROM app_versions ORDER BY id DESC LIMIT 1").first();
    }
  }

  if (!targetRow) {
    const err = new Error("수정할 버전 정보를 찾을 수 없습니다.");
    err.status = 404;
    throw err;
  }
  targetId = Number(targetRow.id);

  let nextVersion = targetRow.version;
  if (patch.version !== undefined) {
    const v = String(patch.version ?? "").trim();
    if (!v || v.length > 50) {
      const err = new Error("version(웹앱 버전)은 1자 이상 50자 이하여야 합니다.");
      err.status = 400;
      throw err;
    }
    nextVersion = v;
  }

  const nextTitle =
    patch.title !== undefined ? String(patch.title ?? "").trim().slice(0, 200) || null : targetRow.title;
  const nextReleaseNotes =
    patch.releaseNotes !== undefined
      ? String(patch.releaseNotes ?? "").trim().slice(0, 10000) || null
      : patch.release_notes !== undefined
        ? String(patch.release_notes ?? "").trim().slice(0, 10000) || null
        : patch.description !== undefined
          ? String(patch.description ?? "").trim().slice(0, 10000) || null
          : targetRow.release_notes;
  const nextMinVersion =
    patch.minVersion !== undefined
      ? String(patch.minVersion ?? "").trim().slice(0, 50) || null
      : patch.min_version !== undefined
        ? String(patch.min_version ?? "").trim().slice(0, 50) || null
        : targetRow.min_version;
  const nextForceUpdate =
    patch.forceUpdate !== undefined
      ? Boolean(patch.forceUpdate)
      : patch.force_update !== undefined
        ? Boolean(patch.force_update)
        : Boolean(targetRow.force_update);
  const nextAppUrl =
    patch.appUrl !== undefined
      ? String(patch.appUrl ?? "").trim().slice(0, 1000) || null
      : patch.app_url !== undefined
        ? String(patch.app_url ?? "").trim().slice(0, 1000) || null
        : targetRow.app_url;
  const nextIsCurrent =
    patch.isCurrent !== undefined
      ? Boolean(patch.isCurrent)
      : patch.is_current !== undefined
        ? Boolean(patch.is_current)
        : Boolean(targetRow.is_current);

  if (nextIsCurrent && !targetRow.is_current) {
    await db.prepare("UPDATE app_versions SET is_current = 0 WHERE is_current = 1").run();
  }

  await db
    .prepare(
      `UPDATE app_versions
       SET version = ?1,
           title = ?2,
           release_notes = ?3,
           min_version = ?4,
           force_update = ?5,
           app_url = ?6,
           is_current = ?7,
           created_by = ?8,
           updated_at = datetime('now')
       WHERE id = ?9`
    )
    .bind(
      nextVersion,
      nextTitle,
      nextReleaseNotes,
      nextMinVersion,
      nextForceUpdate ? 1 : 0,
      nextAppUrl,
      nextIsCurrent ? 1 : 0,
      String(updatedBy || targetRow.created_by || "admin"),
      targetId
    )
    .run();

  const updatedRow = await db.prepare("SELECT * FROM app_versions WHERE id = ?1").bind(targetId).first();
  return formatAppVersionRow(updatedRow);
}

export async function deleteAppVersionFromDb(db, id) {
  await ensureQuestionsSchema(db);
  const targetId = Number(id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    const err = new Error("유효한 버전 ID가 필요합니다.");
    err.status = 400;
    throw err;
  }

  const existing = await db.prepare("SELECT * FROM app_versions WHERE id = ?1").bind(targetId).first();
  if (!existing) {
    const err = new Error("삭제할 버전 정보를 찾을 수 없습니다.");
    err.status = 404;
    throw err;
  }

  await db.prepare("DELETE FROM app_versions WHERE id = ?1").bind(targetId).run();

  if (existing.is_current) {
    const latestRemaining = await db
      .prepare("SELECT id FROM app_versions ORDER BY id DESC LIMIT 1")
      .first();
    if (latestRemaining?.id) {
      await db
        .prepare("UPDATE app_versions SET is_current = 1 WHERE id = ?1")
        .bind(latestRemaining.id)
        .run();
    }
  }

  return {
    deleted: true,
    id: targetId,
    version: existing.version,
  };
}

function formatPlayTesterRegistrationRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    email: String(row.email),
    groupEmail: String(row.group_email),
    role: String(row.role || "MEMBER"),
    status: String(row.status || "pending"),
    provider: String(row.provider || "admin_sdk"),
    errorMessage: row.error_message || null,
    requestedBy: String(row.requested_by || "admin"),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

export async function upsertPlayTesterRegistrationInDb(
  db,
  {
    email,
    groupEmail,
    role = "MEMBER",
    status = "added",
    provider = "admin_sdk",
    errorMessage = null,
    requestedBy = "admin",
  }
) {
  await ensureQuestionsSchema(db);
  const cleanEmail = String(email ?? "").trim();
  const emailNormalized = cleanEmail.toLowerCase();
  const cleanGroup = String(groupEmail ?? "").trim().toLowerCase();
  if (!emailNormalized || !cleanGroup) {
    return null;
  }

  await db
    .prepare(
      `INSERT INTO play_tester_registrations (
         email, email_normalized, group_email, role, status, provider, error_message, requested_by, created_at, updated_at
       ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, datetime('now'), datetime('now'))
       ON CONFLICT(email_normalized, group_email) DO UPDATE SET
         email = excluded.email,
         role = excluded.role,
         status = excluded.status,
         provider = excluded.provider,
         error_message = excluded.error_message,
         requested_by = excluded.requested_by,
         updated_at = datetime('now')`
    )
    .bind(
      cleanEmail,
      emailNormalized,
      cleanGroup,
      String(role || "MEMBER"),
      String(status || "added"),
      String(provider || "admin_sdk"),
      errorMessage ? String(errorMessage).slice(0, 500) : null,
      String(requestedBy || "admin")
    )
    .run();

  const row = await db
    .prepare(
      `SELECT * FROM play_tester_registrations
       WHERE email_normalized = ?1 AND group_email = ?2 LIMIT 1`
    )
    .bind(emailNormalized, cleanGroup)
    .first();
  return formatPlayTesterRegistrationRow(row);
}

export async function listPlayTesterRegistrationsFromDb(
  db,
  { groupEmail = null, status = null, limit = 100, offset = 0 } = {}
) {
  await ensureQuestionsSchema(db);
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 100));
  const safeOffset = Math.max(0, Number(offset) || 0);
  const conditions = [];
  const bindings = [];

  const cleanGroup = String(groupEmail ?? "").trim().toLowerCase();
  if (cleanGroup) {
    bindings.push(cleanGroup);
    conditions.push(`group_email = ?${bindings.length}`);
  }
  const cleanStatus = String(status ?? "").trim();
  if (cleanStatus) {
    bindings.push(cleanStatus);
    conditions.push(`status = ?${bindings.length}`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const countRow = await (
    bindings.length > 0
      ? db.prepare(`SELECT COUNT(*) AS cnt FROM play_tester_registrations ${whereSql}`).bind(...bindings)
      : db.prepare(`SELECT COUNT(*) AS cnt FROM play_tester_registrations`)
  ).first();

  const listBindings = [...bindings, safeLimit, safeOffset];
  const res = await db
    .prepare(
      `SELECT * FROM play_tester_registrations
       ${whereSql}
       ORDER BY updated_at DESC, id DESC
       LIMIT ?${bindings.length + 1} OFFSET ?${bindings.length + 2}`
    )
    .bind(...listBindings)
    .all();

  return {
    total: Number(countRow?.cnt ?? 0),
    limit: safeLimit,
    offset: safeOffset,
    registrations: (res?.results || []).map(formatPlayTesterRegistrationRow).filter(Boolean),
  };
}

function safeParseJsonObject(raw, fallback = {}) {
  if (!raw || typeof raw !== "string") return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function formatIapProductRow(row) {
  if (!row) return null;
  return {
    sku: String(row.sku || ""),
    productType: row.product_type === "subscription" ? "subscription" : "inapp",
    status: row.status === "inactive" ? "inactive" : "active",
    title: String(row.title || row.sku || ""),
    description: String(row.description || ""),
    priceMicros: Number(row.price_micros ?? 0),
    currency: String(row.currency || "KRW").toUpperCase(),
    formattedPrice: String(row.formatted_price || ""),
    purchaseType: String(row.purchase_type || "managedUserPurchase"),
    defaultLanguage: String(row.default_language || "ko-KR"),
    listings: safeParseJsonObject(row.listings_json, {}),
    rawDetails: safeParseJsonObject(row.raw_json, {}),
    syncedAt: row.synced_at || null,
    updatedAt: row.updated_at || null,
  };
}

function isAutoManagedRuleDescription(description) {
  const s = String(description || "");
  return s.includes("자동 등록 규칙") || s.includes("자동 갱신 규칙");
}

export function parseIsoBillingPeriodDays(isoDuration) {
  const s = String(isoDuration || "").trim().toUpperCase();
  if (!s) return null;
  const m = s.match(/^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?$/);
  if (!m) return null;
  const years = Number(m[1] || 0);
  const months = Number(m[2] || 0);
  const weeks = Number(m[3] || 0);
  const days = Number(m[4] || 0);
  const total = years * 365 + months * 30 + weeks * 7 + days;
  if (!Number.isFinite(total) || total <= 0) return null;
  return Math.min(3650, Math.max(1, Math.round(total)));
}

export function inferSubscriptionBasePlanRule(basePlan, fallbackSku = "") {
  const plan = basePlan && typeof basePlan === "object" ? basePlan : {};
  const planId = String(plan.basePlanId || "").trim();
  const billingPeriodDuration =
    plan.autoRenewingBasePlanType?.billingPeriodDuration ||
    plan.prepaidBasePlanType?.billingPeriodDuration ||
    plan.installmentsBasePlanType?.billingPeriodDuration ||
    null;

  let planType = "standard";
  let planTypeLabel = "정기결제";
  if (plan.installmentsBasePlanType) {
    planType = "installment";
    planTypeLabel = "분할결제";
  } else if (plan.prepaidBasePlanType) {
    planType = "prepaid";
    planTypeLabel = "선불";
  } else if (plan.autoRenewingBasePlanType) {
    planType = "auto_renewing";
    planTypeLabel = "자동갱신";
  }

  let unlimitedDays = parseIsoBillingPeriodDays(billingPeriodDuration);
  let source = unlimitedDays ? "billing_period_duration" : null;

  if (!unlimitedDays) {
    const tokenText = `${planId} ${String(fallbackSku || "")}`.toLowerCase();
    const mYear = tokenText.match(/(?:^|[-_:\s])(\d+)(?:y|yr|year|years)(?:$|[-_:\s])/);
    const mMonth = tokenText.match(/(?:^|[-_:\s])(\d+)(?:m|mo|month|months)(?:$|[-_:\s])/);
    const mWeek = tokenText.match(/(?:^|[-_:\s])(\d+)(?:w|wk|week|weeks)(?:$|[-_:\s])/);
    const mDay = tokenText.match(/(?:^|[-_:\s])(\d+)(?:d|day|days)(?:$|[-_:\s])/);
    const numPeriodMatch = mYear
      ? { unit: 365, val: Number(mYear[1]) }
      : mMonth
        ? { unit: 30, val: Number(mMonth[1]) }
        : mWeek
          ? { unit: 7, val: Number(mWeek[1]) }
          : mDay
            ? { unit: 1, val: Number(mDay[1]) }
            : null;

    if (numPeriodMatch && Number.isFinite(numPeriodMatch.val) && numPeriodMatch.val > 0) {
      unlimitedDays = Math.min(3650, Math.max(1, Math.round(numPeriodMatch.val * numPeriodMatch.unit)));
      source = "base_plan_id_duration";
    } else if (/yearly|annual|year|연간|연정기/.test(tokenText)) {
      unlimitedDays = 365;
      source = "base_plan_id_keyword";
    } else if (/semiannual|halfyear|반기/.test(tokenText)) {
      unlimitedDays = 180;
      source = "base_plan_id_keyword";
    } else if (/quarterly|quarter|분기/.test(tokenText)) {
      unlimitedDays = 90;
      source = "base_plan_id_keyword";
    } else if (/monthly|month|월간|월정기/.test(tokenText)) {
      unlimitedDays = 30;
      source = "base_plan_id_keyword";
    } else if (/weekly|week|주간|주정기/.test(tokenText)) {
      unlimitedDays = 7;
      source = "base_plan_id_keyword";
    } else if (/daily|day|일간|일정기/.test(tokenText)) {
      unlimitedDays = 1;
      source = "base_plan_id_keyword";
    } else {
      unlimitedDays = 30;
      source = "default_subscription_30d";
    }
  }

  return {
    unlimitedDays,
    planType,
    planTypeLabel,
    billingPeriodDuration,
    source,
    description: `${planTypeLabel} 요금제 자동 등록 규칙 (${planId || fallbackSku}, RTDN 제어)`,
  };
}

export async function upsertIapProductsInDb(
  db,
  products,
  {
    syncedAt = new Date().toISOString(),
    markMissingInactive = false,
    overwriteExistingRules = false,
  } = {}
) {
  await ensureQuestionsSchema(db);
  const items = Array.isArray(products) ? products.filter((item) => item && item.sku) : [];
  const statements = [];
  const desiredRulesBySku = new Map();

  for (const item of items) {
    const sku = String(item.sku).trim();
    if (!sku) continue;
    const isSub = item.productType === "subscription" || item.purchaseType === "subscription";
    const status = item.status === "inactive" ? "inactive" : "active";

    statements.push(
      db
        .prepare(
          `INSERT INTO iap_products (
             sku, product_type, status, title, description, price_micros, currency, formatted_price,
             purchase_type, default_language, listings_json, raw_json, synced_at, updated_at
           ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, datetime('now'))
           ON CONFLICT(sku) DO UPDATE SET
             product_type = excluded.product_type,
             status = excluded.status,
             title = excluded.title,
             description = excluded.description,
             price_micros = excluded.price_micros,
             currency = excluded.currency,
             formatted_price = excluded.formatted_price,
             purchase_type = excluded.purchase_type,
             default_language = excluded.default_language,
             listings_json = excluded.listings_json,
             raw_json = excluded.raw_json,
             synced_at = excluded.synced_at,
             updated_at = datetime('now')`
        )
        .bind(
          sku,
          isSub ? "subscription" : "inapp",
          status,
          String(item.title || sku).trim(),
          String(item.description || "").trim(),
          Number(item.priceMicros ?? 0),
          String(item.currency || "KRW").toUpperCase(),
          String(item.formattedPrice || ""),
          String(item.purchaseType || "managedUserPurchase"),
          String(item.defaultLanguage || "ko-KR"),
          JSON.stringify(item.listings && typeof item.listings === "object" ? item.listings : {}),
          JSON.stringify(item.rawDetails && typeof item.rawDetails === "object" ? item.rawDetails : {}),
          String(syncedAt)
        )
    );

    if (status === "active" && isSub) {
      const rawPlans = Array.isArray(item.rawDetails?.basePlans) ? item.rawDetails.basePlans : [];
      for (const plan of rawPlans) {
        if (!plan || typeof plan !== "object") continue;
        const planId = String(plan.basePlanId || "").trim();
        const planState = String(plan.state || "ACTIVE").toUpperCase();
        if (!planId || planState !== "ACTIVE") continue;
        const inferred = inferSubscriptionBasePlanRule(plan, sku);
        desiredRulesBySku.set(planId, {
          sku: planId,
          parentSku: sku,
          productType: "subscription",
          grantType: "rtdn",
          grantCount: 0,
          unlimitedDays: 0,
          planType: inferred.planType,
          billingPeriodDuration: inferred.billingPeriodDuration,
          source: "subscription_base_plan",
          description: inferred.description,
        });
      }
    }

    if (status === "active" && !isSub) {
      const rawOptions = Array.isArray(item.rawDetails?.purchaseOptions)
        ? item.rawDetails.purchaseOptions
        : [];
      for (const opt of rawOptions) {
        const optId = String(opt?.purchaseOptionId || "").trim();
        const optState = String(opt?.state || "ACTIVE").toUpperCase();
        if (!optId || optState !== "ACTIVE") continue;
        const optTrailing = extractOptionTrailingCount(optId);
        if (optTrailing !== null && optTrailing <= 1000000) {
          desiredRulesBySku.set(optId, {
            sku: optId,
            parentSku: sku,
            productType: "inapp",
            grantType: "count",
            grantCount: optTrailing,
            unlimitedDays: 0,
            source: "option_sku_suffix",
            description: `옵션 ID 접미사(${optTrailing}) 자동 등록 규칙`,
          });
        }
      }
      const trailingCount = extractSkuTrailingCount(sku);
      if (trailingCount !== null && trailingCount <= 1000000) {
        desiredRulesBySku.set(sku, {
          sku,
          parentSku: sku,
          productType: "inapp",
          grantType: "count",
          grantCount: trailingCount,
          unlimitedDays: 0,
          source: "sku_suffix",
          description: `SKU 접미사(_${trailingCount}) 자동 등록 규칙`,
        });
      }
    }
  }

  // Reconcile desired auto-rules against existing DB rows
  const desiredRules = Array.from(desiredRulesBySku.values());
  const existingRuleMap = new Map();
  if (desiredRules.length > 0) {
    const skus = desiredRules.map((r) => r.sku);
    const placeholders = skus.map((_, idx) => `?${idx + 1}`).join(", ");
    try {
      const existingRes = await db
        .prepare(
          `SELECT sku, quota_key, grant_type, grant_count, unlimited_days, is_active, description
           FROM iap_product_rules
           WHERE sku IN (${placeholders})`
        )
        .bind(...skus)
        .all();
      for (const row of existingRes?.results || []) {
        if (row?.sku) {
          existingRuleMap.set(String(row.sku), row);
        }
      }
    } catch {
      // ignore read failure and fall back to INSERT OR IGNORE below
    }
  }

  let autoRegisteredRulesCount = 0;
  let autoUpdatedRulesCount = 0;
  const autoRules = [];

  for (const r of desiredRules) {
    const existing = existingRuleMap.get(r.sku);
    if (!existing) {
      statements.push(
        db
          .prepare(
            `INSERT OR IGNORE INTO iap_product_rules (
               sku, quota_key, grant_type, grant_count, unlimited_days, is_active, description, updated_at
             ) VALUES (?1, 'default', ?2, ?3, ?4, 1, ?5, datetime('now'))`
          )
          .bind(r.sku, r.grantType, r.grantCount, r.unlimitedDays, r.description)
      );
      autoRegisteredRulesCount += 1;
      autoRules.push({
        sku: r.sku,
        parentSku: r.parentSku,
        productType: r.productType,
        grantType: r.grantType,
        grantCount: r.grantCount,
        unlimitedDays: r.unlimitedDays,
        ...(r.planType ? { planType: r.planType } : {}),
        ...(r.billingPeriodDuration ? { billingPeriodDuration: r.billingPeriodDuration } : {}),
        source: r.source,
        action: "inserted",
      });
      continue;
    }

    const canAutoUpdate =
      Boolean(overwriteExistingRules) || isAutoManagedRuleDescription(existing.description);
    const valueChanged =
      String(existing.grant_type) !== r.grantType ||
      Number(existing.grant_count ?? 0) !== r.grantCount ||
      Number(existing.unlimited_days ?? 0) !== r.unlimitedDays ||
      String(existing.description || "") !== r.description;

    if (canAutoUpdate && valueChanged) {
      statements.push(
        db
          .prepare(
            `UPDATE iap_product_rules
             SET grant_type = ?1,
                 grant_count = ?2,
                 unlimited_days = ?3,
                 description = ?4,
                 updated_at = datetime('now')
             WHERE sku = ?5`
          )
          .bind(r.grantType, r.grantCount, r.unlimitedDays, r.description, r.sku)
      );
      autoUpdatedRulesCount += 1;
      autoRules.push({
        sku: r.sku,
        parentSku: r.parentSku,
        productType: r.productType,
        grantType: r.grantType,
        grantCount: r.grantCount,
        unlimitedDays: r.unlimitedDays,
        ...(r.planType ? { planType: r.planType } : {}),
        ...(r.billingPeriodDuration ? { billingPeriodDuration: r.billingPeriodDuration } : {}),
        source: r.source,
        action: "updated",
      });
    } else {
      autoRules.push({
        sku: r.sku,
        parentSku: r.parentSku,
        productType: r.productType,
        grantType: String(existing.grant_type || r.grantType),
        grantCount: Number(existing.grant_count ?? r.grantCount),
        unlimitedDays: Number(existing.unlimited_days ?? r.unlimitedDays),
        ...(r.planType ? { planType: r.planType } : {}),
        ...(r.billingPeriodDuration ? { billingPeriodDuration: r.billingPeriodDuration } : {}),
        source: r.source,
        action: canAutoUpdate ? "kept" : "kept_manual",
      });
    }
  }

  let inactivatedCount = 0;
  if (markMissingInactive) {
    const activeSkus = items.map((item) => String(item.sku).trim()).filter(Boolean);
    if (activeSkus.length > 0) {
      const placeholders = activeSkus.map((_, idx) => `?${idx + 1}`).join(", ");
      const res = await db
        .prepare(
          `UPDATE iap_products
           SET status = 'inactive', synced_at = ?${activeSkus.length + 1}, updated_at = datetime('now')
           WHERE status != 'inactive' AND sku NOT IN (${placeholders})`
        )
        .bind(...activeSkus, String(syncedAt))
        .run();
      inactivatedCount = Number(res?.meta?.changes ?? 0);
    } else {
      const res = await db
        .prepare(
          `UPDATE iap_products
           SET status = 'inactive', synced_at = ?1, updated_at = datetime('now')
           WHERE status != 'inactive'`
        )
        .bind(String(syncedAt))
        .run();
      inactivatedCount = Number(res?.meta?.changes ?? 0);
    }
  }

  if (statements.length > 0) {
    await db.batch(statements);
  }

  return {
    savedCount: statements.length,
    inactivatedCount,
    autoRegisteredRulesCount,
    autoUpdatedRulesCount,
    autoRules,
  };
}

export async function listIapProductsFromDb(db, { activeOnly = false, productType = null } = {}) {
  await ensureQuestionsSchema(db);
  const conditions = [];
  const bindings = [];

  if (activeOnly) {
    conditions.push(`status = 'active'`);
  }
  if (productType === "inapp" || productType === "subscription") {
    bindings.push(productType);
    conditions.push(`product_type = ?${bindings.length}`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const stmt =
    bindings.length > 0
      ? db.prepare(`SELECT * FROM iap_products ${whereSql} ORDER BY product_type ASC, sku ASC`).bind(...bindings)
      : db.prepare(`SELECT * FROM iap_products ${whereSql} ORDER BY product_type ASC, sku ASC`);
  const res = await stmt.all();
  return (res?.results || []).map(formatIapProductRow).filter(Boolean);
}

export async function countIapProductsInDb(db) {
  await ensureQuestionsSchema(db);
  const row = await db.prepare("SELECT COUNT(*) AS cnt FROM iap_products").first();
  return Number(row?.cnt ?? 0);
}

export async function getIapLastSyncedAtFromDb(db) {
  await ensureQuestionsSchema(db);
  const row = await db.prepare("SELECT MAX(synced_at) AS last_synced_at FROM iap_products").first();
  return row?.last_synced_at ? String(row.last_synced_at) : null;
}

const VALID_GRANT_TYPES = new Set(["count", "unlimited_days", "unlimited_forever", "rtdn"]);
const QUOTA_KEY_REGEX = /^[a-zA-Z0-9._:-]{1,64}$/;

function isUnlimitedGrantType(grantType) {
  const t = String(grantType || "").trim();
  return t === "unlimited_days" || t === "unlimited_forever" || t === "rtdn";
}

export function normalizeQuotaKey(rawKey) {
  const clean = String(rawKey ?? "default").trim();
  if (!clean) return "default";
  if (!QUOTA_KEY_REGEX.test(clean)) return null;
  return clean;
}

function formatIapProductRuleRow(row) {
  if (!row) return null;
  return {
    sku: String(row.sku || ""),
    quotaKey: String(row.quota_key || "default"),
    grantType: VALID_GRANT_TYPES.has(row.grant_type) ? row.grant_type : "count",
    grantCount: Number(row.grant_count ?? 0),
    unlimitedDays: Number(row.unlimited_days ?? 0),
    isActive: Boolean(Number(row.is_active ?? 1)),
    description: String(row.description || ""),
    updatedAt: row.updated_at || null,
  };
}

function formatUserUsageQuotaRow(row) {
  if (!row) return null;
  const nowMs = Date.now();
  const rawExpires = row.unlimited_expires_at ? String(row.unlimited_expires_at) : null;
  const expiresMs = rawExpires ? Date.parse(rawExpires) : NaN;
  const flagUnlimited = Boolean(Number(row.is_unlimited ?? 0));
  const unlimitedActive =
    flagUnlimited && (!rawExpires || (!Number.isNaN(expiresMs) && expiresMs > nowMs));
  return {
    userKey: String(row.user_key || ""),
    quotaKey: String(row.quota_key || "default"),
    remainingCount: Math.max(0, Number(row.remaining_count ?? 0)),
    totalGrantedCount: Math.max(0, Number(row.total_granted_count ?? 0)),
    totalConsumedCount: Math.max(0, Number(row.total_consumed_count ?? 0)),
    isUnlimited: unlimitedActive,
    unlimitedExpiresAt: rawExpires,
    updatedAt: row.updated_at || null,
  };
}

function formatUserUsageQuotaLogRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id ?? 0),
    userKey: String(row.user_key || ""),
    quotaKey: String(row.quota_key || "default"),
    action: String(row.action || ""),
    delta: Number(row.delta ?? 0),
    balanceAfter: Number(row.balance_after ?? 0),
    sku: row.sku || null,
    productType: row.product_type || null,
    orderId: row.order_id || null,
    idempotencyKey: row.idempotency_key || null,
    verificationStatus: row.verification_status || null,
    reason: row.reason || null,
    meta: safeParseJsonObject(row.meta_json, {}),
    createdAt: row.created_at || null,
  };
}

function isUniqueConstraintError(err) {
  const msg = String(err?.message || err || "");
  return /UNIQUE constraint failed/i.test(msg);
}

export async function upsertIapProductRuleInDb(db, rule) {
  await ensureQuestionsSchema(db);
  const sku = String(rule?.sku ?? "").trim();
  if (!sku || sku.length > 150) {
    const err = new Error("유효한 상품 SKU가 필요합니다.");
    err.status = 400;
    throw err;
  }
  const quotaKey = normalizeQuotaKey(rule?.quotaKey);
  if (!quotaKey) {
    const err = new Error("quotaKey 형식이 올바르지 않습니다. (영문/숫자/._:- 1~64자)");
    err.status = 400;
    throw err;
  }
  const grantType = String(rule?.grantType ?? "count").trim();
  if (!VALID_GRANT_TYPES.has(grantType)) {
    const err = new Error(
      "grantType은 'count', 'unlimited_days', 'unlimited_forever', 'rtdn' 중 하나여야 합니다."
    );
    err.status = 400;
    throw err;
  }
  const grantCount = Math.floor(Number(rule?.grantCount ?? 0));
  const unlimitedDays = Math.floor(Number(rule?.unlimitedDays ?? 0));
  if (grantType === "count" && (!Number.isFinite(grantCount) || grantCount <= 0 || grantCount > 1000000)) {
    const err = new Error("grantType이 'count'일 때는 1~1,000,000 사이의 grantCount가 필요합니다.");
    err.status = 400;
    throw err;
  }
  if (grantType === "unlimited_days" && (!Number.isFinite(unlimitedDays) || unlimitedDays <= 0 || unlimitedDays > 3650)) {
    const err = new Error("grantType이 'unlimited_days'일 때는 1~3,650 사이의 unlimitedDays가 필요합니다.");
    err.status = 400;
    throw err;
  }
  const isActive = rule?.isActive === false ? 0 : 1;
  const description = String(rule?.description ?? "").trim().slice(0, 500);

  await db
    .prepare(
      `INSERT INTO iap_product_rules (
         sku, quota_key, grant_type, grant_count, unlimited_days, is_active, description, updated_at
       ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, datetime('now'))
       ON CONFLICT(sku) DO UPDATE SET
         quota_key = excluded.quota_key,
         grant_type = excluded.grant_type,
         grant_count = excluded.grant_count,
         unlimited_days = excluded.unlimited_days,
         is_active = excluded.is_active,
         description = excluded.description,
         updated_at = datetime('now')`
    )
    .bind(
      sku,
      quotaKey,
      grantType,
      grantType === "count" ? grantCount : 0,
      grantType === "unlimited_days" ? unlimitedDays : 0,
      isActive,
      description
    )
    .run();

  const row = await db.prepare("SELECT * FROM iap_product_rules WHERE sku = ?1 LIMIT 1").bind(sku).first();
  return formatIapProductRuleRow(row);
}

export async function getIapProductRuleFromDb(db, sku) {
  await ensureQuestionsSchema(db);
  const cleanSku = String(sku ?? "").trim();
  if (!cleanSku) return null;
  const row = await db.prepare("SELECT * FROM iap_product_rules WHERE sku = ?1 LIMIT 1").bind(cleanSku).first();
  return formatIapProductRuleRow(row);
}

export async function listIapProductRulesFromDb(db) {
  await ensureQuestionsSchema(db);
  const res = await db.prepare("SELECT * FROM iap_product_rules ORDER BY sku ASC").all();
  return (res?.results || []).map(formatIapProductRuleRow).filter(Boolean);
}

export async function deleteIapProductRuleFromDb(db, sku) {
  await ensureQuestionsSchema(db);
  const cleanSku = String(sku ?? "").trim();
  if (!cleanSku) return false;
  const res = await db.prepare("DELETE FROM iap_product_rules WHERE sku = ?1").bind(cleanSku).run();
  return Number(res?.meta?.changes ?? 0) > 0;
}

export function buildIapCatalogKeyIndex(products = []) {
  const index = new Map();
  const register = (key, entry) => {
    const clean = String(key || "").trim();
    if (!clean) return;
    const prev = index.get(clean);
    if (!prev || (prev.catalogStatus !== "active" && entry.catalogStatus === "active")) {
      index.set(clean, entry);
    }
  };

  for (const prod of Array.isArray(products) ? products : []) {
    const sku = String(prod?.sku || "").trim();
    if (!sku) continue;
    const prodStatus = prod?.status === "inactive" ? "inactive" : "active";
    register(sku, {
      matchedProductSku: sku,
      matchedBy: "productId",
      catalogStatus: prodStatus,
    });

    const rawDetails = prod?.rawDetails && typeof prod.rawDetails === "object" ? prod.rawDetails : {};
    const rawOptions = Array.isArray(rawDetails.purchaseOptions) ? rawDetails.purchaseOptions : [];
    for (const opt of rawOptions) {
      const optId = String(opt?.purchaseOptionId || "").trim();
      if (!optId) continue;
      const optState = String(opt?.state || "ACTIVE").toUpperCase();
      const optStatus = prodStatus === "active" && optState === "ACTIVE" ? "active" : "inactive";
      register(optId, { matchedProductSku: sku, matchedBy: "optionId", catalogStatus: optStatus });
      register(`${sku}:${optId}`, { matchedProductSku: sku, matchedBy: "optionId", catalogStatus: optStatus });
      const optOffers = Array.isArray(opt?.offers) ? opt.offers : [];
      for (const offer of optOffers) {
        const offerId = String(offer?.offerId || "").trim();
        if (!offerId) continue;
        const offerState = String(offer?.state || "ACTIVE").toUpperCase();
        const offerStatus = optStatus === "active" && offerState === "ACTIVE" ? "active" : "inactive";
        register(offerId, { matchedProductSku: sku, matchedBy: "offerId", catalogStatus: offerStatus });
        register(`${optId}:${offerId}`, { matchedProductSku: sku, matchedBy: "optionId", catalogStatus: offerStatus });
        register(`${sku}:${optId}:${offerId}`, { matchedProductSku: sku, matchedBy: "optionId", catalogStatus: offerStatus });
      }
    }

    const rawPlans = Array.isArray(rawDetails.basePlans) ? rawDetails.basePlans : [];
    for (const plan of rawPlans) {
      const planId = String(plan?.basePlanId || "").trim();
      if (!planId) continue;
      const planState = String(plan?.state || "ACTIVE").toUpperCase();
      const planStatus = prodStatus === "active" && planState === "ACTIVE" ? "active" : "inactive";
      register(planId, { matchedProductSku: sku, matchedBy: "basePlanId", catalogStatus: planStatus });
      register(`${sku}:${planId}`, { matchedProductSku: sku, matchedBy: "basePlanId", catalogStatus: planStatus });
      const planOffers = Array.isArray(plan?.offers) ? plan.offers : [];
      for (const offer of planOffers) {
        const offerId = String(offer?.offerId || "").trim();
        if (!offerId) continue;
        const offerState = String(offer?.state || "ACTIVE").toUpperCase();
        const offerStatus = planStatus === "active" && offerState === "ACTIVE" ? "active" : "inactive";
        register(offerId, { matchedProductSku: sku, matchedBy: "offerId", catalogStatus: offerStatus });
        register(`${planId}:${offerId}`, { matchedProductSku: sku, matchedBy: "basePlanId", catalogStatus: offerStatus });
        register(`${sku}:${planId}:${offerId}`, { matchedProductSku: sku, matchedBy: "basePlanId", catalogStatus: offerStatus });
      }
    }

    const rawOffers = Array.isArray(rawDetails.offers) ? rawDetails.offers : [];
    for (const offer of rawOffers) {
      const offerId = String(offer?.offerId || "").trim();
      if (!offerId) continue;
      const offerState = String(offer?.state || "ACTIVE").toUpperCase();
      const offerStatus = prodStatus === "active" && offerState === "ACTIVE" ? "active" : "inactive";
      register(offerId, { matchedProductSku: sku, matchedBy: "offerId", catalogStatus: offerStatus });
      const optId = String(offer?.purchaseOptionId || offer?.basePlanId || "").trim();
      if (optId) {
        register(`${optId}:${offerId}`, { matchedProductSku: sku, matchedBy: "optionId", catalogStatus: offerStatus });
        register(`${sku}:${optId}:${offerId}`, { matchedProductSku: sku, matchedBy: "optionId", catalogStatus: offerStatus });
      }
    }
  }

  return index;
}

export const DEFAULT_INITIAL_QUOTA_COUNT = 1;

export function extractSkuTrailingCount(sku) {
  const match = String(sku ?? "").trim().match(/_(\d+)$/);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

export function extractOptionTrailingCount(optionId) {
  const match = String(optionId ?? "").trim().match(/[-_](\d+)$/);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function expandSkuVariantKeys(keys) {
  const out = [];
  const seen = new Set();
  const push = (k) => {
    const clean = String(k || "").trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    out.push(clean);
  };
  for (const key of keys) {
    push(key);
    if (key.includes("-")) push(key.replace(/-/g, "_"));
    if (key.includes("_")) push(key.replace(/_/g, "-"));
  }
  return out;
}

export async function resolveEffectiveIapProductRuleFromDb(
  db,
  sku,
  { optionId = null, offerId = null, productType = null } = {}
) {
  const cleanSku = String(sku ?? "").trim();
  const cleanOptionId = String(optionId ?? "").trim();
  const cleanOfferId = String(offerId ?? "").trim();
  const isSubscription = String(productType ?? "").trim().toLowerCase() === "subscription";

  if (!cleanSku && !cleanOptionId) return null;

  // 1. When purchased product has an option (purchaseOptionId / basePlanId), look up SKU rule by optionId first
  if (cleanOptionId) {
    const rawOptionCandidates = [];
    if (cleanSku && cleanOfferId) {
      rawOptionCandidates.push(`${cleanSku}:${cleanOptionId}:${cleanOfferId}`);
    }
    if (cleanOfferId) {
      rawOptionCandidates.push(`${cleanOptionId}:${cleanOfferId}`);
    }
    if (cleanSku) {
      rawOptionCandidates.push(`${cleanSku}:${cleanOptionId}`);
    }
    rawOptionCandidates.push(cleanOptionId);
    const optionCandidates = expandSkuVariantKeys(rawOptionCandidates);

    for (const candidateKey of optionCandidates) {
      const dbOptRule = await getIapProductRuleFromDb(db, candidateKey);
      if (dbOptRule) {
        return {
          ...dbOptRule,
          ruleSource: "db_option_rule",
          matchedKey: candidateKey,
          matchedBy: "optionId",
          blockedByInactiveRule: !dbOptRule.isActive,
        };
      }
    }

    if (!isSubscription) {
      const optTrailingCount = extractOptionTrailingCount(cleanOptionId);
      if (optTrailingCount !== null && optTrailingCount <= 1000000) {
        return {
          sku: cleanOptionId,
          quotaKey: "default",
          grantType: "count",
          grantCount: optTrailingCount,
          unlimitedDays: 0,
          isActive: true,
          description: `옵션 ID 접미사(${optTrailingCount}) 자동 규칙`,
          updatedAt: null,
          ruleSource: "option_sku_suffix",
          matchedKey: cleanOptionId,
          matchedBy: "optionId",
          blockedByInactiveRule: false,
        };
      }
    }

    if (cleanOfferId) {
      const dbOfferRule = await getIapProductRuleFromDb(db, cleanOfferId);
      if (dbOfferRule) {
        return {
          ...dbOfferRule,
          ruleSource: "db_offer_rule",
          matchedKey: cleanOfferId,
          matchedBy: "offerId",
          blockedByInactiveRule: !dbOfferRule.isActive,
        };
      }
    }
  }

  // 2. When there is no option (or optionId has no specific rule), look up by product ID (`sku`)
  if (cleanSku) {
    const skuCandidates = expandSkuVariantKeys([cleanSku]);
    for (const candidateKey of skuCandidates) {
      const dbRule = await getIapProductRuleFromDb(db, candidateKey);
      if (dbRule) {
        return {
          ...dbRule,
          ruleSource: "db_rule",
          matchedKey: candidateKey,
          matchedBy: "productId",
          blockedByInactiveRule: !dbRule.isActive,
        };
      }
    }

    if (!isSubscription) {
      const trailingCount = extractSkuTrailingCount(cleanSku);
      if (trailingCount !== null && trailingCount <= 1000000) {
        return {
          sku: cleanSku,
          quotaKey: "default",
          grantType: "count",
          grantCount: trailingCount,
          unlimitedDays: 0,
          isActive: true,
          description: `SKU 접미사(_${trailingCount}) 자동 규칙`,
          updatedAt: null,
          ruleSource: "sku_suffix",
          matchedKey: cleanSku,
          matchedBy: "productId",
          blockedByInactiveRule: false,
        };
      }
    }
  }

  return null;
}

/**
 * Resolves the minimum initial count for a quotaKey by utilizing configured SKU rules:
 * 1) Active `iap_product_rules` (`grant_type = 'count'`): prefers rules whose SKU/optionId ends with `_<number>` or `-<number>`
 *    (using `grant_count` configured on the rule, or trailing number), or the minimum `grant_count`
 *    among active `count` rules if none match the suffix pattern.
 * 2) Active `iap_products` (`product_type = 'inapp'`) checking active `purchaseOptions` ending with `-<number>` or product SKU ending with `_<number>`.
 * 3) Fallback to DEFAULT_INITIAL_QUOTA_COUNT (1) if none match.
 */
export async function resolveMinInitialQuotaCountFromDb(db, quotaKey = null) {
  const cleanKey = quotaKey ? normalizeQuotaKey(quotaKey) : null;
  let suffixMin = null;
  let suffixSku = null;
  let anyRuleMin = null;
  let anyRuleSku = null;

  // 1. Check active count rules configured on SKUs/options (using grant_count from iap_product_rules)
  try {
    const ruleStmt = cleanKey
      ? db
          .prepare(
            `SELECT sku, grant_count FROM iap_product_rules
             WHERE is_active = 1 AND grant_type = 'count' AND quota_key = ?1`
          )
          .bind(cleanKey)
      : db.prepare(
          `SELECT sku, grant_count FROM iap_product_rules
           WHERE is_active = 1 AND grant_type = 'count'`
        );
    const ruleRes = await ruleStmt.all();
    for (const row of ruleRes?.results || []) {
      const sku = String(row?.sku || "").trim();
      const configuredCount = Math.floor(Number(row?.grant_count ?? 0));
      const trailing = extractSkuTrailingCount(sku) ?? extractOptionTrailingCount(sku);
      const effectiveCount =
        Number.isFinite(configuredCount) && configuredCount > 0 ? configuredCount : trailing;

      if (effectiveCount === null || effectiveCount <= 0) continue;

      if (trailing !== null && (suffixMin === null || effectiveCount < suffixMin)) {
        suffixMin = effectiveCount;
        suffixSku = sku;
      }
      if (anyRuleMin === null || effectiveCount < anyRuleMin) {
        anyRuleMin = effectiveCount;
        anyRuleSku = sku;
      }
    }
  } catch {
    // ignore if table unavailable
  }

  if (suffixMin !== null) {
    return {
      count: suffixMin,
      matchedSku: suffixSku,
      source: "rule_sku_suffix_min",
    };
  }
  if (anyRuleMin !== null) {
    return {
      count: anyRuleMin,
      matchedSku: anyRuleSku,
      source: "rule_grant_count_min",
    };
  }

  // 2. Fallback to active one-time products in iap_products (`purchaseOptions` `-<number>` or SKU `_<number>`)
  let prodMin = null;
  let prodSku = null;
  try {
    const prodRes = await db
      .prepare(
        `SELECT sku, raw_json FROM iap_products
         WHERE status = 'active' AND product_type = 'inapp'`
      )
      .all();
    for (const row of prodRes?.results || []) {
      const rawDetails = safeParseJsonObject(row?.raw_json, {});
      const rawOptions = Array.isArray(rawDetails?.purchaseOptions) ? rawDetails.purchaseOptions : [];
      for (const opt of rawOptions) {
        const optId = String(opt?.purchaseOptionId || "").trim();
        const optState = String(opt?.state || "ACTIVE").toUpperCase();
        if (!optId || optState !== "ACTIVE") continue;
        const optTrailing = extractOptionTrailingCount(optId);
        if (optTrailing !== null && (prodMin === null || optTrailing < prodMin)) {
          prodMin = optTrailing;
          prodSku = optId;
        }
      }
      const trailing = extractSkuTrailingCount(row?.sku);
      if (trailing !== null && (prodMin === null || trailing < prodMin)) {
        prodMin = trailing;
        prodSku = String(row.sku);
      }
    }
  } catch {
    // ignore if table unavailable
  }

  if (prodMin !== null) {
    return {
      count: prodMin,
      matchedSku: prodSku,
      source: "min_product_sku_suffix",
    };
  }

  return {
    count: DEFAULT_INITIAL_QUOTA_COUNT,
    matchedSku: null,
    source: "fallback_default",
  };
}

/**
 * Ensures a user has received the minimum SKU suffix count (e.g. `quiz_5` -> 5) once per quota_key.
 * Strictly idempotent via UNIQUE (user_key, idempotency_key).
 */
export async function ensureInitialUserUsageQuotaInDb(
  db,
  userKey,
  { defaultCount = null, quotaKeys = null } = {}
) {
  await ensureQuestionsSchema(db);
  const cleanUser = String(userKey ?? "").trim();
  if (!cleanUser) return { grantedKeys: [] };

  let targetKeys = [];
  if (Array.isArray(quotaKeys) && quotaKeys.length > 0) {
    targetKeys = Array.from(
      new Set(quotaKeys.map((k) => normalizeQuotaKey(k)).filter(Boolean))
    );
  } else {
    const keySet = new Set();
    try {
      const ruleRes = await db
        .prepare(
          `SELECT DISTINCT quota_key FROM iap_product_rules
           WHERE is_active = 1 AND grant_type = 'count'`
        )
        .all();
      for (const r of ruleRes?.results || []) {
        const k = normalizeQuotaKey(r?.quota_key);
        if (k) keySet.add(k);
      }
    } catch {
      // ignore if rules table empty or unavailable
    }
    if (keySet.size === 0) {
      keySet.add("default");
    }
    targetKeys = Array.from(keySet);
  }

  const explicitCount =
    defaultCount !== null && defaultCount !== undefined && Number(defaultCount) > 0
      ? Math.floor(Number(defaultCount))
      : null;

  const grantedKeys = [];
  for (const key of targetKeys) {
    const idemKey = `initial_signup:${key}`;

    // Skip quickly if already granted previously
    const existingLog = await db
      .prepare(
        "SELECT id FROM user_usage_quota_logs WHERE user_key = ?1 AND idempotency_key = ?2 LIMIT 1"
      )
      .bind(cleanUser, idemKey)
      .first();
    if (existingLog) continue;

    const resolved = explicitCount
      ? { count: explicitCount, matchedSku: null, source: "explicit_default" }
      : await resolveMinInitialQuotaCountFromDb(db, key);
    const grantCount = Math.max(1, resolved.count);

    // Reserve idempotency log FIRST to guarantee single initial grant under concurrency
    let logId = 0;
    try {
      const logRes = await db
        .prepare(
          `INSERT INTO user_usage_quota_logs (
             user_key, quota_key, action, delta, balance_after,
             idempotency_key, verification_status, reason, meta_json, created_at
           ) VALUES (?1, ?2, 'grant', ?3, ?3, ?4, 'initial_default', 'signup_default_quota', ?5, datetime('now'))`
        )
        .bind(
          cleanUser,
          key,
          grantCount,
          idemKey,
          JSON.stringify({
            source: resolved.source,
            matchedSku: resolved.matchedSku,
            defaultCount: grantCount,
          })
        )
        .run();
      logId = Number(logRes?.meta?.last_row_id ?? 0);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        continue;
      }
      throw err;
    }

    await db
      .prepare(
        `INSERT OR IGNORE INTO user_usage_quotas (
           user_key, quota_key, remaining_count, total_granted_count, total_consumed_count, is_unlimited, updated_at
         ) VALUES (?1, ?2, 0, 0, 0, 0, datetime('now'))`
      )
      .bind(cleanUser, key)
      .run();

    await db
      .prepare(
        `UPDATE user_usage_quotas
         SET remaining_count = remaining_count + ?3,
             total_granted_count = total_granted_count + ?3,
             updated_at = datetime('now')
         WHERE user_key = ?1 AND quota_key = ?2`
      )
      .bind(cleanUser, key, grantCount)
      .run();

    if (logId) {
      const updatedRow = await db
        .prepare("SELECT remaining_count FROM user_usage_quotas WHERE user_key = ?1 AND quota_key = ?2 LIMIT 1")
        .bind(cleanUser, key)
        .first();
      await db
        .prepare("UPDATE user_usage_quota_logs SET balance_after = ?1 WHERE id = ?2")
        .bind(Math.max(0, Number(updatedRow?.remaining_count ?? grantCount)), logId)
        .run();
    }

    grantedKeys.push(key);
  }

  return { grantedKeys };
}

export async function getUserUsageQuotaFromDb(
  db,
  userKey,
  { quotaKey = null, includeLogs = false, logLimit = 20, skipInitialGrant = false } = {}
) {
  await ensureQuestionsSchema(db);
  const cleanUser = String(userKey ?? "").trim();
  if (!cleanUser) {
    return { quotas: [], logs: [] };
  }

  if (!skipInitialGrant) {
    await ensureInitialUserUsageQuotaInDb(
      db,
      cleanUser,
      quotaKey ? { quotaKeys: [quotaKey] } : {}
    ).catch(() => null);
  }

  let quotaRows = [];
  if (quotaKey) {
    const cleanKey = normalizeQuotaKey(quotaKey) || "default";
    const row = await db
      .prepare("SELECT * FROM user_usage_quotas WHERE user_key = ?1 AND quota_key = ?2 LIMIT 1")
      .bind(cleanUser, cleanKey)
      .first();
    quotaRows = row
      ? [formatUserUsageQuotaRow(row)]
      : [
          {
            userKey: cleanUser,
            quotaKey: cleanKey,
            remainingCount: 0,
            totalGrantedCount: 0,
            totalConsumedCount: 0,
            isUnlimited: false,
            unlimitedExpiresAt: null,
            updatedAt: null,
          },
        ];
  } else {
    const res = await db
      .prepare("SELECT * FROM user_usage_quotas WHERE user_key = ?1 ORDER BY quota_key ASC")
      .bind(cleanUser)
      .all();
    quotaRows = (res?.results || []).map(formatUserUsageQuotaRow).filter(Boolean);
  }

  let logs = [];
  if (includeLogs) {
    const safeLimit = Math.min(100, Math.max(1, Number(logLimit) || 20));
    const logRes = quotaKey
      ? await db
          .prepare(
            `SELECT * FROM user_usage_quota_logs
             WHERE user_key = ?1 AND quota_key = ?2
             ORDER BY id DESC LIMIT ?3`
          )
          .bind(cleanUser, normalizeQuotaKey(quotaKey) || "default", safeLimit)
          .all()
      : await db
          .prepare(
            `SELECT * FROM user_usage_quota_logs
             WHERE user_key = ?1
             ORDER BY id DESC LIMIT ?2`
          )
          .bind(cleanUser, safeLimit)
          .all();
    logs = (logRes?.results || []).map(formatUserUsageQuotaLogRow).filter(Boolean);
  }

  return { quotas: quotaRows, logs };
}

export async function grantUserUsageQuotaInDb(
  db,
  {
    userKey,
    quotaKey = "default",
    grantType = "count",
    grantCount = 0,
    unlimitedDays = 0,
    sku = null,
    productType = "inapp",
    purchaseToken = null,
    orderId = null,
    idempotencyKey = null,
    verificationStatus = "verified",
    reason = "iap_purchase",
    meta = {},
    expiresAtOverride = null,
  }
) {
  await ensureQuestionsSchema(db);
  const cleanUser = String(userKey ?? "").trim();
  const cleanKey = normalizeQuotaKey(quotaKey) || "default";
  const cleanToken = purchaseToken ? String(purchaseToken).trim() : null;
  const cleanIdem = idempotencyKey ? String(idempotencyKey).trim() : null;

  // Ensure initial default count (1) is applied before purchase grant so user keeps free credit + purchased credit
  if (grantType === "count") {
    await ensureInitialUserUsageQuotaInDb(db, cleanUser, { quotaKeys: [cleanKey] }).catch(() => null);
  }

  // 1. Check duplicate purchaseToken first
  if (cleanToken) {
    const existingByToken = await db
      .prepare("SELECT * FROM user_usage_quota_logs WHERE purchase_token = ?1 LIMIT 1")
      .bind(cleanToken)
      .first();
    if (existingByToken) {
      if (String(existingByToken.user_key) !== cleanUser) {
        const err = new Error("이미 다른 계정에서 사용된 결제 토큰입니다.");
        err.status = 409;
        err.code = "PURCHASE_TOKEN_ALREADY_USED";
        throw err;
      }
      const { quotas } = await getUserUsageQuotaFromDb(db, cleanUser, {
        quotaKey: cleanKey,
        skipInitialGrant: true,
      });
      return {
        alreadyProcessed: true,
        quota: quotas[0],
        log: formatUserUsageQuotaLogRow(existingByToken),
      };
    }
  }

  // 2. Check duplicate idempotencyKey for this user
  if (cleanIdem) {
    const existingByIdem = await db
      .prepare(
        "SELECT * FROM user_usage_quota_logs WHERE user_key = ?1 AND idempotency_key = ?2 LIMIT 1"
      )
      .bind(cleanUser, cleanIdem)
      .first();
    if (existingByIdem) {
      const { quotas } = await getUserUsageQuotaFromDb(db, cleanUser, {
        quotaKey: cleanKey,
        skipInitialGrant: true,
      });
      return {
        alreadyProcessed: true,
        quota: quotas[0],
        log: formatUserUsageQuotaLogRow(existingByIdem),
      };
    }
  }

  // 3. Ensure quota row exists and read current state
  await db
    .prepare(
      `INSERT OR IGNORE INTO user_usage_quotas (
         user_key, quota_key, remaining_count, total_granted_count, total_consumed_count, is_unlimited, updated_at
       ) VALUES (?1, ?2, 0, 0, 0, 0, datetime('now'))`
    )
    .bind(cleanUser, cleanKey)
    .run();

  const currentRow = await db
    .prepare("SELECT * FROM user_usage_quotas WHERE user_key = ?1 AND quota_key = ?2 LIMIT 1")
    .bind(cleanUser, cleanKey)
    .first();

  const currentRemaining = Math.max(0, Number(currentRow?.remaining_count ?? 0));
  const delta = grantType === "count" ? Math.max(0, Math.floor(Number(grantCount) || 0)) : 0;

  let nextIsUnlimited = Number(currentRow?.is_unlimited ?? 0);
  let nextExpiresAt = currentRow?.unlimited_expires_at ? String(currentRow.unlimited_expires_at) : null;

  if (grantType === "unlimited_forever" || grantType === "rtdn") {
    nextIsUnlimited = 1;
    // RTDN-controlled subscriptions are revoked/extended strictly by RTDN & Play sync,
    // not by a local clock cutoff; expiryTime is stored on user_subscriptions for display.
    nextExpiresAt = null;
  } else if (grantType === "unlimited_days") {
    nextIsUnlimited = 1;
    if (expiresAtOverride) {
      const overrideMs = Date.parse(String(expiresAtOverride));
      const curMs = nextExpiresAt ? Date.parse(nextExpiresAt) : NaN;
      if (!Number.isNaN(overrideMs)) {
        nextExpiresAt =
          !Number.isNaN(curMs) && curMs > overrideMs
            ? new Date(curMs).toISOString()
            : new Date(overrideMs).toISOString();
      }
    } else {
      const days = Math.max(0, Math.floor(Number(unlimitedDays) || 0));
      const baseMs = Math.max(
        Date.now(),
        nextExpiresAt && !Number.isNaN(Date.parse(nextExpiresAt)) ? Date.parse(nextExpiresAt) : 0
      );
      if (days > 0) {
        nextExpiresAt = new Date(baseMs + days * 24 * 60 * 60 * 1000).toISOString();
      }
    }
  }

  // 4. Insert idempotent ledger row BEFORE mutating quota to block concurrent replay races
  let insertedLogId = null;
  try {
    const logRes = await db
      .prepare(
        `INSERT INTO user_usage_quota_logs (
           user_key, quota_key, action, delta, balance_after, sku, product_type,
           purchase_token, order_id, idempotency_key, verification_status, reason, meta_json, created_at
         ) VALUES (?1, ?2, 'grant', ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, datetime('now'))`
      )
      .bind(
        cleanUser,
        cleanKey,
        delta,
        currentRemaining + delta,
        sku ? String(sku).trim() : null,
        productType ? String(productType).trim() : null,
        cleanToken,
        orderId ? String(orderId).trim() : null,
        cleanIdem,
        String(verificationStatus || "verified"),
        String(reason || "iap_purchase").slice(0, 200),
        JSON.stringify(meta && typeof meta === "object" ? meta : {})
      )
      .run();
    insertedLogId = Number(logRes?.meta?.last_row_id ?? 0);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      if (cleanToken) {
        const dup = await db
          .prepare("SELECT * FROM user_usage_quota_logs WHERE purchase_token = ?1 LIMIT 1")
          .bind(cleanToken)
          .first();
        if (dup && String(dup.user_key) !== cleanUser) {
          const conflict = new Error("이미 다른 계정에서 사용된 결제 토큰입니다.");
          conflict.status = 409;
          conflict.code = "PURCHASE_TOKEN_ALREADY_USED";
          throw conflict;
        }
        const { quotas } = await getUserUsageQuotaFromDb(db, cleanUser, { quotaKey: cleanKey });
        return { alreadyProcessed: true, quota: quotas[0], log: formatUserUsageQuotaLogRow(dup) };
      }
      const { quotas } = await getUserUsageQuotaFromDb(db, cleanUser, { quotaKey: cleanKey });
      return { alreadyProcessed: true, quota: quotas[0], log: null };
    }
    throw err;
  }

  // 5. Apply atomic increment / unlimited update
  if (grantType === "count") {
    await db
      .prepare(
        `UPDATE user_usage_quotas
         SET remaining_count = remaining_count + ?3,
             total_granted_count = total_granted_count + ?3,
             updated_at = datetime('now')
         WHERE user_key = ?1 AND quota_key = ?2`
      )
      .bind(cleanUser, cleanKey, delta)
      .run();
  } else {
    await db
      .prepare(
        `UPDATE user_usage_quotas
         SET is_unlimited = ?3,
             unlimited_expires_at = ?4,
             updated_at = datetime('now')
         WHERE user_key = ?1 AND quota_key = ?2`
      )
      .bind(cleanUser, cleanKey, nextIsUnlimited, nextExpiresAt)
      .run();
  }

  const updatedRow = await db
    .prepare("SELECT * FROM user_usage_quotas WHERE user_key = ?1 AND quota_key = ?2 LIMIT 1")
    .bind(cleanUser, cleanKey)
    .first();

  if (insertedLogId && updatedRow) {
    await db
      .prepare("UPDATE user_usage_quota_logs SET balance_after = ?1 WHERE id = ?2")
      .bind(Math.max(0, Number(updatedRow.remaining_count ?? 0)), insertedLogId)
      .run();
  }

  const finalLog = insertedLogId
    ? await db.prepare("SELECT * FROM user_usage_quota_logs WHERE id = ?1 LIMIT 1").bind(insertedLogId).first()
    : null;

  return {
    alreadyProcessed: false,
    quota: formatUserUsageQuotaRow(updatedRow),
    log: formatUserUsageQuotaLogRow(finalLog),
  };
}

export async function consumeUserUsageQuotaInDb(
  db,
  {
    userKey,
    quotaKey = "default",
    amount = 1,
    idempotencyKey = null,
    reason = "feature_usage",
    meta = {},
  }
) {
  await ensureQuestionsSchema(db);
  const cleanUser = String(userKey ?? "").trim();
  const cleanKey = normalizeQuotaKey(quotaKey) || "default";
  const consumeAmount = Math.floor(Number(amount) || 1);
  const cleanIdem = idempotencyKey ? String(idempotencyKey).trim() : null;

  // Ensure initial default count (1) is applied before the user's first consumption
  await ensureInitialUserUsageQuotaInDb(db, cleanUser, { quotaKeys: [cleanKey] }).catch(() => null);

  if (cleanIdem) {
    const existing = await db
      .prepare(
        "SELECT * FROM user_usage_quota_logs WHERE user_key = ?1 AND idempotency_key = ?2 LIMIT 1"
      )
      .bind(cleanUser, cleanIdem)
      .first();
    if (existing) {
      const { quotas } = await getUserUsageQuotaFromDb(db, cleanUser, {
        quotaKey: cleanKey,
        skipInitialGrant: true,
      });
      return {
        ok: true,
        alreadyProcessed: true,
        consumed: existing.delta < 0,
        unlimited: quotas[0]?.isUnlimited || false,
        quota: quotas[0],
        log: formatUserUsageQuotaLogRow(existing),
      };
    }
  }

  // Ensure row exists
  await db
    .prepare(
      `INSERT OR IGNORE INTO user_usage_quotas (
         user_key, quota_key, remaining_count, total_granted_count, total_consumed_count, is_unlimited, updated_at
       ) VALUES (?1, ?2, 0, 0, 0, 0, datetime('now'))`
    )
    .bind(cleanUser, cleanKey)
    .run();

  const currentRow = await db
    .prepare("SELECT * FROM user_usage_quotas WHERE user_key = ?1 AND quota_key = ?2 LIMIT 1")
    .bind(cleanUser, cleanKey)
    .first();
  const formattedCurrent = formatUserUsageQuotaRow(currentRow);

  // Active unlimited entitlement -> allow usage without decrementing count
  if (formattedCurrent?.isUnlimited) {
    let insertedLog = null;
    try {
      const logRes = await db
        .prepare(
          `INSERT INTO user_usage_quota_logs (
             user_key, quota_key, action, delta, balance_after, idempotency_key,
             verification_status, reason, meta_json, created_at
           ) VALUES (?1, ?2, 'consume', 0, ?3, ?4, 'unlimited', ?5, ?6, datetime('now'))`
        )
        .bind(
          cleanUser,
          cleanKey,
          formattedCurrent.remainingCount,
          cleanIdem,
          String(reason || "feature_usage").slice(0, 200),
          JSON.stringify(meta && typeof meta === "object" ? meta : {})
        )
        .run();
      const logId = Number(logRes?.meta?.last_row_id ?? 0);
      if (logId) {
        insertedLog = await db
          .prepare("SELECT * FROM user_usage_quota_logs WHERE id = ?1 LIMIT 1")
          .bind(logId)
          .first();
      }
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return {
          ok: true,
          alreadyProcessed: true,
          consumed: false,
          unlimited: true,
          quota: formattedCurrent,
          log: null,
        };
      }
      throw err;
    }

    return {
      ok: true,
      alreadyProcessed: false,
      consumed: false,
      unlimited: true,
      quota: formattedCurrent,
      log: formatUserUsageQuotaLogRow(insertedLog),
    };
  }

  // Reserve idempotencyKey first to prevent double-decrement on concurrent retries
  let reservedLogId = null;
  if (cleanIdem) {
    try {
      const reserveRes = await db
        .prepare(
          `INSERT INTO user_usage_quota_logs (
             user_key, quota_key, action, delta, balance_after, idempotency_key,
             verification_status, reason, meta_json, created_at
           ) VALUES (?1, ?2, 'consume', ?3, ?4, ?5, 'pending', ?6, ?7, datetime('now'))`
        )
        .bind(
          cleanUser,
          cleanKey,
          -consumeAmount,
          Math.max(0, formattedCurrent.remainingCount - consumeAmount),
          cleanIdem,
          String(reason || "feature_usage").slice(0, 200),
          JSON.stringify(meta && typeof meta === "object" ? meta : {})
        )
        .run();
      reservedLogId = Number(reserveRes?.meta?.last_row_id ?? 0);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        const { quotas } = await getUserUsageQuotaFromDb(db, cleanUser, { quotaKey: cleanKey });
        const existing = await db
          .prepare(
            "SELECT * FROM user_usage_quota_logs WHERE user_key = ?1 AND idempotency_key = ?2 LIMIT 1"
          )
          .bind(cleanUser, cleanIdem)
          .first();
        return {
          ok: true,
          alreadyProcessed: true,
          consumed: existing ? existing.delta < 0 : false,
          unlimited: quotas[0]?.isUnlimited || false,
          quota: quotas[0],
          log: formatUserUsageQuotaLogRow(existing),
        };
      }
      throw err;
    }
  }

  // Atomic conditional decrement
  const updateRes = await db
    .prepare(
      `UPDATE user_usage_quotas
       SET remaining_count = remaining_count - ?3,
           total_consumed_count = total_consumed_count + ?3,
           updated_at = datetime('now')
       WHERE user_key = ?1 AND quota_key = ?2 AND remaining_count >= ?3`
    )
    .bind(cleanUser, cleanKey, consumeAmount)
    .run();

  if (Number(updateRes?.meta?.changes ?? 0) !== 1) {
    // Roll back pending idempotency reservation when balance is insufficient
    if (reservedLogId) {
      await db.prepare("DELETE FROM user_usage_quota_logs WHERE id = ?1").bind(reservedLogId).run();
    }
    const latest = await db
      .prepare("SELECT * FROM user_usage_quotas WHERE user_key = ?1 AND quota_key = ?2 LIMIT 1")
      .bind(cleanUser, cleanKey)
      .first();
    return {
      ok: false,
      code: "INSUFFICIENT_QUOTA",
      quota: formatUserUsageQuotaRow(latest),
    };
  }

  const updatedRow = await db
    .prepare("SELECT * FROM user_usage_quotas WHERE user_key = ?1 AND quota_key = ?2 LIMIT 1")
    .bind(cleanUser, cleanKey)
    .first();
  const formattedUpdated = formatUserUsageQuotaRow(updatedRow);

  let finalLog = null;
  if (reservedLogId) {
    await db
      .prepare(
        `UPDATE user_usage_quota_logs
         SET balance_after = ?1, verification_status = 'completed'
         WHERE id = ?2`
      )
      .bind(formattedUpdated.remainingCount, reservedLogId)
      .run();
    finalLog = await db
      .prepare("SELECT * FROM user_usage_quota_logs WHERE id = ?1 LIMIT 1")
      .bind(reservedLogId)
      .first();
  } else {
    const logRes = await db
      .prepare(
        `INSERT INTO user_usage_quota_logs (
           user_key, quota_key, action, delta, balance_after,
           verification_status, reason, meta_json, created_at
         ) VALUES (?1, ?2, 'consume', ?3, ?4, 'completed', ?5, ?6, datetime('now'))`
      )
      .bind(
        cleanUser,
        cleanKey,
        -consumeAmount,
        formattedUpdated.remainingCount,
        String(reason || "feature_usage").slice(0, 200),
        JSON.stringify(meta && typeof meta === "object" ? meta : {})
      )
      .run();
    const logId = Number(logRes?.meta?.last_row_id ?? 0);
    if (logId) {
      finalLog = await db
        .prepare("SELECT * FROM user_usage_quota_logs WHERE id = ?1 LIMIT 1")
        .bind(logId)
        .first();
    }
  }

  return {
    ok: true,
    alreadyProcessed: false,
    consumed: true,
    unlimited: false,
    quota: formattedUpdated,
    log: formatUserUsageQuotaLogRow(finalLog),
  };
}

export function normalizeConsumptionState(raw) {
  if (raw === null || raw === undefined || raw === "") {
    return { raw: null, status: "UNKNOWN", isConsumed: false };
  }
  if (raw === 1 || raw === "1") {
    return { raw, status: "CONSUMED", isConsumed: true };
  }
  if (raw === 0 || raw === "0") {
    return { raw, status: "YET_TO_BE_CONSUMED", isConsumed: false };
  }
  const upper = String(raw).trim().toUpperCase();
  if (upper === "CONSUMED" || upper === "CONSUMPTION_STATE_CONSUMED") {
    return { raw, status: "CONSUMED", isConsumed: true };
  }
  if (
    upper === "YET_TO_BE_CONSUMED" ||
    upper === "CONSUMPTION_STATE_YET_TO_BE_CONSUMED" ||
    upper === "NOT_CONSUMED"
  ) {
    return { raw, status: "YET_TO_BE_CONSUMED", isConsumed: false };
  }
  return { raw, status: "UNKNOWN", isConsumed: false };
}

export function normalizeAcknowledgementState(raw) {
  if (raw === null || raw === undefined || raw === "") {
    return { raw: null, status: "UNKNOWN", isAcknowledged: false };
  }
  if (raw === 1 || raw === "1") {
    return { raw, status: "ACKNOWLEDGED", isAcknowledged: true };
  }
  if (raw === 0 || raw === "0") {
    return { raw, status: "PENDING", isAcknowledged: false };
  }
  const upper = String(raw).trim().toUpperCase();
  if (upper === "ACKNOWLEDGED" || upper === "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED") {
    return { raw, status: "ACKNOWLEDGED", isAcknowledged: true };
  }
  if (
    upper === "PENDING" ||
    upper === "NOT_ACKNOWLEDGED" ||
    upper === "ACKNOWLEDGEMENT_STATE_PENDING"
  ) {
    return { raw, status: "PENDING", isAcknowledged: false };
  }
  return { raw, status: "UNKNOWN", isAcknowledged: false };
}

export function maskPurchaseToken(token) {
  const clean = String(token ?? "").trim();
  if (!clean) return null;
  if (clean.length <= 12) {
    return `${clean.slice(0, 3)}***${clean.slice(-2)}`;
  }
  return `${clean.slice(0, 6)}...${clean.slice(-6)}`;
}

function formatPurchaseLogForUnconsumed(row, { includePurchaseToken = false } = {}) {
  if (!row) return null;
  const meta = safeParseJsonObject(row.meta_json, {});
  const consumption = normalizeConsumptionState(meta?.consumptionState);
  const acknowledgement = normalizeAcknowledgementState(meta?.acknowledgementState);
  const rawToken = row.purchase_token ? String(row.purchase_token) : null;
  const purchaseOptionId = meta?.purchaseOptionId || null;
  const basePlanId = meta?.basePlanId || null;
  const optionId = meta?.optionId || purchaseOptionId || basePlanId || null;

  return {
    id: Number(row.id ?? 0),
    recordType: "quota_log",
    alreadyGranted: true,
    needsGrant: false,
    userKey: String(row.user_key || ""),
    quotaKey: String(row.quota_key || "default"),
    sku: row.sku || null,
    optionId,
    purchaseOptionId,
    basePlanId,
    offerId: meta?.offerId || null,
    productType: row.product_type || null,
    orderId: row.order_id || null,
    ...(includePurchaseToken ? { purchaseToken: rawToken } : {}),
    purchaseTokenMasked: maskPurchaseToken(rawToken),
    grantedCount: Math.max(0, Number(row.delta ?? 0)),
    grantType: meta?.grantType || (Number(row.delta ?? 0) > 0 ? "count" : null),
    unlimitedDays: Math.max(0, Number(meta?.unlimitedDays ?? 0)),
    quantity: Math.max(1, Number(meta?.quantity ?? 1) || 1),
    purchaseState: meta?.purchaseState ?? null,
    consumptionState: consumption.raw,
    consumptionStatus: consumption.status,
    isConsumed: consumption.isConsumed,
    acknowledgementState: acknowledgement.raw,
    acknowledgementStatus: acknowledgement.status,
    isAcknowledged: acknowledgement.isAcknowledged,
    verificationStatus: row.verification_status || null,
    ruleSource: meta?.ruleSource || null,
    matchedKey: meta?.matchedKey || row.sku || null,
    matchedBy: meta?.matchedBy || null,
    playCheckedAt: meta?.playCheckedAt || null,
    playFinalizeStatus: meta?.playFinalizeStatus || null,
    playFinalizeError: meta?.playFinalizeError || null,
    playFinalizeFailedAt: meta?.playFinalizeFailedAt || null,
    playFinalizeRetryCount: Math.max(0, Number(meta?.playFinalizeRetryCount ?? 0)),
    needsRetry: meta?.playFinalizeStatus === "failed",
    testPurchase: Boolean(meta?.testPurchase),
    canConsume: Boolean(rawToken && row.product_type !== "subscription" && !consumption.isConsumed),
    acknowledgedAt: meta?.acknowledgedAt || null,
    consumedAt: meta?.consumedAt || null,
    createdAt: row.created_at || null,
  };
}

function formatPendingPurchaseForAdmin(row, { includePurchaseToken = false } = {}) {
  if (!row) return null;
  const meta = safeParseJsonObject(row.meta_json, {});
  const consumption = normalizeConsumptionState(row.consumption_state ?? meta?.consumptionState);
  const acknowledgement = normalizeAcknowledgementState(
    row.acknowledgement_state ?? meta?.acknowledgementState
  );
  const rawToken = row.purchase_token ? String(row.purchase_token) : null;
  const purchaseOptionId = row.purchase_option_id || meta?.purchaseOptionId || null;
  const basePlanId = row.base_plan_id || meta?.basePlanId || null;
  const optionId = row.option_id || purchaseOptionId || basePlanId || null;
  const pendingId = Number(row.id ?? 0);
  const isCompleted = Boolean(Number(row.is_completed ?? 0));
  const statusVal = String(row.status || "pending_grant");
  const rawState = row.purchase_state ?? meta?.purchaseState ?? null;
  const isPending =
    statusVal === "pending_payment" ||
    String(rawState || "").toUpperCase() === "PENDING" ||
    rawState === 2 ||
    rawState === "2" ||
    rawState === 4 ||
    rawState === "4";
  const isCanceled =
    statusVal === "canceled" ||
    String(rawState || "").toUpperCase() === "CANCELED" ||
    String(rawState || "").toUpperCase() === "CANCELLED" ||
    String(rawState || "").toUpperCase() === "REFUNDED" ||
    rawState === 1 ||
    rawState === "1";

  const effectiveStatus = isPending
    ? "pending_payment"
    : isCanceled
      ? "canceled"
      : statusVal;

  return {
    id: -pendingId,
    pendingId,
    recordType: "pending_grant",
    alreadyGranted: false,
    needsGrant: !isPending && !isCanceled && isCompleted && !consumption.isConsumed,
    isPending,
    isCanceled,
    userMessage: isPending ? "결제 승인 대기 중입니다. 완료되면 자동 반영됩니다." : null,
    userKey: String(row.user_key || ""),
    quotaKey: meta?.quotaKey ? String(meta.quotaKey) : "default",
    sku: row.sku || null,
    optionId,
    purchaseOptionId,
    basePlanId,
    offerId: row.offer_id || meta?.offerId || null,
    productType: row.product_type || null,
    orderId: row.order_id || null,
    ...(includePurchaseToken ? { purchaseToken: rawToken } : {}),
    purchaseTokenMasked: maskPurchaseToken(rawToken),
    grantedCount: 0,
    grantType: null,
    unlimitedDays: 0,
    quantity: Math.max(1, Number(row.quantity ?? 1) || 1),
    isCompleted,
    purchaseState: rawState,
    consumptionState: consumption.raw,
    consumptionStatus: consumption.status,
    isConsumed: consumption.isConsumed,
    acknowledgementState: acknowledgement.raw,
    acknowledgementStatus: acknowledgement.status,
    isAcknowledged: acknowledgement.isAcknowledged,
    verificationStatus: effectiveStatus,
    pendingStatus: effectiveStatus,
    status: effectiveStatus,
    source: row.source || "unconsumed_scan",
    ruleSource: meta?.ruleSource || null,
    matchedKey: meta?.matchedKey || row.sku || null,
    matchedBy: meta?.matchedBy || null,
    playCheckedAt: meta?.playCheckedAt || row.last_seen_at || row.updated_at || null,
    playFinalizeStatus: isPending
      ? "pending_payment"
      : isCanceled
        ? "canceled"
        : statusVal === "grant_failed"
          ? "grant_failed"
          : "pending_grant",
    playFinalizeError: row.last_error || null,
    playFinalizeFailedAt: statusVal === "grant_failed" ? row.updated_at || null : null,
    playFinalizeRetryCount: Math.max(0, Number(meta?.retryCount ?? 0)),
    lastErrorCode: row.last_error_code || null,
    lastError: row.last_error || null,
    needsRetry: !isPending && !isCanceled,
    testPurchase: Boolean(meta?.testPurchase),
    canConsume: Boolean(
      rawToken && row.product_type !== "subscription" && !isPending && !isCanceled && !consumption.isConsumed
    ),
    acknowledgedAt: null,
    consumedAt: null,
    lastSeenAt: row.last_seen_at || null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

export function normalizeIapSyncSource(source = null, reason = null, fallback = "client_purchase") {
  const cleanSource = String(source ?? "").trim();
  const cleanReason = String(reason ?? "").trim();
  if (cleanSource) return cleanSource;
  if (cleanReason) return `store_cache_${cleanReason}`;
  return fallback;
}

export async function getIapPurchaseByTokenOrOrderIdInDb(
  db,
  { purchaseToken = null, orderId = null, userKey = null } = {}
) {
  await ensureQuestionsSchema(db);
  const cleanToken = String(purchaseToken ?? "").trim();
  if (cleanToken) {
    const byToken = await db
      .prepare("SELECT * FROM iap_purchases WHERE purchase_token = ?1 LIMIT 1")
      .bind(cleanToken)
      .first();
    if (byToken) return byToken;
  }
  const cleanOrderId = String(orderId ?? "").trim();
  if (cleanOrderId) {
    const cleanUser = String(userKey ?? "").trim();
    if (cleanUser) {
      const byOrderAndUser = await db
        .prepare("SELECT * FROM iap_purchases WHERE order_id = ?1 AND user_key = ?2 ORDER BY id DESC LIMIT 1")
        .bind(cleanOrderId, cleanUser)
        .first();
      if (byOrderAndUser) return byOrderAndUser;
    }
    const byOrder = await db
      .prepare("SELECT * FROM iap_purchases WHERE order_id = ?1 ORDER BY id DESC LIMIT 1")
      .bind(cleanOrderId)
      .first();
    if (byOrder) return byOrder;
  }
  return null;
}

export async function upsertIapPurchaseInDb(
  db,
  {
    userKey,
    purchaseToken = null,
    sku = null,
    productType = "inapp",
    orderId = null,
    purchaseOptionId = null,
    basePlanId = null,
    offerId = null,
    quantity = 1,
    purchaseState = "PURCHASED",
    consumptionState = null,
    acknowledgementState = null,
    isCompleted = true,
    status = "completed",
    source = "client_purchase",
    reason = null,
    lastErrorCode = null,
    lastError = null,
    meta = {},
  } = {}
) {
  await ensureQuestionsSchema(db);
  const cleanUser = String(userKey ?? "").trim();
  const rawToken = String(purchaseToken ?? "").trim();
  const cleanOrderId = orderId ? String(orderId).trim() : null;
  const cleanToken = rawToken || (cleanOrderId ? `order:${cleanOrderId}` : "");
  if (!cleanUser || !cleanToken) return null;

  let existing = await db
    .prepare("SELECT * FROM iap_purchases WHERE purchase_token = ?1 LIMIT 1")
    .bind(cleanToken)
    .first();

  let matchedByOrderId = false;
  if (!existing && cleanOrderId) {
    const byOrder =
      (await db
        .prepare("SELECT * FROM iap_purchases WHERE order_id = ?1 AND user_key = ?2 ORDER BY id DESC LIMIT 1")
        .bind(cleanOrderId, cleanUser)
        .first()) ||
      (await db
        .prepare("SELECT * FROM iap_purchases WHERE order_id = ?1 AND product_type = 'inapp' ORDER BY id DESC LIMIT 1")
        .bind(cleanOrderId)
        .first());
    if (byOrder) {
      existing = byOrder;
      matchedByOrderId = true;
    }
  }

  const cleanReason = reason ? String(reason).trim() : meta?.reason ? String(meta.reason).trim() : null;
  const prevMeta = safeParseJsonObject(existing?.meta_json, {});
  const nextMeta = {
    ...prevMeta,
    ...(meta && typeof meta === "object" ? meta : {}),
    ...(cleanReason ? { reason: cleanReason, lastSyncReason: cleanReason } : {}),
    playCheckedAt: new Date().toISOString(),
  };

  const requestedStatus = status ? String(status) : "completed";
  let effectiveStatus = requestedStatus;
  if (existing) {
    const prevStatus = String(existing.status || "");
    if (prevStatus === "canceled" && (requestedStatus === "pending_grant" || requestedStatus === "pending_payment")) {
      effectiveStatus = "canceled";
    } else if (prevStatus === "completed" && (requestedStatus === "pending_grant" || requestedStatus === "pending_payment")) {
      effectiveStatus = "completed";
    }
  }

  const effectiveToken =
    matchedByOrderId && !rawToken && existing?.purchase_token
      ? String(existing.purchase_token)
      : cleanToken;
  const normalizedSku = sku ? String(sku).trim() : null;
  const normalizedType = productType ? String(productType).trim().toLowerCase() : "inapp";
  const normalizedOptionId = purchaseOptionId ? String(purchaseOptionId).trim() : null;
  const normalizedBasePlanId = basePlanId ? String(basePlanId).trim() : null;
  const normalizedOfferId = offerId ? String(offerId).trim() : null;
  const normalizedQuantity = Math.max(1, Math.floor(Number(quantity) || 1));
  const normalizedPurchaseState =
    purchaseState !== null && purchaseState !== undefined ? String(purchaseState) : "PURCHASED";
  const normalizedConsumptionState =
    consumptionState !== null && consumptionState !== undefined ? String(consumptionState) : null;
  const normalizedAckState =
    acknowledgementState !== null && acknowledgementState !== undefined ? String(acknowledgementState) : null;
  const completedInt = effectiveStatus === "canceled" ? 0 : isCompleted ? 1 : 0;
  const effectiveSource = normalizeIapSyncSource(source, cleanReason, "client_purchase");
  const normalizedErrCode = lastErrorCode ? String(lastErrorCode).slice(0, 120) : null;
  const normalizedErr = lastError ? String(lastError).slice(0, 500) : null;
  const serializedMeta = JSON.stringify(nextMeta);

  if (matchedByOrderId && existing?.id) {
    await db
      .prepare(
        `UPDATE iap_purchases
         SET user_key = CASE WHEN status = 'completed' THEN user_key ELSE ?2 END,
             purchase_token = ?3,
             sku = COALESCE(?4, sku),
             product_type = COALESCE(?5, product_type),
             order_id = COALESCE(?6, order_id),
             purchase_option_id = COALESCE(?7, purchase_option_id),
             base_plan_id = COALESCE(?8, base_plan_id),
             offer_id = COALESCE(?9, offer_id),
             quantity = ?10,
             purchase_state = COALESCE(?11, purchase_state),
             consumption_state = COALESCE(?12, consumption_state),
             acknowledgement_state = COALESCE(?13, acknowledgement_state),
             is_completed = CASE WHEN ?15 = 'canceled' THEN 0 ELSE MAX(is_completed, ?14) END,
             status = ?15,
             source = ?16,
             last_error_code = ?17,
             last_error = ?18,
             meta_json = ?19,
             last_seen_at = datetime('now'),
             updated_at = datetime('now')
         WHERE id = ?1`
      )
      .bind(
        Number(existing.id),
        cleanUser,
        effectiveToken,
        normalizedSku,
        normalizedType,
        cleanOrderId,
        normalizedOptionId,
        normalizedBasePlanId,
        normalizedOfferId,
        normalizedQuantity,
        normalizedPurchaseState,
        normalizedConsumptionState,
        normalizedAckState,
        completedInt,
        effectiveStatus,
        effectiveSource,
        normalizedErrCode,
        normalizedErr,
        serializedMeta
      )
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO iap_purchases (
           user_key, purchase_token, sku, product_type, order_id,
           purchase_option_id, base_plan_id, offer_id, quantity,
           purchase_state, consumption_state, acknowledgement_state, is_completed,
           status, source, last_error_code, last_error, meta_json,
           last_seen_at, created_at, updated_at
         ) VALUES (
           ?1, ?2, ?3, ?4, ?5,
           ?6, ?7, ?8, ?9,
           ?10, ?11, ?12, ?13,
           ?14, ?15, ?16, ?17, ?18,
           datetime('now'), datetime('now'), datetime('now')
         )
         ON CONFLICT(purchase_token) DO UPDATE SET
           user_key = CASE WHEN iap_purchases.status = 'completed' THEN iap_purchases.user_key ELSE excluded.user_key END,
           sku = COALESCE(excluded.sku, iap_purchases.sku),
           product_type = COALESCE(excluded.product_type, iap_purchases.product_type),
           order_id = COALESCE(excluded.order_id, iap_purchases.order_id),
           purchase_option_id = COALESCE(excluded.purchase_option_id, iap_purchases.purchase_option_id),
           base_plan_id = COALESCE(excluded.base_plan_id, iap_purchases.base_plan_id),
           offer_id = COALESCE(excluded.offer_id, iap_purchases.offer_id),
           quantity = excluded.quantity,
           purchase_state = COALESCE(excluded.purchase_state, iap_purchases.purchase_state),
           consumption_state = COALESCE(excluded.consumption_state, iap_purchases.consumption_state),
           acknowledgement_state = COALESCE(excluded.acknowledgement_state, iap_purchases.acknowledgement_state),
           is_completed = CASE WHEN excluded.status = 'canceled' THEN 0 ELSE MAX(iap_purchases.is_completed, excluded.is_completed) END,
           status = excluded.status,
           source = excluded.source,
           last_error_code = excluded.last_error_code,
           last_error = excluded.last_error,
           meta_json = excluded.meta_json,
           last_seen_at = datetime('now'),
           updated_at = datetime('now')`
      )
      .bind(
        cleanUser,
        effectiveToken,
        normalizedSku,
        normalizedType,
        cleanOrderId,
        normalizedOptionId,
        normalizedBasePlanId,
        normalizedOfferId,
        normalizedQuantity,
        normalizedPurchaseState,
        normalizedConsumptionState,
        normalizedAckState,
        completedInt,
        effectiveStatus,
        effectiveSource,
        normalizedErrCode,
        normalizedErr,
        serializedMeta
      )
      .run();
  }

  const saved = await db
    .prepare("SELECT * FROM iap_purchases WHERE purchase_token = ?1 LIMIT 1")
    .bind(effectiveToken)
    .first();
  return saved;
}

export async function getIapPurchaseByTokenInDb(db, purchaseToken) {
  await ensureQuestionsSchema(db);
  const cleanToken = String(purchaseToken ?? "").trim();
  if (!cleanToken) return null;
  return await db
    .prepare("SELECT * FROM iap_purchases WHERE purchase_token = ?1 LIMIT 1")
    .bind(cleanToken)
    .first();
}

export function formatIapPurchaseRow(row, { includePurchaseToken = false } = {}) {
  if (!row) return null;
  const consumption = normalizeConsumptionState(row.consumption_state);
  const acknowledgement = normalizeAcknowledgementState(row.acknowledgement_state);
  const token = row.purchase_token ? String(row.purchase_token) : null;
  const meta = safeParseJsonObject(row.meta_json, {});
  const isFromRtdn = row.source === "rtdn" || Boolean(meta.rtdnProcessed);
  return {
    id: Number(row.id ?? 0),
    userKey: String(row.user_key || ""),
    sku: row.sku || null,
    productType: row.product_type || "inapp",
    orderId: row.order_id || null,
    purchaseOptionId: row.purchase_option_id || null,
    basePlanId: row.base_plan_id || null,
    offerId: row.offer_id || null,
    quantity: Math.max(1, Number(row.quantity ?? 1)),
    purchaseState: row.purchase_state || null,
    consumptionState: consumption.raw,
    isConsumed: consumption.isConsumed,
    acknowledgementState: acknowledgement.raw,
    isAcknowledged: acknowledgement.isAcknowledged,
    isCompleted: Boolean(Number(row.is_completed ?? 0)),
    status: String(row.status || ""),
    source: row.source || null,
    isFromRtdn,
    rtdnProcessed: isFromRtdn,
    rtdnSource: meta.rtdnSource || (row.source === "rtdn" ? "webhook" : null),
    rtdnAt: meta.rtdnAt || row.updated_at || null,
    lastErrorCode: row.last_error_code || null,
    lastError: row.last_error || null,
    ...(includePurchaseToken && token ? { purchaseToken: token } : {}),
    purchaseTokenMasked: maskPurchaseToken(token),
    meta,
    lastSeenAt: row.last_seen_at || null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

function isPurchaseCanceledRawState(rawState) {
  if (rawState === 1 || rawState === "1") return true;
  const s = String(rawState ?? "").toUpperCase().trim();
  return (
    s === "CANCELED" ||
    s === "CANCELLED" ||
    s === "REFUNDED" ||
    s === "SUBSCRIPTION_STATE_CANCELED" ||
    s === "SUBSCRIPTION_STATE_EXPIRED"
  );
}

function isPurchasePendingRawState(rawState) {
  if (rawState === 2 || rawState === "2" || rawState === 4 || rawState === "4") return true;
  const s = String(rawState ?? "").toUpperCase().trim();
  return s === "PENDING" || s === "PAYMENT_PENDING" || s === "SUBSCRIPTION_STATE_PENDING";
}

export function evaluatePurchaseRefundEligibility({
  purchaseRow,
  grantLog = null,
  quotaRow = null,
  consumeLogs = [],
}) {
  if (!purchaseRow) {
    return {
      alreadyGranted: false,
      grantLogId: null,
      quotaKey: "default",
      grantType: null,
      grantedCount: 0,
      isUsed: false,
      usedCountAfterPurchase: 0,
      refundEligible: false,
      canRefund: false,
      refundStatus: "ineligible",
      refundIneligibleReason: "PURCHASE_NOT_FOUND",
      refundMessage: "구매 내역을 찾을 수 없습니다.",
      refundedAt: null,
    };
  }

  const meta = safeParseJsonObject(purchaseRow.meta_json, {});
  const grantMeta = grantLog ? safeParseJsonObject(grantLog.meta_json, {}) : {};
  const statusVal = String(purchaseRow.status || "").trim().toLowerCase();
  const isCanceled = statusVal === "canceled" || statusVal === "refunded" || isPurchaseCanceledRawState(purchaseRow.purchase_state);
  const isPendingPayment = statusVal === "pending_payment" || isPurchasePendingRawState(purchaseRow.purchase_state);
  const isRefundPending = statusVal === "refund_pending";
  const alreadyRefunded =
    isCanceled ||
    Boolean(meta?.refundedAt) ||
    Boolean(grantMeta?.refundedAt) ||
    String(grantLog?.verification_status || "") === "refunded";

  const quotaKey = String(grantLog?.quota_key || meta?.quotaKey || "default");
  const grantedCount = grantLog ? Math.max(0, Number(grantLog.delta ?? 0)) : 0;
  const grantType =
    grantMeta?.grantType ||
    (grantLog && grantedCount > 0 ? "count" : null);
  const isUnlimitedGrant =
    isUnlimitedGrantType(grantType) ||
    String(purchaseRow.product_type || "").toLowerCase() === "subscription";

  const grantLogId = grantLog ? Number(grantLog.id ?? 0) : null;
  const postGrantConsumes =
    grantLogId && Array.isArray(consumeLogs)
      ? consumeLogs.filter(
          (c) =>
            String(c?.quota_key || "default") === quotaKey &&
            Number(c?.id ?? 0) > grantLogId
        )
      : [];

  const usedEventsAfterPurchase = postGrantConsumes.length;
  const usedAmountAfterPurchase = postGrantConsumes.reduce(
    (sum, c) => sum + Math.max(0, Math.abs(Number(c?.delta ?? 0))),
    0
  );
  const currentRemaining = Math.max(0, Number(quotaRow?.remaining_count ?? 0));

  let isUsed = false;
  let usedReasonCode = null;
  let usedMessage = null;

  if (grantLog) {
    if (isUnlimitedGrant) {
      if (usedEventsAfterPurchase > 0) {
        isUsed = true;
        usedReasonCode = "ALREADY_USED";
        usedMessage = "구매 이후 서비스를 이미 이용하여 환불할 수 없습니다.";
      }
    } else if (usedEventsAfterPurchase > 0 || usedAmountAfterPurchase > 0) {
      isUsed = true;
      usedReasonCode = "ALREADY_USED";
      usedMessage = "구매 이후 이용 횟수를 이미 사용하여 환불할 수 없습니다.";
    } else if (grantedCount > 0 && currentRemaining < grantedCount) {
      isUsed = true;
      usedReasonCode = "INSUFFICIENT_REMAINING_QUOTA";
      usedMessage = `현재 잔여 이용 횟수(${currentRemaining}회)가 구매 지급 횟수(${grantedCount}회)보다 부족하여 환불할 수 없습니다.`;
    }
  }

  const cleanOrderId = purchaseRow.order_id ? String(purchaseRow.order_id).trim() : "";
  const rawToken = purchaseRow.purchase_token ? String(purchaseRow.purchase_token).trim() : "";
  const cleanToken = rawToken && !rawToken.startsWith("order:") ? rawToken : "";
  const isSubscription = String(purchaseRow.product_type || "").toLowerCase() === "subscription";
  const hasRefundIdentifier = Boolean(cleanOrderId || (isSubscription && purchaseRow.sku && cleanToken));

  let refundEligible = false;
  let refundStatus = "ineligible";
  let refundIneligibleReason = null;
  let refundMessage = "";

  if (alreadyRefunded) {
    refundStatus = "refunded";
    refundIneligibleReason = "ALREADY_REFUNDED";
    refundMessage = "이미 취소 또는 환불 처리된 구매 건입니다.";
  } else if (isRefundPending) {
    refundStatus = "ineligible";
    refundIneligibleReason = "REFUND_IN_PROGRESS";
    refundMessage = "환불 요청이 현재 처리 중입니다.";
  } else if (isPendingPayment) {
    refundStatus = "pending_payment";
    refundIneligibleReason = "PURCHASE_PENDING";
    refundMessage = "결제 승인 대기 중인 건은 환불할 수 없습니다.";
  } else if (isUsed) {
    refundStatus = "ineligible";
    refundIneligibleReason = usedReasonCode || "ALREADY_USED";
    refundMessage = usedMessage || "이미 이용한 상품은 환불할 수 없습니다.";
  } else if (!hasRefundIdentifier) {
    refundStatus = "ineligible";
    refundIneligibleReason = "MISSING_ORDER_ID";
    refundMessage = "Google Play 주문 번호(orderId)가 없어 환불 요청이 불가합니다.";
  } else {
    refundEligible = true;
    refundStatus = "eligible";
    refundIneligibleReason = null;
    refundMessage = "사용 이력이 없어 환불 요청이 가능합니다.";
  }

  return {
    alreadyGranted: Boolean(grantLog),
    grantLogId,
    quotaKey,
    grantType,
    grantedCount,
    isUsed,
    usedCountAfterPurchase: usedEventsAfterPurchase,
    refundEligible,
    canRefund: refundEligible,
    refundStatus,
    refundIneligibleReason,
    refundMessage,
    refundedAt: meta?.refundedAt || grantMeta?.refundedAt || (isCanceled ? purchaseRow.updated_at || null : null),
  };
}

async function loadUserQuotaContextForRefund(db, userKey) {
  const cleanUser = String(userKey ?? "").trim();
  const [quotasRes, grantsRes, consumesRes] = await Promise.all([
    db.prepare("SELECT * FROM user_usage_quotas WHERE user_key = ?1").bind(cleanUser).all(),
    db
      .prepare(
        `SELECT * FROM user_usage_quota_logs
         WHERE user_key = ?1 AND action = 'grant'
         ORDER BY id DESC`
      )
      .bind(cleanUser)
      .all(),
    db
      .prepare(
        `SELECT id, quota_key, delta, created_at FROM user_usage_quota_logs
         WHERE user_key = ?1 AND action = 'consume'
         ORDER BY id ASC`
      )
      .bind(cleanUser)
      .all(),
  ]);

  const quotaMap = new Map();
  for (const q of quotasRes?.results || []) {
    if (q?.quota_key) {
      quotaMap.set(String(q.quota_key), q);
    }
  }

  const grantByToken = new Map();
  const grantByOrderId = new Map();
  for (const g of grantsRes?.results || []) {
    const tok = g?.purchase_token ? String(g.purchase_token).trim() : "";
    const oid = g?.order_id ? String(g.order_id).trim() : "";
    if (tok && !grantByToken.has(tok)) grantByToken.set(tok, g);
    if (oid && !grantByOrderId.has(oid)) grantByOrderId.set(oid, g);
  }

  const consumeLogs = consumesRes?.results || [];
  return {
    quotaMap,
    grantByToken,
    grantByOrderId,
    consumeLogs,
    allGrants: grantsRes?.results || [],
  };
}

function matchGrantLogForPurchaseRow(row, ctx) {
  const tok = row?.purchase_token ? String(row.purchase_token).trim() : "";
  const oid = row?.order_id ? String(row.order_id).trim() : "";
  if (tok && ctx.grantByToken.has(tok)) return ctx.grantByToken.get(tok);
  if (oid && ctx.grantByOrderId.has(oid)) return ctx.grantByOrderId.get(oid);
  return null;
}

export async function listUserIapPurchasesFromDb(
  db,
  {
    userKey,
    status = "all",
    productType = "all",
    includePurchaseToken = false,
    limit = 50,
    offset = 0,
  } = {}
) {
  await ensureQuestionsSchema(db);
  const cleanUser = String(userKey ?? "").trim();
  if (!cleanUser) {
    return {
      total: 0,
      count: 0,
      limit: 50,
      offset: 0,
      summary: {
        totalCount: 0,
        completedCount: 0,
        pendingPaymentCount: 0,
        pendingGrantCount: 0,
        grantFailedCount: 0,
        canceledCount: 0,
        refundableCount: 0,
      },
      purchases: [],
    };
  }

  const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit) || 50)));
  const safeOffset = Math.max(0, Math.floor(Number(offset) || 0));
  const cleanStatus = String(status || "all").trim().toLowerCase();
  const cleanType = String(productType || "all").trim().toLowerCase();

  const conditions = ["user_key = ?1"];
  const binds = [cleanUser];

  if (cleanStatus && cleanStatus !== "all") {
    binds.push(cleanStatus);
    conditions.push(`status = ?${binds.length}`);
  }
  if (cleanType === "inapp" || cleanType === "subscription") {
    binds.push(cleanType);
    conditions.push(`product_type = ?${binds.length}`);
  }

  const whereSql = conditions.join(" AND ");
  const [totalRow, summaryRow, listRes, activeRowsRes, quotaCtx] = await Promise.all([
    db.prepare(`SELECT COUNT(*) AS cnt FROM iap_purchases WHERE ${whereSql}`).bind(...binds).first(),
    db
      .prepare(
        `SELECT
           COUNT(*) AS total_count,
           SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_count,
           SUM(CASE WHEN status = 'pending_payment' THEN 1 ELSE 0 END) AS pending_payment_count,
           SUM(CASE WHEN status = 'pending_grant' THEN 1 ELSE 0 END) AS pending_grant_count,
           SUM(CASE WHEN status = 'grant_failed' THEN 1 ELSE 0 END) AS grant_failed_count,
           SUM(CASE WHEN status = 'canceled' THEN 1 ELSE 0 END) AS canceled_count
         FROM iap_purchases
         WHERE user_key = ?1`
      )
      .bind(cleanUser)
      .first(),
    db
      .prepare(
        `SELECT * FROM iap_purchases
         WHERE ${whereSql}
         ORDER BY updated_at DESC, id DESC
         LIMIT ?${binds.length + 1} OFFSET ?${binds.length + 2}`
      )
      .bind(...binds, safeLimit, safeOffset)
      .all(),
    db
      .prepare(
        `SELECT * FROM iap_purchases
         WHERE user_key = ?1 AND status NOT IN ('canceled', 'refunded', 'pending_payment')
         ORDER BY id DESC LIMIT 200`
      )
      .bind(cleanUser)
      .all(),
    loadUserQuotaContextForRefund(db, cleanUser),
  ]);

  let refundableCount = 0;
  const eligibilityById = new Map();
  for (const activeRow of activeRowsRes?.results || []) {
    const grantLog = matchGrantLogForPurchaseRow(activeRow, quotaCtx);
    const qKey = String(
      grantLog?.quota_key ||
        safeParseJsonObject(activeRow?.meta_json, {})?.quotaKey ||
        "default"
    );
    const quotaRow = quotaCtx.quotaMap.get(qKey) || null;
    const elig = evaluatePurchaseRefundEligibility({
      purchaseRow: activeRow,
      grantLog,
      quotaRow,
      consumeLogs: quotaCtx.consumeLogs,
    });
    eligibilityById.set(Number(activeRow.id), elig);
    if (elig.refundEligible) refundableCount += 1;
  }

  const purchases = (listRes?.results || [])
    .map((row) => {
      const base = formatIapPurchaseRow(row, { includePurchaseToken });
      if (!base) return null;
      let elig = eligibilityById.get(Number(row.id));
      if (!elig) {
        const grantLog = matchGrantLogForPurchaseRow(row, quotaCtx);
        const qKey = String(grantLog?.quota_key || base.meta?.quotaKey || "default");
        const quotaRow = quotaCtx.quotaMap.get(qKey) || null;
        elig = evaluatePurchaseRefundEligibility({
          purchaseRow: row,
          grantLog,
          quotaRow,
          consumeLogs: quotaCtx.consumeLogs,
        });
      }
      return {
        ...base,
        ...elig,
      };
    })
    .filter(Boolean);

  return {
    total: Number(totalRow?.cnt ?? 0),
    count: purchases.length,
    limit: safeLimit,
    offset: safeOffset,
    summary: {
      totalCount: Number(summaryRow?.total_count ?? 0),
      completedCount: Number(summaryRow?.completed_count ?? 0),
      pendingPaymentCount: Number(summaryRow?.pending_payment_count ?? 0),
      pendingGrantCount: Number(summaryRow?.pending_grant_count ?? 0),
      grantFailedCount: Number(summaryRow?.grant_failed_count ?? 0),
      canceledCount: Number(summaryRow?.canceled_count ?? 0),
      refundableCount,
    },
    purchases,
  };
}

export async function findUserIapPurchaseForRefundFromDb(
  db,
  { userKey, purchaseId = null, purchaseToken = null, orderId = null } = {}
) {
  await ensureQuestionsSchema(db);
  const cleanUser = String(userKey ?? "").trim();
  const cleanId =
    purchaseId !== null && purchaseId !== undefined && Number(purchaseId) > 0
      ? Math.floor(Number(purchaseId))
      : null;
  const cleanToken = purchaseToken ? String(purchaseToken).trim() : null;
  const cleanOrderId = orderId ? String(orderId).trim() : null;

  let row = null;
  if (cleanId) {
    row = await db.prepare("SELECT * FROM iap_purchases WHERE id = ?1 LIMIT 1").bind(cleanId).first();
  } else if (cleanToken) {
    row = await db
      .prepare("SELECT * FROM iap_purchases WHERE purchase_token = ?1 LIMIT 1")
      .bind(cleanToken)
      .first();
  } else if (cleanOrderId) {
    row = await db
      .prepare("SELECT * FROM iap_purchases WHERE order_id = ?1 AND user_key = ?2 ORDER BY id DESC LIMIT 1")
      .bind(cleanOrderId, cleanUser)
      .first();
    if (!row) {
      row = await db
        .prepare("SELECT * FROM iap_purchases WHERE order_id = ?1 ORDER BY id DESC LIMIT 1")
        .bind(cleanOrderId)
        .first();
    }
  }

  if (!row) {
    return { found: false, forbidden: false, purchaseRow: null };
  }
  if (String(row.user_key || "") !== cleanUser) {
    return { found: true, forbidden: true, purchaseRow: null };
  }
  return { found: true, forbidden: false, purchaseRow: row };
}

export async function getUserPurchaseRefundEligibilityFromDb(db, { userKey, purchaseRow }) {
  await ensureQuestionsSchema(db);
  const cleanUser = String(userKey ?? "").trim();
  const quotaCtx = await loadUserQuotaContextForRefund(db, cleanUser);
  const grantLog = matchGrantLogForPurchaseRow(purchaseRow, quotaCtx);
  const qKey = String(
    grantLog?.quota_key || safeParseJsonObject(purchaseRow?.meta_json, {})?.quotaKey || "default"
  );
  const quotaRow = quotaCtx.quotaMap.get(qKey) || null;
  const eligibility = evaluatePurchaseRefundEligibility({
    purchaseRow,
    grantLog,
    quotaRow,
    consumeLogs: quotaCtx.consumeLogs,
  });
  return {
    eligibility,
    grantLog,
    quota: quotaRow ? formatUserUsageQuotaRow(quotaRow) : null,
  };
}

export async function claimAndClawbackUserPurchaseRefundInDb(
  db,
  { userKey, purchaseId, resolvedOrderId = null } = {}
) {
  await ensureQuestionsSchema(db);
  const cleanUser = String(userKey ?? "").trim();
  const cleanId = Math.floor(Number(purchaseId));
  if (!cleanUser || !Number.isFinite(cleanId) || cleanId <= 0) {
    return { ok: false, status: 400, code: "INVALID_PURCHASE_ID", error: "유효한 구매 ID가 필요합니다." };
  }

  const beforeRow = await db
    .prepare("SELECT * FROM iap_purchases WHERE id = ?1 AND user_key = ?2 LIMIT 1")
    .bind(cleanId, cleanUser)
    .first();
  if (!beforeRow) {
    return { ok: false, status: 404, code: "PURCHASE_NOT_FOUND", error: "구매 내역을 찾을 수 없습니다." };
  }

  const previousStatus = String(beforeRow.status || "completed");
  const lockRes = await db
    .prepare(
      `UPDATE iap_purchases
       SET status = 'refund_pending',
           order_id = COALESCE(?3, order_id),
           updated_at = datetime('now')
       WHERE id = ?1
         AND user_key = ?2
         AND status NOT IN ('canceled', 'refunded', 'refund_pending', 'pending_payment')`
    )
    .bind(cleanId, cleanUser, resolvedOrderId ? String(resolvedOrderId).trim() : null)
    .run();

  if (Number(lockRes?.meta?.changes ?? 0) !== 1) {
    return {
      ok: false,
      status: 409,
      code:
        previousStatus === "canceled" || previousStatus === "refunded"
          ? "ALREADY_REFUNDED"
          : previousStatus === "pending_payment"
            ? "PURCHASE_PENDING"
            : "REFUND_IN_PROGRESS",
      error:
        previousStatus === "canceled" || previousStatus === "refunded"
          ? "이미 취소 또는 환불 처리된 구매 건입니다."
          : previousStatus === "pending_payment"
            ? "결제 승인 대기 중인 건은 환불할 수 없습니다."
            : "환불 요청이 이미 처리 중입니다.",
    };
  }

  const lockedRow = await db
    .prepare("SELECT * FROM iap_purchases WHERE id = ?1 LIMIT 1")
    .bind(cleanId)
    .first();

  const restoreStatus = async () => {
    await db
      .prepare("UPDATE iap_purchases SET status = ?2, updated_at = datetime('now') WHERE id = ?1")
      .bind(cleanId, previousStatus)
      .run()
      .catch(() => null);
  };

  const quotaCtx = await loadUserQuotaContextForRefund(db, cleanUser);
  const grantLog = matchGrantLogForPurchaseRow(lockedRow, quotaCtx);
  const qKey = String(
    grantLog?.quota_key || safeParseJsonObject(lockedRow?.meta_json, {})?.quotaKey || "default"
  );
  const quotaRow = quotaCtx.quotaMap.get(qKey) || null;
  const eligibility = evaluatePurchaseRefundEligibility({
    purchaseRow: { ...lockedRow, status: previousStatus },
    grantLog,
    quotaRow,
    consumeLogs: quotaCtx.consumeLogs,
  });

  if (!eligibility.refundEligible) {
    await restoreStatus();
    return {
      ok: false,
      status: eligibility.refundIneligibleReason === "MISSING_ORDER_ID" ? 400 : 409,
      code: eligibility.refundIneligibleReason || "REFUND_NOT_ELIGIBLE",
      error: eligibility.refundMessage || "환불이 불가능한 구매 건입니다.",
      eligibility,
    };
  }

  const rollbackState = {
    userKey: cleanUser,
    purchaseId: cleanId,
    previousStatus,
    purchaseRow: lockedRow,
    grantLog: grantLog || null,
    quotaKey: qKey,
    deductedCount: 0,
    revokedUnlimited: false,
    prevIsUnlimited: Number(quotaRow?.is_unlimited ?? 0),
    prevUnlimitedExpiresAt: quotaRow?.unlimited_expires_at || null,
  };

  if (grantLog) {
    const grantMeta = safeParseJsonObject(grantLog.meta_json, {});
    const grantType =
      grantMeta?.grantType || (Number(grantLog.delta ?? 0) > 0 ? "count" : "count");
    const isUnlimitedGrant = isUnlimitedGrantType(grantType);
    const deltaCount = Math.max(0, Math.floor(Number(grantLog.delta ?? 0)));

    if (isUnlimitedGrant) {
      const otherActiveUnlimited = quotaCtx.allGrants.some((g) => {
        if (Number(g.id) === Number(grantLog.id)) return false;
        if (String(g.quota_key || "default") !== qKey) return false;
        if (String(g.verification_status || "") === "refunded") return false;
        const m = safeParseJsonObject(g.meta_json, {});
        if (m?.refundedAt) return false;
        return isUnlimitedGrantType(m?.grantType);
      });

      if (!otherActiveUnlimited && quotaRow && Number(quotaRow.is_unlimited ?? 0) === 1) {
        await db
          .prepare(
            `UPDATE user_usage_quotas
             SET is_unlimited = 0,
                 unlimited_expires_at = NULL,
                 updated_at = datetime('now')
             WHERE user_key = ?1 AND quota_key = ?2`
          )
          .bind(cleanUser, qKey)
          .run();
        rollbackState.revokedUnlimited = true;
      }
    } else if (deltaCount > 0) {
      const decRes = await db
        .prepare(
          `UPDATE user_usage_quotas
           SET remaining_count = remaining_count - ?3,
               total_granted_count = MAX(0, total_granted_count - ?3),
               updated_at = datetime('now')
           WHERE user_key = ?1 AND quota_key = ?2 AND remaining_count >= ?3`
        )
        .bind(cleanUser, qKey, deltaCount)
        .run();

      if (Number(decRes?.meta?.changes ?? 0) !== 1) {
        await restoreStatus();
        return {
          ok: false,
          status: 409,
          code: "INSUFFICIENT_REMAINING_QUOTA",
          error: "잔여 이용 횟수가 부족하여 환불할 수 없습니다.",
        };
      }
      rollbackState.deductedCount = deltaCount;
    }

    // Double check no consume log slipped in concurrently just before our update
    const postCheckConsume = await db
      .prepare(
        `SELECT id FROM user_usage_quota_logs
         WHERE user_key = ?1 AND quota_key = ?2 AND action = 'consume' AND id > ?3
         LIMIT 1`
      )
      .bind(cleanUser, qKey, Number(grantLog.id))
      .first();

    if (postCheckConsume) {
      await rollbackUserPurchaseRefundClaimInDb(db, rollbackState);
      return {
        ok: false,
        status: 409,
        code: "ALREADY_USED",
        error: "구매 이후 이용 횟수를 이미 사용하여 환불할 수 없습니다.",
      };
    }
  }

  return { ok: true, rollbackState, eligibility };
}

export async function rollbackUserPurchaseRefundClaimInDb(db, rollbackState) {
  if (!rollbackState || !rollbackState.purchaseId) return;
  const {
    userKey,
    purchaseId,
    previousStatus,
    quotaKey,
    deductedCount,
    revokedUnlimited,
    prevIsUnlimited,
    prevUnlimitedExpiresAt,
  } = rollbackState;

  if (deductedCount > 0) {
    await db
      .prepare(
        `UPDATE user_usage_quotas
         SET remaining_count = remaining_count + ?3,
             total_granted_count = total_granted_count + ?3,
             updated_at = datetime('now')
         WHERE user_key = ?1 AND quota_key = ?2`
      )
      .bind(userKey, quotaKey, deductedCount)
      .run()
      .catch(() => null);
  }

  if (revokedUnlimited) {
    await db
      .prepare(
        `UPDATE user_usage_quotas
         SET is_unlimited = ?3,
             unlimited_expires_at = ?4,
             updated_at = datetime('now')
         WHERE user_key = ?1 AND quota_key = ?2`
      )
      .bind(userKey, quotaKey, prevIsUnlimited ? 1 : 0, prevUnlimitedExpiresAt || null)
      .run()
      .catch(() => null);
  }

  await db
    .prepare("UPDATE iap_purchases SET status = ?2, updated_at = datetime('now') WHERE id = ?1")
    .bind(purchaseId, previousStatus || "completed")
    .run()
    .catch(() => null);
}

export async function finalizeUserPurchaseRefundInDb(
  db,
  { rollbackState, playRefundResult = {}, reason = "user_requested" } = {}
) {
  await ensureQuestionsSchema(db);
  const { userKey, purchaseId, purchaseRow, grantLog, quotaKey, deductedCount } = rollbackState;
  const nowIso = new Date().toISOString();
  const cleanReason = String(reason || "user_requested").trim().slice(0, 200) || "user_requested";

  const prevMeta = safeParseJsonObject(purchaseRow?.meta_json, {});
  const nextMeta = {
    ...prevMeta,
    refundedAt: nowIso,
    refundReason: cleanReason,
    refundedBy: "user",
    refundApiSource: playRefundResult?.apiSource || "orders.refund",
    refundAlreadyCanceledOnPlay: Boolean(playRefundResult?.alreadyCanceled),
    refundQuotaClawedBack: deductedCount > 0 || Boolean(rollbackState.revokedUnlimited),
  };

  await db
    .prepare(
      `UPDATE iap_purchases
       SET status = 'canceled',
           purchase_state = 'CANCELED',
           is_completed = 0,
           order_id = COALESCE(?2, order_id),
           last_error_code = 'USER_REFUNDED',
           last_error = ?3,
           meta_json = ?4,
           updated_at = datetime('now')
       WHERE id = ?1`
    )
    .bind(
      purchaseId,
      playRefundResult?.orderId || null,
      `User refund (${cleanReason})`,
      JSON.stringify(nextMeta)
    )
    .run();

  if (
    String(purchaseRow?.product_type || "").trim().toLowerCase() === "subscription" &&
    purchaseRow?.purchase_token
  ) {
    await db
      .prepare(
        `UPDATE user_subscriptions
         SET subscription_state = 'SUBSCRIPTION_STATE_EXPIRED',
             is_subscribed = 0,
             auto_renew_enabled = 0,
             canceled_at = COALESCE(canceled_at, datetime('now')),
             last_synced_at = datetime('now'),
             updated_at = datetime('now')
         WHERE purchase_token = ?1`
      )
      .bind(String(purchaseRow.purchase_token).trim())
      .run()
      .catch(() => null);
  }

  let refundLog = null;
  if (grantLog) {
    const grantMeta = safeParseJsonObject(grantLog.meta_json, {});
    const nextGrantMeta = {
      ...grantMeta,
      refundedAt: nowIso,
      refundReason: cleanReason,
      refundedBy: "user",
      refundApiSource: playRefundResult?.apiSource || "orders.refund",
    };

    await db
      .prepare(
        `UPDATE user_usage_quota_logs
         SET verification_status = 'refunded',
             meta_json = ?2
         WHERE id = ?1`
      )
      .bind(Number(grantLog.id), JSON.stringify(nextGrantMeta))
      .run();

    const updatedQuotaRow = await db
      .prepare("SELECT * FROM user_usage_quotas WHERE user_key = ?1 AND quota_key = ?2 LIMIT 1")
      .bind(userKey, quotaKey)
      .first();
    const balanceAfter = Math.max(0, Number(updatedQuotaRow?.remaining_count ?? 0));

    // Note: keep purchase_token NULL on action='refund' row due to unique index idx_usage_quota_logs_purchase_token
    const logRes = await db
      .prepare(
        `INSERT INTO user_usage_quota_logs (
           user_key, quota_key, action, delta, balance_after, sku, product_type,
           purchase_token, order_id, idempotency_key, verification_status, reason, meta_json, created_at
         ) VALUES (?1, ?2, 'refund', ?3, ?4, ?5, ?6, NULL, ?7, ?8, 'refunded', ?9, ?10, datetime('now'))`
      )
      .bind(
        userKey,
        quotaKey,
        deductedCount > 0 ? -deductedCount : 0,
        balanceAfter,
        purchaseRow?.sku || grantLog?.sku || null,
        purchaseRow?.product_type || grantLog?.product_type || "inapp",
        playRefundResult?.orderId || purchaseRow?.order_id || grantLog?.order_id || null,
        `refund:${purchaseId}`,
        cleanReason,
        JSON.stringify({
          purchaseId,
          grantLogId: Number(grantLog.id),
          purchaseTokenMasked: maskPurchaseToken(purchaseRow?.purchase_token),
          refundedAt: nowIso,
          apiSource: playRefundResult?.apiSource || "orders.refund",
        })
      )
      .run()
      .catch(() => null);

    const insertedLogId = Number(logRes?.meta?.last_row_id ?? 0);
    if (insertedLogId) {
      const rLog = await db
        .prepare("SELECT * FROM user_usage_quota_logs WHERE id = ?1 LIMIT 1")
        .bind(insertedLogId)
        .first();
      refundLog = formatUserUsageQuotaLogRow(rLog);
    }
  }

  const updatedPurchaseRow = await db
    .prepare("SELECT * FROM iap_purchases WHERE id = ?1 LIMIT 1")
    .bind(purchaseId)
    .first();
  const { quotas } = await getUserUsageQuotaFromDb(db, userKey, {
    quotaKey,
    skipInitialGrant: true,
  });

  return {
    purchase: {
      ...formatIapPurchaseRow(updatedPurchaseRow, { includePurchaseToken: false }),
      alreadyGranted: Boolean(grantLog),
      grantLogId: grantLog ? Number(grantLog.id) : null,
      quotaKey,
      isUsed: false,
      refundEligible: false,
      canRefund: false,
      refundStatus: "refunded",
      refundIneligibleReason: "ALREADY_REFUNDED",
      refundMessage: "환불 요청이 완료되었습니다.",
      refundedAt: nowIso,
    },
    quota: quotas[0] || null,
    refundLog,
  };
}

export async function deleteIapPurchaseByTokenInDb(db, purchaseToken) {
  await ensureQuestionsSchema(db);
  const cleanToken = String(purchaseToken ?? "").trim();
  if (!cleanToken) return 0;
  const res = await db
    .prepare("DELETE FROM iap_purchases WHERE purchase_token = ?1")
    .bind(cleanToken)
    .run();
  return Number(res?.meta?.changes ?? 0);
}

export async function deletePendingIapPurchaseByTokenInDb(db, purchaseToken) {
  return await deleteIapPurchaseByTokenInDb(db, purchaseToken);
}

export async function upsertPendingIapPurchaseInDb(
  db,
  {
    userKey,
    purchaseToken,
    sku = null,
    productType = "inapp",
    orderId = null,
    purchaseOptionId = null,
    basePlanId = null,
    offerId = null,
    quantity = 1,
    purchaseState = "PURCHASED",
    consumptionState = null,
    acknowledgementState = null,
    isCompleted = false,
    status = "pending_grant",
    source = "unconsumed_scan",
    lastErrorCode = null,
    lastError = null,
    meta = {},
  } = {}
) {
  return await upsertIapPurchaseInDb(db, {
    userKey,
    purchaseToken,
    sku,
    productType,
    orderId,
    purchaseOptionId,
    basePlanId,
    offerId,
    quantity,
    purchaseState,
    consumptionState,
    acknowledgementState,
    isCompleted,
    status,
    source,
    lastErrorCode,
    lastError,
    meta,
  });
}

export async function updatePendingIapPurchaseInDb(db, pendingId, patch = {}) {
  await ensureQuestionsSchema(db);
  const cleanId = Math.abs(Math.floor(Number(pendingId)));
  if (!Number.isFinite(cleanId) || cleanId <= 0) return null;

  const existing = await db
    .prepare("SELECT * FROM iap_purchases WHERE id = ?1 LIMIT 1")
    .bind(cleanId)
    .first();
  if (!existing) return null;

  const currentMeta = safeParseJsonObject(existing.meta_json, {});
  const nextMeta = {
    ...currentMeta,
    ...(patch?.meta && typeof patch.meta === "object" ? patch.meta : {}),
    ...(patch?.playCheckedAt ? { playCheckedAt: patch.playCheckedAt } : {}),
  };

  await db
    .prepare(
      `UPDATE iap_purchases
       SET sku = COALESCE(?2, sku),
           order_id = COALESCE(?3, order_id),
           purchase_state = COALESCE(?4, purchase_state),
           consumption_state = COALESCE(?5, consumption_state),
           acknowledgement_state = COALESCE(?6, acknowledgement_state),
           is_completed = COALESCE(?7, is_completed),
           last_error_code = ?8,
           last_error = ?9,
           meta_json = ?10,
           status = COALESCE(?11, status),
           updated_at = datetime('now')
       WHERE id = ?1`
    )
    .bind(
      cleanId,
      patch.sku !== undefined ? patch.sku : null,
      patch.orderId !== undefined ? patch.orderId : null,
      patch.purchaseState !== undefined ? (patch.purchaseState === null ? null : String(patch.purchaseState)) : null,
      patch.consumptionState !== undefined
        ? patch.consumptionState === null
          ? null
          : String(patch.consumptionState)
        : null,
      patch.acknowledgementState !== undefined
        ? patch.acknowledgementState === null
          ? null
          : String(patch.acknowledgementState)
        : null,
      patch.isCompleted !== undefined ? (patch.isCompleted ? 1 : 0) : null,
      patch.lastErrorCode !== undefined ? patch.lastErrorCode : existing.last_error_code,
      patch.lastError !== undefined ? patch.lastError : existing.last_error,
      JSON.stringify(nextMeta),
      patch.status !== undefined ? patch.status : null
    )
    .run();

  const updated = await db
    .prepare("SELECT * FROM iap_purchases WHERE id = ?1 LIMIT 1")
    .bind(cleanId)
    .first();
  return formatPendingPurchaseForAdmin(updated, { includePurchaseToken: false });
}

export async function getPendingIapPurchasesByIdsFromDb(db, pendingIds = []) {
  await ensureQuestionsSchema(db);
  const cleanIds = Array.from(
    new Set(
      (Array.isArray(pendingIds) ? pendingIds : [])
        .map((id) => Math.abs(Math.floor(Number(id))))
        .filter((n) => Number.isFinite(n) && n > 0)
    )
  ).slice(0, 100);
  if (cleanIds.length === 0) return [];
  const ph = cleanIds.map((_, i) => `?${i + 1}`).join(", ");
  const res = await db
    .prepare(`SELECT * FROM iap_purchases WHERE id IN (${ph}) ORDER BY id DESC`)
    .bind(...cleanIds)
    .all();
  return res?.results || [];
}

async function queryPendingPurchasesRows(
  db,
  { cleanUser = null, cleanQuotaKey = null, filterType = "all", limit = 200 } = {}
) {
  const conditions = [
    "status != 'completed'",
    "status != 'canceled'",
    "(purchase_state IS NULL OR UPPER(purchase_state) NOT IN ('CANCELED', 'CANCELLED', 'REFUNDED'))",
  ];
  const binds = [];

  if (cleanUser) {
    binds.push(cleanUser);
    conditions.push(`user_key = ?${binds.length}`);
  }
  if (filterType !== "all") {
    binds.push(filterType);
    conditions.push(`(product_type = ?${binds.length} OR product_type IS NULL)`);
  }

  binds.push(limit);
  const sql = `SELECT * FROM iap_purchases
    WHERE ${conditions.join(" AND ")}
    ORDER BY updated_at DESC, id DESC
    LIMIT ?${binds.length}`;

  const res = await db.prepare(sql).bind(...binds).all();
  const rows = res?.results || [];
  if (!cleanQuotaKey) return rows;
  return rows.filter((row) => {
    const meta = safeParseJsonObject(row?.meta_json, {});
    const qk = meta?.quotaKey ? normalizeQuotaKey(meta.quotaKey) : "default";
    return qk === cleanQuotaKey;
  });
}

function formatUnifiedIapPurchaseForAdmin(
  purchaseRow,
  grantLogRow = null,
  { includePurchaseToken = false } = {}
) {
  if (!purchaseRow) {
    return grantLogRow ? formatPurchaseLogForUnconsumed(grantLogRow, { includePurchaseToken }) : null;
  }
  const pMeta = safeParseJsonObject(purchaseRow.meta_json, {});
  const gMeta = safeParseJsonObject(grantLogRow?.meta_json, {});
  const consumption = normalizeConsumptionState(
    purchaseRow.consumption_state ?? pMeta?.consumptionState ?? gMeta?.consumptionState
  );
  const acknowledgement = normalizeAcknowledgementState(
    purchaseRow.acknowledgement_state ?? pMeta?.acknowledgementState ?? gMeta?.acknowledgementState
  );
  const rawToken = purchaseRow.purchase_token ? String(purchaseRow.purchase_token) : null;
  const purchaseOptionId =
    purchaseRow.purchase_option_id || pMeta?.purchaseOptionId || gMeta?.purchaseOptionId || null;
  const basePlanId = purchaseRow.base_plan_id || pMeta?.basePlanId || gMeta?.basePlanId || null;
  const optionId = pMeta?.optionId || gMeta?.optionId || purchaseOptionId || basePlanId || null;
  const purchaseId = Number(purchaseRow.id ?? 0);
  const grantLogId = grantLogRow?.id ? Number(grantLogRow.id) : null;
  const alreadyGranted = Boolean(grantLogId);
  const isCompleted = Boolean(Number(purchaseRow.is_completed ?? 0));
  const rawState = purchaseRow.purchase_state ?? pMeta?.purchaseState ?? gMeta?.purchaseState ?? null;
  const statusVal = String(purchaseRow.status || (alreadyGranted ? "completed" : "pending_grant"));
  const isPending =
    statusVal === "pending_payment" ||
    String(rawState || "").toUpperCase() === "PENDING" ||
    rawState === 2 ||
    rawState === "2" ||
    rawState === 4 ||
    rawState === "4";
  const isCanceled =
    statusVal === "canceled" ||
    String(rawState || "").toUpperCase() === "CANCELED" ||
    String(rawState || "").toUpperCase() === "CANCELLED" ||
    String(rawState || "").toUpperCase() === "REFUNDED" ||
    rawState === 1 ||
    rawState === "1";

  const effectiveStatus = isPending ? "pending_payment" : isCanceled ? "canceled" : statusVal;
  const playFinalizeStatus =
    pMeta?.playFinalize?.status ??
    gMeta?.playFinalizeStatus ??
    (isPending
      ? "pending_payment"
      : isCanceled
        ? "canceled"
        : effectiveStatus === "grant_failed"
          ? "failed"
          : effectiveStatus === "completed" && consumption.isConsumed
            ? "succeeded"
            : "pending_grant");
  const playFinalizeError =
    purchaseRow.last_error || pMeta?.playFinalize?.error || gMeta?.playFinalizeError || null;
  const needsRetry =
    !isPending &&
    !isCanceled &&
    (effectiveStatus === "pending_grant" ||
      effectiveStatus === "grant_failed" ||
      playFinalizeStatus === "failed" ||
      !alreadyGranted);

  const recordType = grantLogId
    ? "quota_log"
    : effectiveStatus === "completed" || effectiveStatus === "canceled"
      ? "iap_purchase"
      : "pending_grant";

  return {
    id: grantLogId || -purchaseId,
    purchaseId,
    grantLogId,
    pendingId: grantLogId ? null : purchaseId,
    recordType,
    alreadyGranted,
    needsGrant: !isPending && !isCanceled && isCompleted && !consumption.isConsumed && !alreadyGranted,
    isPending,
    isCanceled,
    userMessage: isPending ? "결제 승인 대기 중입니다. 완료되면 자동 반영됩니다." : null,
    userKey: String(purchaseRow.user_key || grantLogRow?.user_key || ""),
    quotaKey: String(grantLogRow?.quota_key || pMeta?.quotaKey || "default"),
    sku: purchaseRow.sku || grantLogRow?.sku || null,
    optionId,
    purchaseOptionId,
    basePlanId,
    offerId: purchaseRow.offer_id || pMeta?.offerId || gMeta?.offerId || null,
    productType: purchaseRow.product_type || grantLogRow?.product_type || "inapp",
    orderId: purchaseRow.order_id || grantLogRow?.order_id || null,
    ...(includePurchaseToken && rawToken ? { purchaseToken: rawToken } : {}),
    purchaseTokenMasked: maskPurchaseToken(rawToken),
    grantedCount: grantLogRow ? Math.max(0, Number(grantLogRow.delta ?? 0)) : 0,
    grantType: grantLogRow ? gMeta?.grantType || (Number(grantLogRow.delta ?? 0) > 0 ? "count" : null) : null,
    unlimitedDays: grantLogRow ? Math.max(0, Number(gMeta?.unlimitedDays ?? 0)) : 0,
    quantity: Math.max(1, Number(purchaseRow.quantity ?? gMeta?.quantity ?? 1) || 1),
    isCompleted,
    purchaseState: rawState,
    consumptionState: consumption.raw,
    consumptionStatus: consumption.status,
    isConsumed: consumption.isConsumed,
    acknowledgementState: acknowledgement.raw,
    acknowledgementStatus: acknowledgement.status,
    isAcknowledged: acknowledgement.isAcknowledged,
    verificationStatus: grantLogRow?.verification_status || effectiveStatus,
    pendingStatus: effectiveStatus,
    status: effectiveStatus,
    source: purchaseRow.source || "client_purchase",
    reason: pMeta?.reason || pMeta?.lastSyncReason || grantLogRow?.reason || null,
    ruleSource: gMeta?.ruleSource || pMeta?.ruleSource || null,
    matchedKey: gMeta?.matchedKey || pMeta?.matchedKey || pMeta?.ruleKey || purchaseRow.sku || null,
    matchedBy: gMeta?.matchedBy || pMeta?.matchedBy || null,
    playCheckedAt: pMeta?.playCheckedAt || gMeta?.playCheckedAt || purchaseRow.last_seen_at || purchaseRow.updated_at || null,
    playFinalizeStatus,
    playFinalizeError,
    playFinalizeFailedAt:
      effectiveStatus === "grant_failed"
        ? purchaseRow.updated_at || gMeta?.playFinalizeFailedAt || null
        : gMeta?.playFinalizeFailedAt || null,
    playFinalizeRetryCount: Math.max(
      0,
      Number(gMeta?.playFinalizeRetryCount ?? pMeta?.retryCount ?? 0)
    ),
    lastErrorCode: purchaseRow.last_error_code || null,
    lastError: purchaseRow.last_error || null,
    needsRetry,
    testPurchase: Boolean(pMeta?.testPurchase ?? gMeta?.testPurchase),
    consumedWithoutGrant: Boolean(pMeta?.consumedWithoutGrant),
    canConsume: Boolean(
      rawToken &&
        (purchaseRow.product_type || grantLogRow?.product_type || "inapp") !== "subscription" &&
        !isPending &&
        !isCanceled &&
        !consumption.isConsumed
    ),
    acknowledgedAt: gMeta?.acknowledgedAt || pMeta?.acknowledgedAt || null,
    consumedAt: gMeta?.consumedAt || pMeta?.consumedAt || null,
    lastSeenAt: purchaseRow.last_seen_at || null,
    createdAt: purchaseRow.created_at || grantLogRow?.created_at || null,
    updatedAt: purchaseRow.updated_at || null,
  };
}

function getPurchaseTimestampMs(row, recordType) {
  const raw =
    recordType === "quota_log"
      ? row?.updated_at || row?.created_at
      : row?.updated_at || row?.last_seen_at || row?.created_at;
  if (!raw) return 0;
  const parsed = Date.parse(String(raw).includes("T") ? String(raw) : `${String(raw).replace(" ", "T")}Z`);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export async function listUnconsumedPurchasesFromDb(
  db,
  {
    userKey = null,
    quotaKey = null,
    productType = "inapp",
    includeConsumed = false,
    includePendingGrant = true,
    includePurchaseToken = false,
    limit = 50,
  } = {}
) {
  await ensureQuestionsSchema(db);
  const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit) || 50)));
  const cleanUser = userKey ? String(userKey).trim() : null;
  const cleanQuotaKey = quotaKey ? normalizeQuotaKey(quotaKey) : null;
  const normalizedType = String(productType || "inapp").trim().toLowerCase();
  const filterType =
    normalizedType === "inapp" || normalizedType === "subscription" ? normalizedType : "all";

  const pConditions = [];
  const pBinds = [];
  if (cleanUser) {
    pBinds.push(cleanUser);
    pConditions.push(`user_key = ?${pBinds.length}`);
  }
  if (filterType !== "all") {
    pBinds.push(filterType);
    pConditions.push(`(product_type = ?${pBinds.length} OR product_type IS NULL)`);
  }
  if (!includeConsumed) {
    pConditions.push("status != 'canceled'");
    pConditions.push("(purchase_state IS NULL OR UPPER(purchase_state) NOT IN ('CANCELED', 'CANCELLED', 'REFUNDED'))");
  }
  if (!includePendingGrant) {
    pConditions.push("status NOT IN ('pending_grant', 'pending_payment')");
  }

  const scanLimit = includeConsumed ? safeLimit + 50 : Math.min(500, Math.max(safeLimit * 4, 150));
  pBinds.push(scanLimit);
  const pWhereSql = pConditions.length > 0 ? `WHERE ${pConditions.join(" AND ")}` : "";

  const purchaseRes = await db
    .prepare(
      `SELECT * FROM iap_purchases
       ${pWhereSql}
       ORDER BY updated_at DESC, id DESC
       LIMIT ?${pBinds.length}`
    )
    .bind(...pBinds)
    .all();
  const purchaseRows = purchaseRes?.results || [];

  const tokens = purchaseRows
    .map((r) => (r?.purchase_token ? String(r.purchase_token).trim() : ""))
    .filter(Boolean);
  const grantMap = tokens.length > 0 ? await findGrantedPurchasesByTokensFromDb(db, tokens) : new Map();

  // Also include tokenless non-initial quota grants (e.g. ALLOW_UNVERIFIED_IAP_GRANT dev grants)
  const tokenlessConds = [
    "action = 'grant'",
    "purchase_token IS NULL",
    "verification_status != 'initial_default'",
  ];
  const tokenlessBinds = [];
  if (cleanUser) {
    tokenlessBinds.push(cleanUser);
    tokenlessConds.push(`user_key = ?${tokenlessBinds.length}`);
  }
  if (cleanQuotaKey) {
    tokenlessBinds.push(cleanQuotaKey);
    tokenlessConds.push(`quota_key = ?${tokenlessBinds.length}`);
  }
  if (filterType !== "all") {
    tokenlessBinds.push(filterType);
    tokenlessConds.push(`product_type = ?${tokenlessBinds.length}`);
  }
  tokenlessBinds.push(50);
  const tokenlessRes = await db
    .prepare(
      `SELECT * FROM user_usage_quota_logs
       WHERE ${tokenlessConds.join(" AND ")}
       ORDER BY id DESC
       LIMIT ?${tokenlessBinds.length}`
    )
    .bind(...tokenlessBinds)
    .all();
  const tokenlessRows = tokenlessRes?.results || [];

  let unconsumedCount = 0;
  let consumedCount = 0;
  let unacknowledgedCount = 0;
  let unknownCount = 0;
  let failedCount = 0;
  let pendingGrantCount = 0;
  let testPurchaseCount = 0;
  const formattedAll = [];

  for (const prow of purchaseRows) {
    const tok = prow?.purchase_token ? String(prow.purchase_token).trim() : "";
    const grantLog = tok ? grantMap.get(tok) || null : null;
    const formatted = formatUnifiedIapPurchaseForAdmin(prow, grantLog, { includePurchaseToken });
    if (!formatted) continue;
    if (cleanQuotaKey && normalizeQuotaKey(formatted.quotaKey) !== cleanQuotaKey) continue;
    if (!includePendingGrant && !formatted.alreadyGranted) continue;
    if (formatted.isCanceled && !includeConsumed) continue;

    if (!formatted.alreadyGranted) pendingGrantCount += 1;
    if (formatted.testPurchase) testPurchaseCount += 1;
    if (formatted.isConsumed) {
      consumedCount += 1;
    } else {
      unconsumedCount += 1;
      if (formatted.consumptionStatus === "UNKNOWN") {
        unknownCount += 1;
      }
    }
    if (!formatted.isAcknowledged) {
      unacknowledgedCount += 1;
    }
    if (formatted.needsRetry) {
      failedCount += 1;
    }
    if (includeConsumed || !formatted.isConsumed) {
      const targetRow = grantLog
        ? { ...grantLog, __recordType: "quota_log", __purchaseId: Number(prow.id) }
        : { ...prow, __recordType: "pending_grant", __purchaseId: Number(prow.id) };
      formattedAll.push({
        row: targetRow,
        item: formatted,
        sortTs: getPurchaseTimestampMs(prow, formatted.recordType),
      });
    }
  }

  for (const row of tokenlessRows) {
    const formatted = formatPurchaseLogForUnconsumed(row, { includePurchaseToken });
    if (!formatted) continue;
    if (formatted.testPurchase) testPurchaseCount += 1;
    if (formatted.isConsumed) consumedCount += 1;
    else {
      unconsumedCount += 1;
      if (formatted.consumptionStatus === "UNKNOWN") unknownCount += 1;
    }
    if (!formatted.isAcknowledged) unacknowledgedCount += 1;
    if (formatted.needsRetry) failedCount += 1;
    if (includeConsumed || !formatted.isConsumed) {
      formattedAll.push({
        row: { ...row, __recordType: "quota_log" },
        item: formatted,
        sortTs: getPurchaseTimestampMs(row, "quota_log"),
      });
    }
  }

  formattedAll.sort((a, b) => {
    if (b.sortTs !== a.sortTs) return b.sortTs - a.sortTs;
    return Number(b.item.purchaseId ?? b.item.id ?? 0) - Number(a.item.purchaseId ?? a.item.id ?? 0);
  });

  const hasMore =
    formattedAll.length > safeLimit || (!includeConsumed && purchaseRows.length >= scanLimit);
  const sliced = formattedAll.slice(0, safeLimit);

  return {
    purchases: sliced.map((entry) => entry.item),
    rawRows: sliced.map((entry) => entry.row),
    hasMore,
    summary: {
      totalCount: purchaseRows.length + tokenlessRows.length,
      unconsumedCount,
      consumedCount,
      unacknowledgedCount,
      unknownCount,
      failedCount,
      pendingGrantCount,
      testPurchaseCount,
      returnedCount: sliced.length,
    },
  };
}

export async function updatePurchaseLogMetaInDb(db, logId, patchMeta = {}) {
  await ensureQuestionsSchema(db);
  const cleanId = Math.floor(Number(logId));
  if (!Number.isFinite(cleanId) || cleanId <= 0) return null;

  const existing = await db
    .prepare("SELECT * FROM user_usage_quota_logs WHERE id = ?1 LIMIT 1")
    .bind(cleanId)
    .first();
  if (!existing) return null;

  const currentMeta = safeParseJsonObject(existing.meta_json, {});
  const nextMeta = {
    ...currentMeta,
    ...(patchMeta && typeof patchMeta === "object" ? patchMeta : {}),
  };

  await db
    .prepare("UPDATE user_usage_quota_logs SET meta_json = ?1 WHERE id = ?2")
    .bind(JSON.stringify(nextMeta), cleanId)
    .run();

  return {
    ...existing,
    meta_json: JSON.stringify(nextMeta),
  };
}

export async function findGrantedPurchasesByTokensFromDb(db, tokens = []) {
  await ensureQuestionsSchema(db);
  const unique = Array.from(
    new Set(
      (Array.isArray(tokens) ? tokens : [])
        .map((t) => String(t ?? "").trim())
        .filter((t) => t.length > 0 && t.length <= 2048)
    )
  );

  const map = new Map();
  if (unique.length === 0) return map;

  for (let i = 0; i < unique.length; i += 50) {
    const chunk = unique.slice(i, i + 50);
    const placeholders = chunk.map((_, idx) => `?${idx + 1}`).join(", ");
    const res = await db
      .prepare(
        `SELECT * FROM user_usage_quota_logs
         WHERE action = 'grant' AND purchase_token IN (${placeholders})
         ORDER BY id DESC`
      )
      .bind(...chunk)
      .all();

    for (const row of res?.results || []) {
      if (row?.purchase_token && !map.has(String(row.purchase_token))) {
        map.set(String(row.purchase_token), row);
      }
    }
  }
  return map;
}

export async function listAdminPurchaseHistoryFromDb(
  db,
  {
    userKey = null,
    quotaKey = null,
    productType = "all",
    status = "all",
    includePendingGrant = true,
    includePurchaseToken = false,
    limit = 50,
    offset = 0,
  } = {}
) {
  await ensureQuestionsSchema(db);
  const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit) || 50)));
  const safeOffset = Math.max(0, Math.floor(Number(offset) || 0));
  const cleanUser = userKey ? String(userKey).trim() : null;
  const cleanQuotaKey = quotaKey ? normalizeQuotaKey(quotaKey) : null;
  const normalizedType = String(productType || "all").trim().toLowerCase();
  const filterType =
    normalizedType === "inapp" || normalizedType === "subscription" ? normalizedType : "all";
  const normalizedStatus = String(status || "all").trim().toLowerCase();

  const pConditions = [];
  const pBinds = [];
  if (cleanUser) {
    pBinds.push(cleanUser);
    pConditions.push(`user_key = ?${pBinds.length}`);
  }
  if (filterType !== "all") {
    pBinds.push(filterType);
    pConditions.push(`(product_type = ?${pBinds.length} OR product_type IS NULL)`);
  }

  const scanLimit = normalizedStatus === "all" ? Math.max(safeLimit + safeOffset + 100, 300) : 500;
  pBinds.push(scanLimit);
  const pWhereSql = pConditions.length > 0 ? `WHERE ${pConditions.join(" AND ")}` : "";

  const purchaseRes = await db
    .prepare(
      `SELECT * FROM iap_purchases
       ${pWhereSql}
       ORDER BY updated_at DESC, id DESC
       LIMIT ?${pBinds.length}`
    )
    .bind(...pBinds)
    .all();
  const purchaseRows = purchaseRes?.results || [];

  const tokens = purchaseRows
    .map((r) => (r?.purchase_token ? String(r.purchase_token).trim() : ""))
    .filter(Boolean);
  const grantMap = tokens.length > 0 ? await findGrantedPurchasesByTokensFromDb(db, tokens) : new Map();

  // Include legacy/dev tokenless grants if any exist
  const tokenlessConds = [
    "action = 'grant'",
    "purchase_token IS NULL",
    "verification_status != 'initial_default'",
  ];
  const tokenlessBinds = [];
  if (cleanUser) {
    tokenlessBinds.push(cleanUser);
    tokenlessConds.push(`user_key = ?${tokenlessBinds.length}`);
  }
  if (cleanQuotaKey) {
    tokenlessBinds.push(cleanQuotaKey);
    tokenlessConds.push(`quota_key = ?${tokenlessBinds.length}`);
  }
  if (filterType !== "all") {
    tokenlessBinds.push(filterType);
    tokenlessConds.push(`product_type = ?${tokenlessBinds.length}`);
  }
  tokenlessBinds.push(50);
  const tokenlessRes = await db
    .prepare(
      `SELECT * FROM user_usage_quota_logs
       WHERE ${tokenlessConds.join(" AND ")}
       ORDER BY id DESC
       LIMIT ?${tokenlessBinds.length}`
    )
    .bind(...tokenlessBinds)
    .all();
  const tokenlessRows = tokenlessRes?.results || [];

  let unconsumedCount = 0;
  let consumedCount = 0;
  let unacknowledgedCount = 0;
  let unknownCount = 0;
  let failedCount = 0;
  let pendingGrantCount = 0;
  let pendingPaymentCount = 0;
  let completedCount = 0;
  let canceledCount = 0;
  let testPurchaseCount = 0;
  let examinedCount = 0;
  const matched = [];

  const pushEntry = (rawRow, formatted) => {
    if (!formatted) return;
    if (cleanQuotaKey && normalizeQuotaKey(formatted.quotaKey) !== cleanQuotaKey) return;
    if (!includePendingGrant && (formatted.status === "pending_grant" || formatted.status === "pending_payment")) {
      return;
    }
    examinedCount += 1;

    if (formatted.isConsumed) consumedCount += 1;
    else {
      unconsumedCount += 1;
      if (formatted.consumptionStatus === "UNKNOWN") unknownCount += 1;
    }
    if (!formatted.isAcknowledged) unacknowledgedCount += 1;
    if (formatted.needsRetry) failedCount += 1;
    if (formatted.status === "pending_grant") pendingGrantCount += 1;
    if (formatted.status === "pending_payment") pendingPaymentCount += 1;
    if (formatted.status === "completed") completedCount += 1;
    if (formatted.status === "canceled" || formatted.isCanceled) canceledCount += 1;
    if (formatted.testPurchase) testPurchaseCount += 1;

    let include = true;
    if (normalizedStatus === "unconsumed") include = !formatted.isConsumed && !formatted.isCanceled;
    else if (normalizedStatus === "consumed") include = formatted.isConsumed;
    else if (normalizedStatus === "unacknowledged") include = !formatted.isAcknowledged && !formatted.isCanceled;
    else if (normalizedStatus === "failed") include = formatted.needsRetry;
    else if (normalizedStatus === "pending_grant") include = formatted.status === "pending_grant" || !formatted.alreadyGranted;
    else if (normalizedStatus === "pending_payment") include = formatted.status === "pending_payment" || formatted.isPending;
    else if (normalizedStatus === "completed") include = formatted.status === "completed";
    else if (normalizedStatus === "canceled") include = formatted.status === "canceled" || formatted.isCanceled;

    if (include) {
      matched.push({
        row: rawRow,
        item: formatted,
        sortTs: getPurchaseTimestampMs(rawRow, formatted.recordType),
      });
    }
  };

  for (const prow of purchaseRows) {
    const tok = prow?.purchase_token ? String(prow.purchase_token).trim() : "";
    const grantLog = tok ? grantMap.get(tok) || null : null;
    const formatted = formatUnifiedIapPurchaseForAdmin(prow, grantLog, { includePurchaseToken });
    if (!formatted) continue;
    const rawRow = {
      ...prow,
      __recordType: "iap_purchase",
      __purchaseId: Number(prow.id),
      __grantLogId: grantLog?.id ? Number(grantLog.id) : null,
    };
    pushEntry(rawRow, formatted);
  }

  for (const row of tokenlessRows) {
    const formatted = formatPurchaseLogForUnconsumed(row, { includePurchaseToken });
    if (!formatted) continue;
    pushEntry({ ...row, __recordType: "quota_log" }, formatted);
  }

  matched.sort((a, b) => {
    if (b.sortTs !== a.sortTs) return b.sortTs - a.sortTs;
    return Number(b.item.purchaseId ?? b.item.id ?? 0) - Number(a.item.purchaseId ?? a.item.id ?? 0);
  });

  const sliced = matched.slice(safeOffset, safeOffset + safeLimit);
  const hasMore =
    matched.length > safeOffset + safeLimit || (normalizedStatus !== "all" && purchaseRows.length >= scanLimit);

  return {
    purchases: sliced.map((entry) => entry.item),
    rawRows: sliced.map((entry) => entry.row),
    hasMore,
    summary: {
      totalCount: examinedCount,
      matchedCount: matched.length,
      unconsumedCount,
      consumedCount,
      unacknowledgedCount,
      unknownCount,
      failedCount,
      pendingGrantCount,
      pendingPaymentCount,
      completedCount,
      canceledCount,
      testPurchaseCount,
      returnedCount: sliced.length,
    },
  };
}

export async function resolveAdminPurchaseTargetsFromDb(
  db,
  {
    logIds = [],
    pendingIds = [],
    purchaseIds = [],
    purchaseTokens = [],
    orderId = null,
    userKey = null,
    limit = 50,
  } = {}
) {
  await ensureQuestionsSchema(db);
  const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit) || 50)));
  const cleanUser = userKey ? String(userKey).trim() : null;
  const parsedLogIds = (Array.isArray(logIds) ? logIds : [])
    .map((id) => Math.floor(Number(id)))
    .filter((n) => Number.isFinite(n) && n !== 0);
  const cleanLogIds = Array.from(new Set(parsedLogIds.filter((n) => n > 0))).slice(0, safeLimit);
  const cleanPurchaseIds = Array.from(
    new Set([
      ...parsedLogIds.filter((n) => n < 0).map((n) => Math.abs(n)),
      ...(Array.isArray(pendingIds) ? pendingIds : [])
        .map((id) => Math.abs(Math.floor(Number(id))))
        .filter((n) => Number.isFinite(n) && n > 0),
      ...(Array.isArray(purchaseIds) ? purchaseIds : [])
        .map((id) => Math.abs(Math.floor(Number(id))))
        .filter((n) => Number.isFinite(n) && n > 0),
    ])
  ).slice(0, safeLimit);
  const cleanTokens = Array.from(
    new Set(
      (Array.isArray(purchaseTokens) ? purchaseTokens : [])
        .map((t) => String(t ?? "").trim())
        .filter((t) => t.length > 0 && t.length <= 2048)
    )
  ).slice(0, safeLimit);
  const cleanOrderId = orderId ? String(orderId).trim() : null;

  const grantRows = [];
  if (cleanLogIds.length > 0) {
    const ph = cleanLogIds.map((_, i) => `?${i + 1}`).join(", ");
    const binds = [...cleanLogIds];
    let sql = `SELECT * FROM user_usage_quota_logs WHERE id IN (${ph}) AND action = 'grant'`;
    if (cleanUser) {
      binds.push(cleanUser);
      sql += ` AND user_key = ?${binds.length}`;
    }
    sql += " ORDER BY id DESC";
    const res = await db.prepare(sql).bind(...binds).all();
    grantRows.push(...(res?.results || []));
  }

  const allTokens = Array.from(
    new Set([
      ...cleanTokens,
      ...grantRows.map((r) => (r?.purchase_token ? String(r.purchase_token).trim() : "")).filter(Boolean),
    ])
  );
  const allOrderIds = Array.from(
    new Set([
      ...(cleanOrderId ? [cleanOrderId] : []),
      ...grantRows.map((r) => (r?.order_id ? String(r.order_id).trim() : "")).filter(Boolean),
    ])
  );

  const pRows = [];
  if (cleanPurchaseIds.length > 0 || allTokens.length > 0 || allOrderIds.length > 0) {
    const pClauses = [];
    const pBinds = [];
    if (cleanPurchaseIds.length > 0) {
      const ph = cleanPurchaseIds.map((id) => {
        pBinds.push(id);
        return `?${pBinds.length}`;
      });
      pClauses.push(`id IN (${ph.join(", ")})`);
    }
    if (allTokens.length > 0) {
      const ph = allTokens.map((tok) => {
        pBinds.push(tok);
        return `?${pBinds.length}`;
      });
      pClauses.push(`purchase_token IN (${ph.join(", ")})`);
    }
    if (allOrderIds.length > 0) {
      const ph = allOrderIds.map((oid) => {
        pBinds.push(oid);
        return `?${pBinds.length}`;
      });
      pClauses.push(`order_id IN (${ph.join(", ")})`);
    }
    const pWhere = [`(${pClauses.join(" OR ")})`];
    if (cleanUser) {
      pBinds.push(cleanUser);
      pWhere.push(`user_key = ?${pBinds.length}`);
    }
    const res = await db
      .prepare(`SELECT * FROM iap_purchases WHERE ${pWhere.join(" AND ")} ORDER BY updated_at DESC, id DESC LIMIT ${safeLimit}`)
      .bind(...pBinds)
      .all();
    pRows.push(...(res?.results || []));
  }

  const extraGrantTokens = Array.from(
    new Set(
      pRows
        .map((r) => (r?.purchase_token ? String(r.purchase_token).trim() : ""))
        .filter((t) => t && !grantRows.some((g) => String(g?.purchase_token || "").trim() === t))
    )
  );
  const extraGrantMap = extraGrantTokens.length > 0 ? await findGrantedPurchasesByTokensFromDb(db, extraGrantTokens) : new Map();

  const grantByToken = new Map();
  for (const g of grantRows) {
    const tok = g?.purchase_token ? String(g.purchase_token).trim() : "";
    if (tok && !grantByToken.has(tok)) grantByToken.set(tok, g);
  }
  for (const [tok, g] of extraGrantMap.entries()) {
    if (!grantByToken.has(tok)) grantByToken.set(tok, g);
  }

  const targets = [];
  const seenKeys = new Set();

  for (const prow of pRows) {
    const tok = prow?.purchase_token ? String(prow.purchase_token).trim() : "";
    const grantLog = tok ? grantByToken.get(tok) || null : null;
    const dedupKey = tok ? `tok:${tok}` : `pid:${prow.id}`;
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);
    const isRealGrant = Boolean(grantLog?.id);
    targets.push({
      ...prow,
      ...(grantLog && !prow.sku ? { sku: grantLog.sku } : {}),
      __recordType: isRealGrant ? "quota_log" : "pending_grant",
      __purchaseId: Number(prow.id),
      __grantLogId: isRealGrant ? Number(grantLog.id) : null,
      id: isRealGrant ? Number(grantLog.id) : Number(prow.id),
    });
  }

  for (const g of grantRows) {
    const tok = g?.purchase_token ? String(g.purchase_token).trim() : "";
    const dedupKey = tok ? `tok:${tok}` : `gid:${g.id}`;
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);
    targets.push({
      ...g,
      __recordType: "quota_log",
      __purchaseId: null,
      __grantLogId: Number(g.id),
    });
  }

  return targets.slice(0, safeLimit);
}

export async function deletePurchaseHistoryLogsFromDb(
  db,
  {
    logIds = [],
    pendingIds = [],
    purchaseIds = [],
    purchaseTokens = [],
    orderId = null,
    userKey = null,
    adjustQuota = false,
    all = false,
    clearAll = false,
    resetQuotas = false,
    clearAllLogs = false,
  } = {}
) {
  await ensureQuestionsSchema(db);

  const isClearAll = Boolean(all || clearAll);
  const cleanUserKey = userKey ? String(userKey).trim() : null;

  if (isClearAll) {
    let pRes;
    let lRes;
    if (cleanUserKey) {
      pRes = await db.prepare("DELETE FROM iap_purchases WHERE user_key = ?1").bind(cleanUserKey).run();
      await db.prepare("DELETE FROM user_subscriptions WHERE user_key = ?1").bind(cleanUserKey).run().catch(() => null);
      lRes = await db
        .prepare(
          clearAllLogs
            ? "DELETE FROM user_usage_quota_logs WHERE user_key = ?1"
            : "DELETE FROM user_usage_quota_logs WHERE user_key = ?1 AND (action = 'grant' OR purchase_token IS NOT NULL)"
        )
        .bind(cleanUserKey)
        .run();
    } else {
      pRes = await db.prepare("DELETE FROM iap_purchases").run();
      await db.prepare("DELETE FROM user_subscriptions").run().catch(() => null);
      lRes = await db
        .prepare(
          clearAllLogs
            ? "DELETE FROM user_usage_quota_logs"
            : "DELETE FROM user_usage_quota_logs WHERE action = 'grant' OR purchase_token IS NOT NULL"
        )
        .run();
    }

    const deletedPendingCount = Number(pRes?.meta?.changes ?? 0);
    const deletedLogCount = Number(lRes?.meta?.changes ?? 0);

    let quotaResetCount = 0;
    if (resetQuotas || adjustQuota) {
      let qRes;
      if (cleanUserKey) {
        qRes = await db.prepare("DELETE FROM user_usage_quotas WHERE user_key = ?1").bind(cleanUserKey).run();
      } else {
        qRes = await db.prepare("DELETE FROM user_usage_quotas").run();
      }
      quotaResetCount = Number(qRes?.meta?.changes ?? 0);
    }

    return {
      deletedCount: deletedPendingCount + deletedLogCount,
      deletedIds: [],
      deletedPurchases: [],
      isClearAll: true,
      deletedLogCount,
      deletedPendingCount,
      quotaResetCount,
      quotaAdjusted: Boolean(resetQuotas || adjustQuota),
      adjustedQuotas: [],
      userKey: cleanUserKey,
    };
  }

  const parsedLogIds = (Array.isArray(logIds) ? logIds : [])
    .map((id) => Math.floor(Number(id)))
    .filter((n) => Number.isFinite(n) && n !== 0);

  const cleanIds = Array.from(new Set(parsedLogIds.filter((n) => n > 0))).slice(0, 100);
  const cleanPendingIds = Array.from(
    new Set([
      ...parsedLogIds.filter((n) => n < 0).map((n) => Math.abs(n)),
      ...(Array.isArray(pendingIds) ? pendingIds : [])
        .map((id) => Math.abs(Math.floor(Number(id))))
        .filter((n) => Number.isFinite(n) && n > 0),
      ...(Array.isArray(purchaseIds) ? purchaseIds : [])
        .map((id) => Math.abs(Math.floor(Number(id))))
        .filter((n) => Number.isFinite(n) && n > 0),
    ])
  ).slice(0, 100);

  const cleanTokens = Array.from(
    new Set(
      (Array.isArray(purchaseTokens) ? purchaseTokens : [])
        .map((t) => String(t ?? "").trim())
        .filter((t) => t.length > 0 && t.length <= 2048)
    )
  ).slice(0, 100);

  const cleanOrderId = orderId ? String(orderId).trim() : null;

  if (cleanIds.length === 0 && cleanPendingIds.length === 0 && cleanTokens.length === 0 && !cleanOrderId) {
    const err = new Error("삭제할 구매 내역의 logId(logIds), purchaseToken(purchaseTokens), 또는 orderId 중 하나 이상이 필요합니다. (전체 초기화는 all=true)");
    err.status = 400;
    err.code = "DELETE_TARGET_REQUIRED";
    throw err;
  }

  let rowsToDelete = [];
  if (cleanIds.length > 0 || cleanTokens.length > 0 || cleanOrderId) {
    const targetClauses = [];
    const binds = [];

    if (cleanIds.length > 0) {
      const ph = cleanIds.map((id) => {
        binds.push(id);
        return `?${binds.length}`;
      });
      targetClauses.push(`id IN (${ph.join(", ")})`);
    }
    if (cleanTokens.length > 0) {
      const ph = cleanTokens.map((tok) => {
        binds.push(tok);
        return `?${binds.length}`;
      });
      targetClauses.push(`purchase_token IN (${ph.join(", ")})`);
    }
    if (cleanOrderId) {
      binds.push(cleanOrderId);
      targetClauses.push(`order_id = ?${binds.length}`);
    }

    const whereParts = [
      "action = 'grant'",
      "(purchase_token IS NOT NULL OR verification_status != 'initial_default')",
      `(${targetClauses.join(" OR ")})`,
    ];

    if (cleanUserKey) {
      binds.push(cleanUserKey);
      whereParts.push(`user_key = ?${binds.length}`);
    }

    const res = await db
      .prepare(
        `SELECT * FROM user_usage_quota_logs
         WHERE ${whereParts.join(" AND ")}
         ORDER BY id DESC`
      )
      .bind(...binds)
      .all();
    rowsToDelete = res?.results || [];
  }

  const linkedTokens = Array.from(
    new Set([
      ...cleanTokens,
      ...rowsToDelete
        .map((r) => (r?.purchase_token ? String(r.purchase_token).trim() : ""))
        .filter(Boolean),
    ])
  );
  const linkedOrderIds = Array.from(
    new Set([
      ...(cleanOrderId ? [cleanOrderId] : []),
      ...rowsToDelete
        .map((r) => (r?.order_id ? String(r.order_id).trim() : ""))
        .filter(Boolean),
    ])
  );

  let pendingRowsToDelete = [];
  if (cleanPendingIds.length > 0 || linkedTokens.length > 0 || linkedOrderIds.length > 0) {
    const pTargets = [];
    const pBinds = [];
    if (cleanPendingIds.length > 0) {
      const ph = cleanPendingIds.map((id) => {
        pBinds.push(id);
        return `?${pBinds.length}`;
      });
      pTargets.push(`id IN (${ph.join(", ")})`);
    }
    if (linkedTokens.length > 0) {
      const ph = linkedTokens.map((tok) => {
        pBinds.push(tok);
        return `?${pBinds.length}`;
      });
      pTargets.push(`purchase_token IN (${ph.join(", ")})`);
    }
    if (linkedOrderIds.length > 0) {
      const ph = linkedOrderIds.map((oid) => {
        pBinds.push(oid);
        return `?${pBinds.length}`;
      });
      pTargets.push(`order_id IN (${ph.join(", ")})`);
    }
    const pWhere = [`(${pTargets.join(" OR ")})`];
    if (cleanUserKey) {
      pBinds.push(cleanUserKey);
      pWhere.push(`user_key = ?${pBinds.length}`);
    }
    const pRes = await db
      .prepare(`SELECT * FROM iap_purchases WHERE ${pWhere.join(" AND ")} ORDER BY id DESC`)
      .bind(...pBinds)
      .all();
    pendingRowsToDelete = pRes?.results || [];
  }

  if (rowsToDelete.length === 0 && pendingRowsToDelete.length === 0) {
    return {
      deletedCount: 0,
      deletedIds: [],
      deletedPurchases: [],
      quotaAdjusted: Boolean(adjustQuota),
      adjustedQuotas: [],
    };
  }

  const deleteIds = rowsToDelete.map((r) => Number(r.id));
  if (deleteIds.length > 0) {
    const delPlaceholders = deleteIds.map((_, idx) => `?${idx + 1}`).join(", ");
    await db
      .prepare(`DELETE FROM user_usage_quota_logs WHERE id IN (${delPlaceholders})`)
      .bind(...deleteIds)
      .run();
  }

  const deletePendingIds = pendingRowsToDelete.map((r) => Number(r.id));
  if (deletePendingIds.length > 0) {
    const pDelPlaceholders = deletePendingIds.map((_, idx) => `?${idx + 1}`).join(", ");
    await db
      .prepare(`DELETE FROM iap_purchases WHERE id IN (${pDelPlaceholders})`)
      .bind(...deletePendingIds)
      .run();
  }

  const allDeletedTokens = Array.from(
    new Set([
      ...linkedTokens,
      ...pendingRowsToDelete
        .map((r) => (r?.purchase_token ? String(r.purchase_token).trim() : ""))
        .filter(Boolean),
    ])
  );
  if (allDeletedTokens.length > 0) {
    const sPh = allDeletedTokens.map((_, idx) => `?${idx + 1}`).join(", ");
    await db
      .prepare(`DELETE FROM user_subscriptions WHERE purchase_token IN (${sPh})`)
      .bind(...allDeletedTokens)
      .run()
      .catch(() => null);
  }

  const adjustedQuotas = [];
  if (adjustQuota && rowsToDelete.length > 0) {
    const perUserQuota = new Map();
    for (const row of rowsToDelete) {
      const u = String(row.user_key || "").trim();
      const qk = normalizeQuotaKey(row.quota_key) || "default";
      if (!u) continue;
      const mapKey = `${u}::${qk}`;
      if (!perUserQuota.has(mapKey)) {
        perUserQuota.set(mapKey, { userKey: u, quotaKey: qk, deductCount: 0, hadUnlimitedGrant: false });
      }
      const acc = perUserQuota.get(mapKey);
      const delta = Math.max(0, Math.floor(Number(row.delta ?? 0)));
      const meta = safeParseJsonObject(row.meta_json, {});
      if (delta > 0) acc.deductCount += delta;
      if (isUnlimitedGrantType(meta?.grantType)) {
        acc.hadUnlimitedGrant = true;
      }
    }

    for (const entry of perUserQuota.values()) {
      const currentRow = await db
        .prepare("SELECT * FROM user_usage_quotas WHERE user_key = ?1 AND quota_key = ?2 LIMIT 1")
        .bind(entry.userKey, entry.quotaKey)
        .first();
      if (!currentRow) continue;

      let nextIsUnlimited = Number(currentRow.is_unlimited ?? 0);
      let nextExpiresAt = currentRow.unlimited_expires_at || null;
      if (entry.hadUnlimitedGrant) {
        const remainingUnlimited = await db
          .prepare(
            `SELECT id, verification_status, meta_json FROM user_usage_quota_logs
             WHERE user_key = ?1 AND quota_key = ?2 AND action = 'grant'`
          )
          .bind(entry.userKey, entry.quotaKey)
          .all();
        const stillUnlimited = (remainingUnlimited?.results || []).some((r) => {
          if (String(r?.verification_status || "") === "refunded") return false;
          const m = safeParseJsonObject(r?.meta_json, {});
          if (m?.refundedAt) return false;
          return isUnlimitedGrantType(m?.grantType);
        });
        if (!stillUnlimited) {
          nextIsUnlimited = 0;
          nextExpiresAt = null;
        }
      }

      await db
        .prepare(
          `UPDATE user_usage_quotas
           SET remaining_count = MAX(0, remaining_count - ?3),
               total_granted_count = MAX(0, total_granted_count - ?3),
               is_unlimited = ?4,
               unlimited_expires_at = ?5,
               updated_at = datetime('now')
           WHERE user_key = ?1 AND quota_key = ?2`
        )
        .bind(entry.userKey, entry.quotaKey, entry.deductCount, nextIsUnlimited, nextExpiresAt)
        .run();

      const updatedRow = await db
        .prepare("SELECT * FROM user_usage_quotas WHERE user_key = ?1 AND quota_key = ?2 LIMIT 1")
        .bind(entry.userKey, entry.quotaKey)
        .first();
      if (updatedRow) {
        adjustedQuotas.push(formatUserUsageQuotaRow(updatedRow));
      }
    }
  }

  return {
    deletedCount: rowsToDelete.length + pendingRowsToDelete.length,
    deletedIds: [...deleteIds, ...deletePendingIds.map((pid) => -pid)],
    deletedPendingIds: deletePendingIds,
    deletedPurchases: [
      ...rowsToDelete.map((row) => formatPurchaseLogForUnconsumed(row, { includePurchaseToken: false })),
      ...pendingRowsToDelete.map((prow) =>
        formatPendingPurchaseForAdmin(prow, { includePurchaseToken: false })
      ),
    ],
    quotaAdjusted: Boolean(adjustQuota),
    adjustedQuotas,
  };
}

function normalizeSubscriptionIsoTimestamp(value) {
  if (!value) return null;
  const ms = Date.parse(String(value));
  if (Number.isNaN(ms)) return null;
  return new Date(ms).toISOString();
}

export function deriveSubscriptionLifecycleStatus({
  subscriptionState = null,
  isSubscribedFlag = null,
  expiryTime = null,
} = {}) {
  const state = String(subscriptionState || "SUBSCRIPTION_STATE_UNSPECIFIED")
    .trim()
    .toUpperCase();
  const normalizedExpiry = normalizeSubscriptionIsoTimestamp(expiryTime);
  const expiryMs = normalizedExpiry ? Date.parse(normalizedExpiry) : NaN;
  const nowMs = Date.now();
  const hasExpiry = !Number.isNaN(expiryMs);
  const isExpiredByTime = hasExpiry && expiryMs <= nowMs;
  const hasFutureExpiry = hasExpiry && expiryMs > nowMs;

  if (state === "SUBSCRIPTION_STATE_ACTIVE") {
    if (isExpiredByTime) {
      return {
        subscriptionState: "SUBSCRIPTION_STATE_EXPIRED",
        subscriptionStatus: "expired",
        isSubscribed: false,
        willCancelAtExpiry: false,
        isExpired: true,
        isOnHold: false,
        isPaused: false,
        isInGracePeriod: false,
        isPending: false,
      };
    }
    return {
      subscriptionState: state,
      subscriptionStatus: "active",
      isSubscribed: true,
      willCancelAtExpiry: false,
      isExpired: false,
      isOnHold: false,
      isPaused: false,
      isInGracePeriod: false,
      isPending: false,
    };
  }

  if (state === "SUBSCRIPTION_STATE_IN_GRACE_PERIOD") {
    if (isExpiredByTime) {
      return {
        subscriptionState: "SUBSCRIPTION_STATE_EXPIRED",
        subscriptionStatus: "expired",
        isSubscribed: false,
        willCancelAtExpiry: false,
        isExpired: true,
        isOnHold: false,
        isPaused: false,
        isInGracePeriod: false,
        isPending: false,
      };
    }
    return {
      subscriptionState: state,
      subscriptionStatus: "in_grace_period",
      isSubscribed: true,
      willCancelAtExpiry: false,
      isExpired: false,
      isOnHold: false,
      isPaused: false,
      isInGracePeriod: true,
      isPending: false,
    };
  }

  if (state === "SUBSCRIPTION_STATE_CANCELED") {
    const stillActiveUntilExpiry = hasFutureExpiry || (!hasExpiry && Boolean(isSubscribedFlag));
    if (stillActiveUntilExpiry) {
      return {
        subscriptionState: state,
        subscriptionStatus: "canceled_active",
        isSubscribed: true,
        willCancelAtExpiry: true,
        isExpired: false,
        isOnHold: false,
        isPaused: false,
        isInGracePeriod: false,
        isPending: false,
      };
    }
    return {
      subscriptionState: "SUBSCRIPTION_STATE_EXPIRED",
      subscriptionStatus: "expired",
      isSubscribed: false,
      willCancelAtExpiry: false,
      isExpired: true,
      isOnHold: false,
      isPaused: false,
      isInGracePeriod: false,
      isPending: false,
    };
  }

  if (state === "SUBSCRIPTION_STATE_ON_HOLD") {
    return {
      subscriptionState: state,
      subscriptionStatus: "on_hold",
      isSubscribed: false,
      willCancelAtExpiry: false,
      isExpired: false,
      isOnHold: true,
      isPaused: false,
      isInGracePeriod: false,
      isPending: false,
    };
  }

  if (state === "SUBSCRIPTION_STATE_PAUSED") {
    return {
      subscriptionState: state,
      subscriptionStatus: "paused",
      isSubscribed: false,
      willCancelAtExpiry: false,
      isExpired: false,
      isOnHold: false,
      isPaused: true,
      isInGracePeriod: false,
      isPending: false,
    };
  }

  if (state === "SUBSCRIPTION_STATE_PENDING") {
    return {
      subscriptionState: state,
      subscriptionStatus: "pending",
      isSubscribed: false,
      willCancelAtExpiry: false,
      isExpired: false,
      isOnHold: false,
      isPaused: false,
      isInGracePeriod: false,
      isPending: true,
    };
  }

  if (state === "SUBSCRIPTION_STATE_EXPIRED" || isExpiredByTime) {
    return {
      subscriptionState: "SUBSCRIPTION_STATE_EXPIRED",
      subscriptionStatus: "expired",
      isSubscribed: false,
      willCancelAtExpiry: false,
      isExpired: true,
      isOnHold: false,
      isPaused: false,
      isInGracePeriod: false,
      isPending: false,
    };
  }

  const subscribedFallback = Boolean(isSubscribedFlag) && !isExpiredByTime;
  return {
    subscriptionState: state || "SUBSCRIPTION_STATE_UNSPECIFIED",
    subscriptionStatus: subscribedFallback ? "active" : "inactive",
    isSubscribed: subscribedFallback,
    willCancelAtExpiry: false,
    isExpired: !subscribedFallback,
    isOnHold: false,
    isPaused: false,
    isInGracePeriod: false,
    isPending: false,
  };
}

export function formatUserSubscriptionRow(row, { includePurchaseToken = false } = {}) {
  if (!row) return null;
  const derived = deriveSubscriptionLifecycleStatus({
    subscriptionState: row.subscription_state,
    isSubscribedFlag: Boolean(Number(row.is_subscribed ?? 0)),
    expiryTime: row.expiry_time || null,
  });
  const ack = normalizeAcknowledgementState(row.acknowledgement_state);
  const token = row.purchase_token ? String(row.purchase_token).trim() : null;
  const meta = safeParseJsonObject(row.meta_json, {});
  const isFromRtdn = row.source === "rtdn" || Boolean(meta.rtdnProcessed);
  return {
    id: Number(row.id ?? 0),
    userKey: String(row.user_key || ""),
    sku: row.sku || null,
    basePlanId: row.base_plan_id || null,
    offerId: row.offer_id || null,
    orderId: row.order_id || null,
    quotaKey: String(row.quota_key || "default"),
    subscriptionState: derived.subscriptionState,
    subscriptionStatus: derived.subscriptionStatus,
    isSubscribed: derived.isSubscribed,
    willCancelAtExpiry: derived.willCancelAtExpiry,
    isExpired: derived.isExpired,
    isOnHold: derived.isOnHold,
    isPaused: derived.isPaused,
    isInGracePeriod: derived.isInGracePeriod,
    isPending: derived.isPending,
    autoRenewEnabled: Boolean(Number(row.auto_renew_enabled ?? 0)),
    isPrepaid: Boolean(Number(row.is_prepaid ?? 0)),
    acknowledgementState: ack.raw,
    isAcknowledged: ack.isAcknowledged,
    startTime: row.start_time || null,
    expiryTime: row.expiry_time || null,
    canceledAt: row.canceled_at || null,
    source: row.source || null,
    isFromRtdn,
    rtdnProcessed: isFromRtdn,
    rtdnSource: meta.rtdnSource || (row.source === "rtdn" ? "webhook" : null),
    rtdnAt: meta.rtdnAt || row.updated_at || null,
    ...(includePurchaseToken && token ? { purchaseToken: token } : {}),
    purchaseTokenMasked: maskPurchaseToken(token),
    meta,
    lastSyncedAt: row.last_synced_at || null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

export async function getUserSubscriptionByTokenInDb(db, purchaseToken) {
  await ensureQuestionsSchema(db);
  const cleanToken = String(purchaseToken ?? "").trim();
  if (!cleanToken) return null;
  return await db
    .prepare("SELECT * FROM user_subscriptions WHERE purchase_token = ?1 LIMIT 1")
    .bind(cleanToken)
    .first();
}

export async function upsertUserSubscriptionInDb(
  db,
  {
    userKey,
    purchaseToken,
    sku = null,
    basePlanId = null,
    offerId = null,
    orderId = null,
    quotaKey = "default",
    subscriptionState = "SUBSCRIPTION_STATE_UNSPECIFIED",
    isSubscribed = false,
    autoRenewEnabled = false,
    isPrepaid = false,
    acknowledgementState = null,
    startTime = null,
    expiryTime = null,
    canceledAt = null,
    source = "client_purchase",
    meta = {},
  } = {}
) {
  await ensureQuestionsSchema(db);
  const cleanUser = String(userKey ?? "").trim();
  const cleanToken = String(purchaseToken ?? "").trim();
  if (!cleanUser || !cleanToken) return null;

  const existingRow = await db
    .prepare("SELECT * FROM user_subscriptions WHERE purchase_token = ?1 LIMIT 1")
    .bind(cleanToken)
    .first();

  const previousFormatted = existingRow
    ? formatUserSubscriptionRow(existingRow, { includePurchaseToken: false })
    : null;

  const cleanQuotaKey = normalizeQuotaKey(quotaKey) || "default";
  const normalizedSku = sku ? String(sku).trim() : null;
  const normalizedBasePlanId = basePlanId ? String(basePlanId).trim() : null;
  const normalizedOfferId = offerId ? String(offerId).trim() : null;
  const normalizedOrderId = orderId ? String(orderId).trim() : null;
  const normalizedStart = normalizeSubscriptionIsoTimestamp(startTime);
  const normalizedExpiry = normalizeSubscriptionIsoTimestamp(expiryTime);
  const normalizedAck =
    acknowledgementState !== null && acknowledgementState !== undefined
      ? String(acknowledgementState)
      : null;

  const derived = deriveSubscriptionLifecycleStatus({
    subscriptionState,
    isSubscribedFlag: Boolean(isSubscribed),
    expiryTime: normalizedExpiry,
  });

  const nextCanceledAt =
    normalizeSubscriptionIsoTimestamp(canceledAt) ||
    existingRow?.canceled_at ||
    (!derived.isSubscribed || derived.willCancelAtExpiry ? new Date().toISOString() : null);
  const resolvedCanceledAt =
    derived.subscriptionState === "SUBSCRIPTION_STATE_ACTIVE" && !derived.willCancelAtExpiry
      ? null
      : nextCanceledAt;

  const prevMeta = safeParseJsonObject(existingRow?.meta_json, {});
  const nextMeta = {
    ...prevMeta,
    ...(meta && typeof meta === "object" ? meta : {}),
    lastSyncedAt: new Date().toISOString(),
  };

  await db
    .prepare(
      `INSERT INTO user_subscriptions (
         user_key, purchase_token, sku, base_plan_id, offer_id, order_id, quota_key,
         subscription_state, is_subscribed, auto_renew_enabled, is_prepaid,
         acknowledgement_state, start_time, expiry_time, canceled_at,
         source, meta_json, last_synced_at, created_at, updated_at
       ) VALUES (
         ?1, ?2, ?3, ?4, ?5, ?6, ?7,
         ?8, ?9, ?10, ?11,
         ?12, ?13, ?14, ?15,
         ?16, ?17, datetime('now'), datetime('now'), datetime('now')
       )
       ON CONFLICT(purchase_token) DO UPDATE SET
         sku = COALESCE(excluded.sku, user_subscriptions.sku),
         base_plan_id = COALESCE(excluded.base_plan_id, user_subscriptions.base_plan_id),
         offer_id = COALESCE(excluded.offer_id, user_subscriptions.offer_id),
         order_id = COALESCE(excluded.order_id, user_subscriptions.order_id),
         quota_key = COALESCE(NULLIF(excluded.quota_key, ''), user_subscriptions.quota_key),
         subscription_state = excluded.subscription_state,
         is_subscribed = excluded.is_subscribed,
         auto_renew_enabled = excluded.auto_renew_enabled,
         is_prepaid = excluded.is_prepaid,
         acknowledgement_state = COALESCE(excluded.acknowledgement_state, user_subscriptions.acknowledgement_state),
         start_time = COALESCE(excluded.start_time, user_subscriptions.start_time),
         expiry_time = COALESCE(excluded.expiry_time, user_subscriptions.expiry_time),
         canceled_at = excluded.canceled_at,
         source = excluded.source,
         meta_json = excluded.meta_json,
         last_synced_at = datetime('now'),
         updated_at = datetime('now')`
    )
    .bind(
      cleanUser,
      cleanToken,
      normalizedSku,
      normalizedBasePlanId,
      normalizedOfferId,
      normalizedOrderId,
      cleanQuotaKey,
      derived.subscriptionState,
      derived.isSubscribed ? 1 : 0,
      autoRenewEnabled ? 1 : 0,
      isPrepaid ? 1 : 0,
      normalizedAck,
      normalizedStart,
      normalizedExpiry,
      resolvedCanceledAt,
      String(source || "client_purchase").slice(0, 120),
      JSON.stringify(nextMeta)
    )
    .run();

  const savedRaw = await db
    .prepare("SELECT * FROM user_subscriptions WHERE purchase_token = ?1 LIMIT 1")
    .bind(cleanToken)
    .first();
  const savedFormatted = formatUserSubscriptionRow(savedRaw, { includePurchaseToken: false });

  const changeReasons = [];
  if (!previousFormatted) {
    changeReasons.push("new_subscription");
  } else {
    if (previousFormatted.isSubscribed !== savedFormatted.isSubscribed) {
      changeReasons.push(savedFormatted.isSubscribed ? "activated" : "deactivated");
    }
    if (previousFormatted.subscriptionState !== savedFormatted.subscriptionState) {
      changeReasons.push("state_changed");
    }
    if (previousFormatted.autoRenewEnabled !== savedFormatted.autoRenewEnabled) {
      changeReasons.push(savedFormatted.autoRenewEnabled ? "auto_renew_enabled" : "auto_renew_disabled");
    }
    if ((previousFormatted.expiryTime || null) !== (savedFormatted.expiryTime || null)) {
      changeReasons.push("expiry_changed");
    }
    if (
      (previousFormatted.sku || null) !== (savedFormatted.sku || null) ||
      (previousFormatted.basePlanId || null) !== (savedFormatted.basePlanId || null)
    ) {
      changeReasons.push("plan_changed");
    }
  }

  let changeType = "unchanged";
  if (!previousFormatted) {
    changeType = savedFormatted.isSubscribed ? "created_active" : "created_inactive";
  } else if (!previousFormatted.isSubscribed && savedFormatted.isSubscribed) {
    changeType = "activated";
  } else if (previousFormatted.isSubscribed && !savedFormatted.isSubscribed) {
    changeType = "deactivated";
  } else if (
    previousFormatted.expiryTime &&
    savedFormatted.expiryTime &&
    Date.parse(savedFormatted.expiryTime) > Date.parse(previousFormatted.expiryTime)
  ) {
    changeType = "renewed";
  } else if (previousFormatted.autoRenewEnabled !== savedFormatted.autoRenewEnabled) {
    changeType = savedFormatted.autoRenewEnabled ? "auto_renew_resumed" : "auto_renew_canceled";
  } else if (changeReasons.length > 0) {
    changeType = "updated";
  }

  return {
    previousRow: previousFormatted,
    savedRow: savedFormatted,
    rawRow: savedRaw,
    changed: changeReasons.length > 0,
    changeType,
    changeReasons,
  };
}

export async function listUserSubscriptionsFromDb(
  db,
  { userKey, includePurchaseToken = false, quotaKey = null } = {}
) {
  await ensureQuestionsSchema(db);
  const cleanUser = String(userKey ?? "").trim();
  if (!cleanUser) {
    return {
      isSubscribed: false,
      subscriptionStatus: "none",
      activeSubscription: null,
      activeSubscriptions: [],
      subscriptions: [],
      lastSyncedAt: null,
    };
  }

  const cleanQuotaKey = quotaKey ? normalizeQuotaKey(quotaKey) : null;
  const res = cleanQuotaKey
    ? await db
        .prepare(
          `SELECT * FROM user_subscriptions
           WHERE user_key = ?1 AND quota_key = ?2
           ORDER BY is_subscribed DESC, updated_at DESC, id DESC`
        )
        .bind(cleanUser, cleanQuotaKey)
        .all()
    : await db
        .prepare(
          `SELECT * FROM user_subscriptions
           WHERE user_key = ?1
           ORDER BY is_subscribed DESC, updated_at DESC, id DESC`
        )
        .bind(cleanUser)
        .all();

  const subscriptions = (res?.results || [])
    .map((row) => formatUserSubscriptionRow(row, { includePurchaseToken }))
    .filter(Boolean);

  const activeSubscriptions = subscriptions
    .filter((sub) => sub.isSubscribed)
    .sort((a, b) => {
      const aExp = a.expiryTime ? Date.parse(a.expiryTime) : Number.MAX_SAFE_INTEGER;
      const bExp = b.expiryTime ? Date.parse(b.expiryTime) : Number.MAX_SAFE_INTEGER;
      return bExp - aExp;
    });

  const activeSubscription = activeSubscriptions[0] || null;
  const subscriptionStatus = activeSubscription
    ? activeSubscription.subscriptionStatus
    : subscriptions.length > 0
      ? subscriptions[0].subscriptionStatus
      : "none";

  const latestSyncedMs = subscriptions.reduce((maxMs, sub) => {
    const ms = sub.lastSyncedAt ? Date.parse(sub.lastSyncedAt) : NaN;
    return !Number.isNaN(ms) && ms > maxMs ? ms : maxMs;
  }, 0);

  return {
    isSubscribed: activeSubscriptions.length > 0,
    subscriptionStatus,
    activeSubscription,
    activeSubscriptions,
    subscriptions,
    lastSyncedAt: latestSyncedMs > 0 ? new Date(latestSyncedMs).toISOString() : null,
  };
}

export async function syncUserQuotaForSubscriptionChangeInDb(
  db,
  {
    userKey,
    quotaKey = "default",
    isEntitled = false,
    expiryTime = null,
    grantType = "rtdn",
    unlimitedDays = 0,
    grantCount = 0,
    sku = null,
    productType = "subscription",
    purchaseToken = null,
    orderId = null,
    verificationStatus = "verified",
    reason = "subscription_sync",
    meta = {},
  } = {}
) {
  await ensureQuestionsSchema(db);
  const cleanUser = String(userKey ?? "").trim();
  const cleanKey = normalizeQuotaKey(quotaKey) || "default";
  const cleanToken = purchaseToken ? String(purchaseToken).trim() : null;
  if (!cleanUser) {
    return { action: "skipped", updated: false, quota: null };
  }

  const normalizedGrantType = VALID_GRANT_TYPES.has(String(grantType || ""))
    ? String(grantType)
    : "rtdn";
  const normalizedExpiry = normalizeSubscriptionIsoTimestamp(expiryTime);

  const subSummary = await listUserSubscriptionsFromDb(db, {
    userKey: cleanUser,
    quotaKey: cleanKey,
    includePurchaseToken: false,
  });

  if (isEntitled) {
    let existingGrant = null;
    if (cleanToken) {
      existingGrant = await db
        .prepare("SELECT * FROM user_usage_quota_logs WHERE purchase_token = ?1 LIMIT 1")
        .bind(cleanToken)
        .first();
      if (existingGrant && String(existingGrant.user_key) !== cleanUser) {
        const err = new Error("이미 다른 계정에서 사용된 결제 토큰입니다.");
        err.status = 409;
        err.code = "PURCHASE_TOKEN_ALREADY_USED";
        throw err;
      }
    }

    if (!existingGrant) {
      const grantRes = await grantUserUsageQuotaInDb(db, {
        userKey: cleanUser,
        quotaKey: cleanKey,
        grantType: normalizedGrantType,
        grantCount,
        unlimitedDays: Math.max(1, Math.floor(Number(unlimitedDays) || 30)),
        sku,
        productType,
        purchaseToken: cleanToken,
        orderId,
        idempotencyKey: cleanToken ? `sub:${cleanToken}` : null,
        verificationStatus,
        reason,
        meta,
        expiresAtOverride: normalizedExpiry,
      });
      return {
        action: grantRes.alreadyProcessed ? "already_granted" : "granted",
        updated: !grantRes.alreadyProcessed,
        quota: grantRes.quota,
        grantResult: grantRes,
      };
    }

    if (isUnlimitedGrantType(normalizedGrantType)) {
      await db
        .prepare(
          `INSERT OR IGNORE INTO user_usage_quotas (
             user_key, quota_key, remaining_count, total_granted_count, total_consumed_count, is_unlimited, updated_at
           ) VALUES (?1, ?2, 0, 0, 0, 0, datetime('now'))`
        )
        .bind(cleanUser, cleanKey)
        .run();

      const currentQuotaRow = await db
        .prepare("SELECT * FROM user_usage_quotas WHERE user_key = ?1 AND quota_key = ?2 LIMIT 1")
        .bind(cleanUser, cleanKey)
        .first();

      let targetExpiresAt = null;
      if (normalizedGrantType !== "unlimited_forever" && normalizedGrantType !== "rtdn") {
        const candidateMs = [];
        if (normalizedExpiry) {
          const ms = Date.parse(normalizedExpiry);
          if (!Number.isNaN(ms)) candidateMs.push(ms);
        }
        for (const sub of subSummary.activeSubscriptions) {
          if (sub.expiryTime) {
            const ms = Date.parse(sub.expiryTime);
            if (!Number.isNaN(ms)) candidateMs.push(ms);
          }
        }
        if (candidateMs.length > 0) {
          targetExpiresAt = new Date(Math.max(...candidateMs)).toISOString();
        } else {
          targetExpiresAt = currentQuotaRow?.unlimited_expires_at || null;
        }
      }

      const prevUnlimited = Number(currentQuotaRow?.is_unlimited ?? 0) === 1;
      const prevExpires = normalizeSubscriptionIsoTimestamp(currentQuotaRow?.unlimited_expires_at);
      const needsUpdate = !prevUnlimited || prevExpires !== targetExpiresAt;

      if (needsUpdate) {
        await db
          .prepare(
            `UPDATE user_usage_quotas
             SET is_unlimited = 1,
                 unlimited_expires_at = ?3,
                 updated_at = datetime('now')
             WHERE user_key = ?1 AND quota_key = ?2`
          )
          .bind(cleanUser, cleanKey, targetExpiresAt)
          .run();
      }

      const { quotas } = await getUserUsageQuotaFromDb(db, cleanUser, {
        quotaKey: cleanKey,
        skipInitialGrant: true,
      });
      return {
        action: !prevUnlimited ? "restored" : prevExpires !== targetExpiresAt ? "extended" : "unchanged",
        updated: needsUpdate,
        quota: quotas[0] || null,
      };
    }

    const { quotas } = await getUserUsageQuotaFromDb(db, cleanUser, {
      quotaKey: cleanKey,
      skipInitialGrant: true,
    });
    return { action: "unchanged", updated: false, quota: quotas[0] || null };
  }

  // Subscription is not entitled -> keep unlimited only if another active sub or non-sub unlimited grant exists
  const otherActiveSub = subSummary.activeSubscriptions.find((s) => s.isSubscribed) || null;
  if (otherActiveSub) {
    const nextExpiry = otherActiveSub.expiryTime || null;
    await db
      .prepare(
        `UPDATE user_usage_quotas
         SET is_unlimited = 1,
             unlimited_expires_at = ?3,
             updated_at = datetime('now')
         WHERE user_key = ?1 AND quota_key = ?2`
      )
      .bind(cleanUser, cleanKey, nextExpiry)
      .run();
    const { quotas } = await getUserUsageQuotaFromDb(db, cleanUser, {
      quotaKey: cleanKey,
      skipInitialGrant: true,
    });
    return { action: "kept_by_other", updated: true, quota: quotas[0] || null };
  }

  const grantsRes = await db
    .prepare(
      `SELECT id, product_type, verification_status, meta_json
       FROM user_usage_quota_logs
       WHERE user_key = ?1 AND quota_key = ?2 AND action = 'grant'`
    )
    .bind(cleanUser, cleanKey)
    .all();

  const hasNonSubUnlimitedGrant = (grantsRes?.results || []).some((g) => {
    if (String(g?.product_type || "").toLowerCase() === "subscription") return false;
    if (String(g?.verification_status || "") === "refunded") return false;
    const m = safeParseJsonObject(g?.meta_json, {});
    if (m?.refundedAt) return false;
    return isUnlimitedGrantType(m?.grantType);
  });

  if (!hasNonSubUnlimitedGrant) {
    const currentQuotaRow = await db
      .prepare("SELECT * FROM user_usage_quotas WHERE user_key = ?1 AND quota_key = ?2 LIMIT 1")
      .bind(cleanUser, cleanKey)
      .first();
    if (currentQuotaRow && (Number(currentQuotaRow.is_unlimited ?? 0) === 1 || currentQuotaRow.unlimited_expires_at)) {
      await db
        .prepare(
          `UPDATE user_usage_quotas
           SET is_unlimited = 0,
               unlimited_expires_at = NULL,
               updated_at = datetime('now')
           WHERE user_key = ?1 AND quota_key = ?2`
        )
        .bind(cleanUser, cleanKey)
        .run();
      const { quotas } = await getUserUsageQuotaFromDb(db, cleanUser, {
        quotaKey: cleanKey,
        skipInitialGrant: true,
      });
      return { action: "revoked", updated: true, quota: quotas[0] || null };
    }
  }

  const { quotas } = await getUserUsageQuotaFromDb(db, cleanUser, {
    quotaKey: cleanKey,
    skipInitialGrant: true,
  });
  return { action: "unchanged", updated: false, quota: quotas[0] || null };
}





