import { GoogleGenAI } from "@google/genai";
import { API_VERSION, getOpenApiSpec } from "./openapi.js";
import { renderDocsHtml } from "./docsPage.js";
import {
  deleteSupabaseAuthUser,
  getSupabaseUserLastActiveMs,
  isAdminSub,
  isStrictSupabaseAnonymousUser,
  listSupabaseAuthUsersPage,
  resolveRequestAuth,
} from "./auth.js";
import {
  DEFAULT_AI_MODEL,
  applyStatsToQuestions,
  deleteQuestionFromDb,
  ensureQuestionsSchema,
  filterUserKeysWithRecentD1Activity,
  getAdModeConfigFromDb,
  getAiAutoConfigFromDb,
  getAnonymousCleanupAutoConfigFromDb,
  getCategoryLabel,
  getCommentsForQuestionFromDb,
  getExistingGlossaryIdsSubsetFromDb,
  getExistingQuestionIdsSubsetFromDb,
  getGlossaryTermsSinceVersionFromDb,
  getGlossaryTermsUpdatedSinceFromDb,
  getKstDayOfYear,
  getQuestionByIdFromDb,
  getQuestionCommentFlagsFromDb,
  getQuestionsFromDb,
  getQuestionsMissingStudyInfoFromDb,
  getQuestionsSchemaStatus,
  getQuestionsSinceVersionFromDb,
  getQuestionsUpdatedSinceFromDb,
  getQuestionsWithStatsFromDb,
  getSubmissionAggregatesFromDb,
  getStudyInfoAutoConfigFromDb,
  getStudyInfoStatsFromDb,
  gradeQuizSetInDb,
  insertQuestionToDb,
  normalizeAiModel,
  normalizeCategoryValue,
  normalizeGlossaryTermKey,
  normalizeQuestionCategory,
  recordAiAutoRunResultInDb,
  recordAnonymousCleanupAutoRunResultInDb,
  recordStudyInfoAutoRunResultInDb,
  resetQuestionsInDb,
  saveQuestionFeedbackToDb,
  seedQuestionsToDb,
  setQuestionFavoriteInDb,
  shuffleQuestionsAnswersInDb,
  submitSingleQuizAnswerInDb,
  tryAcquireAiAutoRunLock,
  tryAcquireAnonymousCleanupAutoRunLock,
  tryAcquireStudyInfoAutoRunLock,
  updateAdModeConfigInDb,
  updateAiAutoConfigInDb,
  updateAnonymousCleanupAutoConfigInDb,
  updateQuestionStudyInfoBatchInDb,
  updateStudyInfoAutoConfigInDb,
  FCM_TOPICS,
  RANK_RULES,
  RANK_TIERS,
  SUPPORTED_AI_MODELS,
  addCommentToDb,
  checkNicknameAvailabilityInDb,
  deactivateFcmTokensInDb,
  deleteAppVersionFromDb,
  deleteCommentFromDb,
  deleteGlossaryTermFromDb,
  deleteUserFcmTokensFromDb,
  deleteWrongSubmissionsForQuestionsFromDb,
  extractAndRegisterGlossaryTermsFromAllQuestionsInDb,
  extractGlossaryTermsFromQuestion,
  getCommentReplyPushTargetInDb,
  getDailyReminderPushCandidatesFromDb,
  getFcmTopicByCode,
  getKstDateAndHourInfo,
  getLatestAppVersionFromDb,
  listAppVersionsFromDb,
  recordDailyReminderSentInDb,
  registerAppVersionInDb,
  updateAppVersionInDb,
  getGlossaryAutoConfigFromDb,
  getGlossaryAutoStatsFromDb,
  getGlossaryTermFromDb,
  getGlossaryTermsMissingDescriptionFromDb,
  getQuizDaysProgressFromDb,
  getRankLeaderboardFromDb,
  getUserAdModeFromDb,
  getUserFavoritesFromDb,
  getUserCategoryHitMissFromDb,
  getUserNotificationSettingsFromDb,
  getUserRankFromDb,
  getUserSolvedMapFromDb,
  getUserTopicHitMissFromDb,
  getUserLatestSelectionsFromDb,
  getUserSelectionsForDayFromDb,
  getUserSubmissionsFromDb,
  incrementGlossaryLookupCountInDb,
  listGlossaryTermsFromDb,
  mergeGuestUserDataInDb,
  recordCommentRankPointsInDb,
  recordGlossaryAutoRunResultInDb,
  recordRankActivityInDb,
  registerGlossaryTermNamesInDb,
  deleteUserInDb,
  resetUserActivityInDb,
  resetUserSubmissionsInDb,
  selectQuestionsForRankTier,
  syncUserProfileAndResolveNicknameInDb,
  tryAcquireGlossaryAutoRunLock,
  updateGlossaryAutoConfigInDb,
  updateQuestionInDb,
  updateUserAdModeInDb,
  updateUserNicknameInDb,
  upsertGlossaryTermToDb,
  upsertUserNotificationSettingsAndTokenInDb,
  validateGlossaryTermInput,
  upsertPlayTesterRegistrationInDb,
  listPlayTesterRegistrationsFromDb,
} from "./db.js";
import {
  buildCommentReplyPushPayload,
  buildTodayQuestionReminderPushPayload,
  isFcmConfigured,
  sendFcmNotificationToTokens,
} from "./fcm.js";
import {
  addMemberToGoogleGroup,
  getPlayTestersConfigStatus,
  getPlayTrackTesterGroups,
  listGoogleGroupMembers,
  normalizeTesterEmail,
  removeMemberFromGoogleGroup,
  updatePlayTrackTesterGroups,
} from "./playTesters.js";
import {
  acknowledgeGooglePlayPurchase,
  buildPublicUsageLimitFromRule,
  consumeGooglePlayProductPurchase,
  formatAdminIapProduct,
  formatPublicIapProduct,
  getIapConfigStatus,
  getIapLastSyncedAt,
  getIapMemoryCache,
  initializeIapProductsCache,
  isIapMemoryCacheLoaded,
  isPurchaseCanceled,
  isPurchaseCompleted,
  isPurchasePending,
  normalizePurchaseState,
  refundGooglePlayPurchase,
  reloadIapMemoryCacheFromDb,
  syncIapProductsFromGoogle,
  verifyGooglePlayPurchase,
} from "./iap.js";
import {
  buildIapCatalogKeyIndex,
  claimAndClawbackUserPurchaseRefundInDb,
  consumeUserUsageQuotaInDb,
  deleteIapProductRuleFromDb,
  deletePendingIapPurchaseByTokenInDb,
  deleteIapPurchaseByTokenInDb,
  deletePurchaseHistoryLogsFromDb,
  finalizeUserPurchaseRefundInDb,
  findGrantedPurchasesByTokensFromDb,
  findUserIapPurchaseForRefundFromDb,
  getIapPurchaseByTokenInDb,
  getIapPurchaseByTokenOrOrderIdInDb,
  getUserPurchaseRefundEligibilityFromDb,
  getUserSubscriptionByTokenInDb,
  getUserUsageQuotaFromDb,
  grantUserUsageQuotaInDb,
  listAdminPurchaseHistoryFromDb,
  listIapProductRulesFromDb,
  listIapProductsFromDb,
  listUnconsumedPurchasesFromDb,
  listUserIapPurchasesFromDb,
  listUserSubscriptionsFromDb,
  maskPurchaseToken,
  normalizeAcknowledgementState,
  normalizeConsumptionState,
  normalizeIapSyncSource,
  normalizeQuotaKey,
  resolveAdminPurchaseTargetsFromDb,
  resolveEffectiveIapProductRuleFromDb,
  resolveMinInitialQuotaCountFromDb,
  rollbackUserPurchaseRefundClaimInDb,
  syncUserQuotaForSubscriptionChangeInDb,
  updatePendingIapPurchaseInDb,
  updatePurchaseLogMetaInDb,
  upsertIapProductRuleInDb,
  upsertPendingIapPurchaseInDb,
  upsertIapPurchaseInDb,
  upsertUserSubscriptionInDb,
} from "./db.js";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Admin-Token, X-User-Key, If-None-Match",
  "Access-Control-Expose-Headers": "ETag",
};

const BANK_TITLE = "365 퀴즈 · 주택 경매 권리분석 문제은행";
const BANK_MODE = "365-day-cyclic-bank";

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

function notModifiedResponse(etag, extraHeaders = {}) {
  return new Response(null, {
    status: 304,
    headers: {
      ...CORS_HEADERS,
      ...(etag ? { ETag: etag } : {}),
      ...extraHeaders,
    },
  });
}

function buildStrongEtag(seed) {
  const str = String(seed ?? "");
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((h1 >>> 1) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const part2 = (h2 >>> 0).toString(16).padStart(8, "0");
  return `"${part1}${part2}"`;
}

function normalizeEtagValue(raw) {
  return String(raw ?? "")
    .trim()
    .replace(/^W\//i, "");
}

function matchesIfNoneMatch(request, etag) {
  if (!request || !etag) return false;
  const header = request.headers.get("If-None-Match");
  if (!header) return false;
  const target = normalizeEtagValue(etag);
  return header.split(",").some((token) => {
    const candidate = token.trim();
    if (!candidate) return false;
    if (candidate === "*") return true;
    return normalizeEtagValue(candidate) === target;
  });
}

export function resolveKvBinding(env) {
  if (!env || typeof env !== "object") return { kv: null, bindingName: null };
  const specifiedName = String(env.KV_BINDING_NAME || env.KV_NAME || "").trim();
  if (specifiedName && env[specifiedName] && typeof env[specifiedName].put === "function") {
    return { kv: env[specifiedName], bindingName: specifiedName };
  }
  const commonNames = [
    "CACHE_KV",
    "KV",
    "CACHE",
    "KV_STORE",
    "BUNDLE_KV",
    "DB_CACHE",
    "QUIZ_KV",
    "AUCTION_KV",
  ];
  for (const name of commonNames) {
    if (env[name] && typeof env[name].put === "function") {
      return { kv: env[name], bindingName: name };
    }
  }
  for (const [key, val] of Object.entries(env)) {
    if (
      val &&
      typeof val === "object" &&
      typeof val.put === "function" &&
      typeof val.get === "function"
    ) {
      return { kv: val, bindingName: key };
    }
  }
  return { kv: null, bindingName: null };
}

const META_MEMORY_TTL_MS = 60 * 1000;
const QUESTIONS_BUNDLE_MEMORY_TTL_MS = 60 * 1000;
const GLOSSARY_BUNDLE_MEMORY_TTL_MS = 60 * 1000;
const AUTO_CONFIGS_MEMORY_TTL_MS = 5 * 60 * 1000;
const AD_MODE_MEMORY_TTL_MS = 5 * 60 * 1000;
const USER_AD_MODE_CACHE_MAX = 1000;
const QUESTION_COMMENT_FLAG_TTL_MS = 5 * 60 * 1000;
const QUESTION_COMMENT_FLAG_CACHE_MAX = 5000;
const DELETED_LOG_MAX_ENTRIES = 500;
const DELETED_LOG_RETENTION_MS = 90 * 24 * 60 * 60 * 1000;
let cachedMetaSnapshot = null;
let cachedQuestionsBundleSnapshot = null;
let cachedGlossaryBundleSnapshot = null;
let cachedAutoConfigsSnapshot = null;
let cachedAdModeSnapshot = null;
let cachedUserAdModeMap = new Map();
let cachedUserAdModeDb = null;
let cachedQuestionCommentFlagMap = new Map();
let cachedQuestionCommentFlagDb = null;
let invalidatedCommentQuestionIds = new Set();
let invalidatedAllCommentFlags = false;
let commentCacheEpoch = 0;
let startupKvSyncHandled = false;
let startupKvSyncPromise = null;
let startupKvSyncDb = null;

export function isStartSyncToKvEnabled(env) {
  const raw = String(env?.IS_START_SYNC_TO_KV ?? "").trim().toLowerCase();
  return raw === "true" || raw === "1" || raw === "yes" || raw === "on";
}

export function isAnonymousCleanupBatchEnabled(env) {
  const raw = String(
    env?.IS_ANONYMOUS_CLEANUP_ENABLED ?? env?.ANONYMOUS_CLEANUP_ENABLED ?? ""
  )
    .trim()
    .toLowerCase();
  return raw === "true" || raw === "1" || raw === "yes" || raw === "on";
}

function formatUtcSqliteDateTime(ms = Date.now()) {
  const safeMs = Number.isFinite(ms) ? ms : Date.now();
  return new Date(safeMs).toISOString().slice(0, 19).replace("T", " ");
}

function getMaxItemVersionNo(items) {
  if (!Array.isArray(items) || items.length === 0) return 0;
  let maxVer = 0;
  for (const item of items) {
    const v = Number(item?.versionNo ?? item?.version_no ?? 0);
    if (Number.isInteger(v) && v > maxVer) {
      maxVer = v;
    }
  }
  return maxVer;
}

function parseSyncedVersionNo(rawVal) {
  if (rawVal === undefined || rawVal === null || String(rawVal).trim() === "") {
    return null;
  }
  const n = Number(rawVal);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

function resetQuestionCommentFlagCacheIfDbChanged(db) {
  if (db && cachedQuestionCommentFlagDb !== db) {
    cachedQuestionCommentFlagMap.clear();
    invalidatedCommentQuestionIds.clear();
    invalidatedAllCommentFlags = false;
    cachedQuestionCommentFlagDb = db;
  }
}

function setQuestionCommentFlagCacheEntry(db, questionId, isComment, nowMs = Date.now()) {
  const qId = String(questionId ?? "").trim();
  if (!qId || !db) return;
  resetQuestionCommentFlagCacheIfDbChanged(db);
  if (cachedQuestionCommentFlagMap.has(qId)) {
    cachedQuestionCommentFlagMap.delete(qId);
  } else if (cachedQuestionCommentFlagMap.size >= QUESTION_COMMENT_FLAG_CACHE_MAX) {
    const oldestKey = cachedQuestionCommentFlagMap.keys().next().value;
    if (oldestKey !== undefined) {
      cachedQuestionCommentFlagMap.delete(oldestKey);
    }
  }
  cachedQuestionCommentFlagMap.set(qId, {
    isComment: Boolean(isComment),
    cachedAtMs: nowMs,
  });
}

function primeQuestionCommentFlagsCache(
  db,
  questions,
  nowMs = Date.now(),
  { clearInvalidated = true } = {}
) {
  if (!db || !Array.isArray(questions) || questions.length === 0) return;
  resetQuestionCommentFlagCacheIfDbChanged(db);
  for (const q of questions) {
    if (!q || typeof q !== "object") continue;
    const qId = String(q.id ?? "").trim();
    if (!qId || typeof q.isComment !== "boolean") continue;
    if (clearInvalidated) {
      invalidatedCommentQuestionIds.delete(qId);
    } else if (invalidatedAllCommentFlags || invalidatedCommentQuestionIds.has(qId)) {
      continue;
    }
    setQuestionCommentFlagCacheEntry(db, qId, q.isComment, nowMs);
  }
}

export function invalidateQuestionCommentCache(questionIdOrIds = null) {
  commentCacheEpoch += 1;
  if (questionIdOrIds === null || questionIdOrIds === undefined) {
    cachedQuestionCommentFlagMap.clear();
    invalidatedCommentQuestionIds.clear();
    invalidatedAllCommentFlags = true;
    if (Array.isArray(cachedQuestionsBundleSnapshot?.questions)) {
      for (const q of cachedQuestionsBundleSnapshot.questions) {
        if (q && typeof q === "object" && "isComment" in q) {
          delete q.isComment;
        }
      }
    }
    return;
  }

  const ids = Array.isArray(questionIdOrIds) ? questionIdOrIds : [questionIdOrIds];
  const targetSet = new Set(ids.map((id) => String(id ?? "").trim()).filter(Boolean));
  if (targetSet.size === 0) return;

  for (const qId of targetSet) {
    cachedQuestionCommentFlagMap.delete(qId);
    invalidatedCommentQuestionIds.add(qId);
  }

  if (Array.isArray(cachedQuestionsBundleSnapshot?.questions)) {
    for (const q of cachedQuestionsBundleSnapshot.questions) {
      if (q && typeof q === "object" && targetSet.has(String(q.id ?? "").trim())) {
        delete q.isComment;
      }
    }
  }
}

export async function attachQuestionCommentFlags(env, questions, { forceFresh = false } = {}) {
  const list = Array.isArray(questions) ? questions : [];
  if (list.length === 0) return list;

  const db = env?.DB || null;
  const nowMs = Date.now();
  if (db) {
    resetQuestionCommentFlagCacheIfDbChanged(db);
  }

  const resolvedFlags = new Map();
  const missingIds = [];
  const missingSeen = new Set();

  for (const q of list) {
    const qId = String(q?.id ?? "").trim();
    if (!qId) continue;

    const isInvalidated =
      forceFresh || invalidatedAllCommentFlags || invalidatedCommentQuestionIds.has(qId);

    if (!isInvalidated) {
      if (db) {
        const cached = cachedQuestionCommentFlagMap.get(qId);
        if (cached && nowMs - cached.cachedAtMs < QUESTION_COMMENT_FLAG_TTL_MS) {
          resolvedFlags.set(qId, cached.isComment);
          continue;
        }
      }
      if (typeof q.isComment === "boolean") {
        resolvedFlags.set(qId, q.isComment);
        if (db) {
          setQuestionCommentFlagCacheEntry(db, qId, q.isComment, nowMs);
        }
        continue;
      }
    }

    if (!missingSeen.has(qId)) {
      missingSeen.add(qId);
      missingIds.push(qId);
    }
  }

  if (missingIds.length > 0 && db) {
    const dbFlagMap = await getQuestionCommentFlagsFromDb(db, missingIds);
    const fetchedAtMs = Date.now();
    for (const qId of missingIds) {
      const flag = Boolean(dbFlagMap.get(qId));
      resolvedFlags.set(qId, flag);
      setQuestionCommentFlagCacheEntry(db, qId, flag, fetchedAtMs);
      invalidatedCommentQuestionIds.delete(qId);
    }
    if (Array.isArray(cachedQuestionsBundleSnapshot?.questions)) {
      for (const cachedQ of cachedQuestionsBundleSnapshot.questions) {
        const cId = String(cachedQ?.id ?? "").trim();
        if (cId && dbFlagMap.has(cId)) {
          cachedQ.isComment = Boolean(dbFlagMap.get(cId));
        }
      }
    }
  }

  return list.map((q) => {
    const qId = String(q?.id ?? "").trim();
    const isComment =
      qId && resolvedFlags.has(qId) ? Boolean(resolvedFlags.get(qId)) : Boolean(q?.isComment);
    return {
      ...q,
      isComment,
    };
  });
}

function invalidateCacheMetaMemory() {
  cachedMetaSnapshot = null;
  cachedQuestionsBundleSnapshot = null;
  cachedGlossaryBundleSnapshot = null;
  cachedAutoConfigsSnapshot = null;
  cachedAdModeSnapshot = null;
  cachedUserAdModeMap.clear();
  cachedUserAdModeDb = null;
  invalidateQuestionCommentCache();
  cachedQuestionCommentFlagDb = null;
}

async function getAdModeConfigCached(env, { forceFresh = false } = {}) {
  if (!env?.DB) {
    throw new Error("D1 바인딩(DB)이 연결되어 있지 않습니다.");
  }

  const nowMs = Date.now();
  if (
    !forceFresh &&
    cachedAdModeSnapshot &&
    cachedAdModeSnapshot.db === env.DB &&
    nowMs - cachedAdModeSnapshot.fetchedAtMs < AD_MODE_MEMORY_TTL_MS &&
    cachedAdModeSnapshot.config
  ) {
    return {
      config: cachedAdModeSnapshot.config,
      source: "memory",
    };
  }

  const config = await getAdModeConfigFromDb(env.DB);
  cachedAdModeSnapshot = {
    db: env.DB,
    config,
    fetchedAtMs: Date.now(),
  };

  return {
    config,
    source: "d1",
  };
}

function setAdModeConfigMemory(env, config) {
  if (!env?.DB || !config) return;
  cachedAdModeSnapshot = {
    db: env.DB,
    config,
    fetchedAtMs: Date.now(),
  };
}

async function getUserAdModeCached(env, userKey, { forceFresh = false } = {}) {
  const trimmedUser = String(userKey ?? "").trim();
  if (!env?.DB || !trimmedUser) {
    return {
      userKey: trimmedUser,
      adModeEnabled: false,
      exists: false,
      updatedAt: null,
      source: "memory",
    };
  }

  if (cachedUserAdModeDb !== env.DB) {
    cachedUserAdModeMap.clear();
    cachedUserAdModeDb = env.DB;
  }

  const nowMs = Date.now();
  if (!forceFresh) {
    const cached = cachedUserAdModeMap.get(trimmedUser);
    if (cached && nowMs - cached.fetchedAtMs < AD_MODE_MEMORY_TTL_MS) {
      return {
        ...cached.state,
        source: "memory",
      };
    }
  }

  const state = await getUserAdModeFromDb(env.DB, trimmedUser);
  setUserAdModeMemory(env, trimmedUser, state);
  return {
    ...state,
    source: "d1",
  };
}

function setUserAdModeMemory(env, userKey, state) {
  const trimmedUser = String(userKey ?? "").trim();
  if (!env?.DB || !trimmedUser || !state) return;
  if (cachedUserAdModeDb !== env.DB) {
    cachedUserAdModeMap.clear();
    cachedUserAdModeDb = env.DB;
  }
  if (cachedUserAdModeMap.size >= USER_AD_MODE_CACHE_MAX && !cachedUserAdModeMap.has(trimmedUser)) {
    const oldestKey = cachedUserAdModeMap.keys().next().value;
    if (oldestKey !== undefined) {
      cachedUserAdModeMap.delete(oldestKey);
    }
  }
  cachedUserAdModeMap.set(trimmedUser, {
    state,
    fetchedAtMs: Date.now(),
  });
}

function parseIsoOrSqliteMs(raw) {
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

async function checkPurchaseTokenOwnership(db, purchaseToken, userKey) {
  const cleanToken = String(purchaseToken ?? "").trim();
  const cleanUser = String(userKey ?? "").trim();
  if (!db || !cleanToken || !cleanUser) {
    return { conflict: false, ownerUserKey: null };
  }
  const [subRow, purchaseRow, grantMap] = await Promise.all([
    getUserSubscriptionByTokenInDb(db, cleanToken).catch(() => null),
    getIapPurchaseByTokenInDb(db, cleanToken).catch(() => null),
    findGrantedPurchasesByTokensFromDb(db, [cleanToken]).catch(() => new Map()),
  ]);
  const grantLog = grantMap.get(cleanToken) || null;
  if (grantLog && String(grantLog.user_key) !== cleanUser) {
    return { conflict: true, ownerUserKey: String(grantLog.user_key), source: "quota_log" };
  }
  if (subRow && String(subRow.user_key) !== cleanUser) {
    return { conflict: true, ownerUserKey: String(subRow.user_key), source: "user_subscriptions" };
  }
  if (
    purchaseRow &&
    String(purchaseRow.user_key) !== cleanUser &&
    (purchaseRow.status === "completed" || purchaseRow.product_type === "subscription")
  ) {
    return { conflict: true, ownerUserKey: String(purchaseRow.user_key), source: "iap_purchases" };
  }
  return { conflict: false, ownerUserKey: null };
}

async function syncVerifiedSubscriptionRecordAndQuota(
  env,
  {
    userKey,
    purchaseToken,
    verified,
    skuFallback = null,
    orderIdFallback = null,
    source = "client_sync",
    syncReason = null,
    quotaKeyOverride = null,
    ruleHint = null,
    syncQuota = true,
    extraMeta = {},
  } = {}
) {
  if (!env?.DB || !userKey || !purchaseToken || !verified) {
    return null;
  }
  const cleanSku = verified.sku || skuFallback || null;
  const cleanOptionId = verified.purchaseOptionId || verified.basePlanId || null;
  const rule =
    ruleHint ||
    (cleanSku || cleanOptionId
      ? await resolveEffectiveIapProductRuleFromDb(env.DB, cleanSku, {
          optionId: cleanOptionId,
          offerId: verified.offerId || null,
          productType: "subscription",
        }).catch(() => null)
      : null);

  const quotaKey = normalizeQuotaKey(quotaKeyOverride || rule?.quotaKey || "default") || "default";
  const isEntitled =
    typeof verified.isEntitled === "boolean"
      ? verified.isEntitled
      : Boolean(verified.isCompleted);

  const subUpsert = await upsertUserSubscriptionInDb(env.DB, {
    userKey,
    purchaseToken,
    sku: cleanSku,
    basePlanId: verified.basePlanId || null,
    offerId: verified.offerId || null,
    orderId: verified.orderId || orderIdFallback || null,
    quotaKey,
    subscriptionState:
      verified.subscriptionState ||
      (isEntitled ? "SUBSCRIPTION_STATE_ACTIVE" : "SUBSCRIPTION_STATE_EXPIRED"),
    isSubscribed: isEntitled,
    autoRenewEnabled: verified.autoRenewEnabled ?? false,
    isPrepaid: Boolean(verified.isPrepaid),
    acknowledgementState: verified.acknowledgementState ?? null,
    startTime: verified.startTime || null,
    expiryTime: verified.expiryTime || null,
    canceledAt: verified.willCancelAtExpiry || !isEntitled ? new Date().toISOString() : null,
    source,
    meta: {
      apiSource: verified.apiSource || "subscriptionsv2",
      offerTags: verified.offerTags || [],
      regionCode: verified.regionCode || null,
      testPurchase: Boolean(verified.testPurchase),
      willCancelAtExpiry: Boolean(verified.willCancelAtExpiry),
      canceledReason: verified.canceledReason || null,
      ...(syncReason ? { syncReason } : {}),
      ...(rule ? { ruleKey: rule.matchedKey || cleanSku, ruleSource: rule.ruleSource } : {}),
      ...extraMeta,
    },
  });

  let quotaSync = null;
  const ruleActive = !rule || (!rule.blockedByInactiveRule && rule.isActive !== false);
  if (syncQuota && (ruleActive || !isEntitled)) {
    quotaSync = await syncUserQuotaForSubscriptionChangeInDb(env.DB, {
      userKey,
      quotaKey,
      isEntitled,
      expiryTime: verified.expiryTime || null,
      grantType: rule?.grantType || "rtdn",
      unlimitedDays: rule?.unlimitedDays ?? 0,
      grantCount: rule?.grantCount ?? 0,
      sku: cleanSku,
      productType: "subscription",
      purchaseToken,
      orderId: verified.orderId || orderIdFallback || null,
      verificationStatus: verified.apiSource || "verified",
      reason: syncReason || `subscription_sync:${source}`,
      meta: {
        ruleSource: rule?.ruleSource || "subscription_rtdn_default",
        matchedKey: rule?.matchedKey || cleanSku,
        matchedBy: rule?.matchedBy || "productId",
        grantType: rule?.grantType || "rtdn",
        subscriptionState: verified.subscriptionState || null,
        expiryTime: verified.expiryTime || null,
        autoRenewEnabled: verified.autoRenewEnabled ?? null,
        basePlanId: verified.basePlanId || null,
        offerId: verified.offerId || null,
      },
    });
  }

  return {
    subUpsert,
    quotaSync,
    quotaKey,
    rule,
    isEntitled,
  };
}

export function filterAndSortQuestionsInMemory(questions, options = {}) {
  if (!Array.isArray(questions)) return [];
  const {
    category = null,
    search = "",
    topic = "",
    level = "",
    authorKey = "",
    sort = "no_asc",
    sinceUpdatedAt = null,
    since = null,
    modifiedAfter = null,
  } = options;

  let list = [...questions];

  if (category === "essential" || category === "practice" || category === "anyone") {
    list = list.filter((q) => normalizeQuestionCategory(q.category) === category);
  }

  const sinceParam = since || modifiedAfter || sinceUpdatedAt;
  const sinceMs = sinceParam ? parseIsoOrSqliteMs(sinceParam) : NaN;
  if (Number.isFinite(sinceMs)) {
    list = list.filter((q) => {
      const qMs = parseIsoOrSqliteMs(q.updatedAt || q.updated_at);
      return Number.isFinite(qMs) && qMs >= sinceMs;
    });
  }

  const trimmedSearch = String(search ?? "").trim().toLowerCase();
  if (trimmedSearch) {
    list = list.filter((q) => {
      const idMatch = String(q.id ?? "").toLowerCase().includes(trimmedSearch);
      const noMatch = String(q.no ?? "").includes(trimmedSearch);
      const qMatch = String(q.q ?? "").toLowerCase().includes(trimmedSearch);
      const topicMatch = String(q.topic ?? "").toLowerCase().includes(trimmedSearch);
      const explainMatch = String(q.explain ?? "").toLowerCase().includes(trimmedSearch);
      const authorMatch = String(q.authorKey ?? q.author_key ?? "").toLowerCase().includes(trimmedSearch);
      const optionsMatch = Array.isArray(q.options)
        ? q.options.some((opt) => String(opt ?? "").toLowerCase().includes(trimmedSearch))
        : String(q.options ?? "").toLowerCase().includes(trimmedSearch);
      return idMatch || noMatch || qMatch || topicMatch || explainMatch || authorMatch || optionsMatch;
    });
  }

  const trimmedTopic = String(topic ?? "").trim().toLowerCase();
  if (trimmedTopic) {
    list = list.filter((q) => String(q.topic ?? "").toLowerCase().includes(trimmedTopic));
  }

  const trimmedLevel = String(level ?? "").trim().toLowerCase();
  if (trimmedLevel) {
    list = list.filter((q) => String(q.level ?? "").trim().toLowerCase() === trimmedLevel);
  }

  const trimmedAuthorKey = String(authorKey ?? "").trim().toLowerCase();
  if (trimmedAuthorKey) {
    list = list.filter(
      (q) => String(q.authorKey ?? q.author_key ?? "").trim().toLowerCase() === trimmedAuthorKey
    );
  }

  const getDifficultyScore = (lvl) => {
    const raw = String(lvl ?? "").trim().toLowerCase();
    if (["하", "초", "초급", "입문", "쉬움", "easy", "low"].includes(raw)) return 1;
    if (["상", "고", "고급", "심화", "어려움", "hard", "high"].includes(raw)) return 3;
    return 2;
  };

  list.sort((a, b) => {
    if (sort === "no_desc") {
      return (
        Number(b.no ?? 0) - Number(a.no ?? 0) ||
        String(b.id ?? "").localeCompare(String(a.id ?? ""))
      );
    }
    if (sort === "newest") {
      const bMs = parseIsoOrSqliteMs(b.updatedAt || b.updated_at) || 0;
      const aMs = parseIsoOrSqliteMs(a.updatedAt || a.updated_at) || 0;
      return (
        bMs - aMs ||
        Number(b.no ?? 0) - Number(a.no ?? 0) ||
        String(b.id ?? "").localeCompare(String(a.id ?? ""))
      );
    }
    if (sort === "difficulty_asc" || sort === "difficulty_desc") {
      const diff = getDifficultyScore(a.level) - getDifficultyScore(b.level);
      if (diff !== 0) return sort === "difficulty_desc" ? -diff : diff;
      return (
        Number(a.no ?? 0) - Number(b.no ?? 0) ||
        String(a.id ?? "").localeCompare(String(b.id ?? ""))
      );
    }
    return (
      Number(a.no ?? 0) - Number(b.no ?? 0) ||
      String(a.id ?? "").localeCompare(String(b.id ?? ""))
    );
  });

  return list;
}

async function getKvQuestionsBundleCached(env, ctx = null) {
  const { kv, bindingName } = resolveKvBinding(env);
  if (!kv || typeof kv.get !== "function") {
    return {
      kv: null,
      bindingName: null,
      questions: null,
      serverUpdatedAt: null,
      version: null,
      source: "db",
    };
  }

  const nowMs = Date.now();
  if (
    cachedQuestionsBundleSnapshot &&
    cachedQuestionsBundleSnapshot.bindingName === bindingName &&
    nowMs - cachedQuestionsBundleSnapshot.fetchedAtMs < QUESTIONS_BUNDLE_MEMORY_TTL_MS &&
    Array.isArray(cachedQuestionsBundleSnapshot.questions)
  ) {
    return {
      kv,
      bindingName,
      questions: cachedQuestionsBundleSnapshot.questions,
      serverUpdatedAt: cachedQuestionsBundleSnapshot.serverUpdatedAt,
      syncedAtSqlite: cachedQuestionsBundleSnapshot.syncedAtSqlite || null,
      syncedVersionNo: cachedQuestionsBundleSnapshot.syncedVersionNo ?? null,
      version: cachedQuestionsBundleSnapshot.version,
      source: "kv_memory",
    };
  }

  let questions = null;
  let serverUpdatedAt = null;
  let syncedAtSqlite = null;
  let syncedVersionNo = null;
  let version = null;
  let source = "kv";

  try {
    const raw = await kv.get("questions_bundle");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.questions)) {
        questions = parsed.questions.map((q) => stripUserSubmissionFields(q));
        serverUpdatedAt = parsed.serverUpdatedAt || parsed.updatedAt || null;
        syncedAtSqlite = parsed.syncedAtSqlite || null;
        syncedVersionNo = parseSyncedVersionNo(parsed.syncedVersionNo);
        version = parsed.version || null;
        source = "kv";
      }
    }
  } catch (err) {
    console.error("[KV_CACHE] questions_bundle read failed:", err);
  }

  if (!questions && env.DB) {
    try {
      const rawQuestions = await getQuestionsFromDb(env.DB, {});
      questions = rawQuestions.map((q) => stripUserSubmissionFields(q));
      primeQuestionCommentFlagsCache(env.DB, questions, nowMs);
      source = "db";
      serverUpdatedAt = getLatestUpdatedAtIso(questions, null);
      syncedAtSqlite = formatUtcSqliteDateTime(nowMs - 2000);
      syncedVersionNo = getMaxItemVersionNo(questions);
      version = `db_${nowMs}`;
    } catch (dbErr) {
      console.error("[KV_CACHE] D1 fallback read failed:", dbErr);
    }
  }

  if (Array.isArray(questions)) {
    cachedQuestionsBundleSnapshot = {
      bindingName,
      questions,
      serverUpdatedAt: serverUpdatedAt || null,
      syncedAtSqlite: syncedAtSqlite || null,
      syncedVersionNo,
      version,
      fetchedAtMs: nowMs,
    };
  }

  return {
    kv,
    bindingName,
    questions,
    serverUpdatedAt: serverUpdatedAt || null,
    syncedAtSqlite: syncedAtSqlite || null,
    syncedVersionNo,
    version,
    source: Array.isArray(questions) ? source : "db",
  };
}

function glossaryItemHasDescription(item) {
  if (!item || typeof item !== "object") return false;
  if (typeof item.hasDescription === "boolean") return item.hasDescription;
  return Boolean(String(item.summary ?? "").trim() && String(item.meaning ?? "").trim());
}

export function computeGlossaryStatsFromItems(items) {
  const list = Array.isArray(items) ? items : [];
  let readyCount = 0;
  let termOnlyCount = 0;
  for (const item of list) {
    if (glossaryItemHasDescription(item)) {
      readyCount += 1;
    } else {
      termOnlyCount += 1;
    }
  }
  return {
    total: list.length,
    readyCount,
    termOnlyCount,
  };
}

export function filterAndPaginateGlossaryInMemory(items, options = {}) {
  const allItems = Array.isArray(items) ? items : [];
  const {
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
  } = options;

  const safeLimit = Math.min(200, Math.max(1, Math.trunc(Number(limit) || 50)));
  const safeOffset = Math.max(0, Math.trunc(Number(offset) || 0));
  const stats = computeGlossaryStatsFromItems(allItems);

  let filtered = [...allItems];

  const sinceParam = since || modifiedAfter || sinceUpdatedAt;
  const sinceMs = sinceParam ? parseIsoOrSqliteMs(sinceParam) : NaN;
  if (Number.isFinite(sinceMs)) {
    filtered = filtered.filter((item) => {
      const updatedMs = parseIsoOrSqliteMs(item?.updatedAt || item?.updated_at);
      return Number.isFinite(updatedMs) && updatedMs >= sinceMs;
    });
  }

  const trimmedSearch = String(search ?? "").trim();
  if (trimmedSearch) {
    const lowerSearch = trimmedSearch.toLowerCase();
    const normSearch = normalizeGlossaryTermKey(trimmedSearch);
    filtered = filtered.filter((item) => {
      const termMatch = String(item?.term ?? "").toLowerCase().includes(lowerSearch);
      const normMatch =
        normSearch &&
        String(item?.normalizedTerm ?? item?.term_normalized ?? "").toLowerCase().includes(normSearch);
      const summaryMatch = String(item?.summary ?? "").toLowerCase().includes(lowerSearch);
      const meaningMatch = String(item?.meaning ?? "").toLowerCase().includes(lowerSearch);
      const easyMatch = String(item?.easyExplanation ?? item?.easy_explanation ?? "")
        .toLowerCase()
        .includes(lowerSearch);
      return termMatch || normMatch || summaryMatch || meaningMatch || easyMatch;
    });
  }

  const trimmedCategory = String(category ?? "").trim().toLowerCase();
  if (trimmedCategory && trimmedCategory !== "all") {
    filtered = filtered.filter(
      (item) => String(item?.category ?? "").trim().toLowerCase() === trimmedCategory
    );
  }

  const trimmedSource = String(source ?? "").trim().toLowerCase();
  if (trimmedSource && trimmedSource !== "all") {
    filtered = filtered.filter(
      (item) => String(item?.source ?? "").trim().toLowerCase() === trimmedSource
    );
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

  if (resolvedHasDesc !== null) {
    filtered = filtered.filter((item) => glossaryItemHasDescription(item) === resolvedHasDesc);
  }

  filtered.sort((a, b) => {
    const lookupDiff = Number(b?.lookupCount ?? 0) - Number(a?.lookupCount ?? 0);
    if (lookupDiff !== 0) return lookupDiff;
    const descDiff =
      (glossaryItemHasDescription(a) ? 0 : 1) - (glossaryItemHasDescription(b) ? 0 : 1);
    if (descDiff !== 0) return descDiff;
    return Number(a?.id ?? 0) - Number(b?.id ?? 0);
  });

  const total = filtered.length;
  const paged = filtered.slice(safeOffset, safeOffset + safeLimit);

  return {
    total,
    limit: safeLimit,
    offset: safeOffset,
    stats,
    items: paged,
  };
}

async function getKvGlossaryBundleCached(env, ctx = null) {
  const { kv, bindingName } = resolveKvBinding(env);
  if (!kv || typeof kv.get !== "function") {
    return {
      kv: null,
      bindingName: null,
      items: null,
      serverUpdatedAt: null,
      version: null,
      source: "db",
    };
  }

  const nowMs = Date.now();
  if (
    cachedGlossaryBundleSnapshot &&
    cachedGlossaryBundleSnapshot.bindingName === bindingName &&
    nowMs - cachedGlossaryBundleSnapshot.fetchedAtMs < GLOSSARY_BUNDLE_MEMORY_TTL_MS &&
    Array.isArray(cachedGlossaryBundleSnapshot.items)
  ) {
    return {
      kv,
      bindingName,
      items: cachedGlossaryBundleSnapshot.items,
      serverUpdatedAt: cachedGlossaryBundleSnapshot.serverUpdatedAt,
      syncedAtSqlite: cachedGlossaryBundleSnapshot.syncedAtSqlite || null,
      syncedVersionNo: cachedGlossaryBundleSnapshot.syncedVersionNo ?? null,
      version: cachedGlossaryBundleSnapshot.version,
      source: "kv_memory",
    };
  }

  let items = null;
  let serverUpdatedAt = null;
  let syncedAtSqlite = null;
  let syncedVersionNo = null;
  let version = null;
  let source = "kv";

  try {
    const raw = await kv.get("glossary_bundle");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.items)) {
        items = parsed.items;
        serverUpdatedAt = parsed.serverUpdatedAt || parsed.updatedAt || null;
        syncedAtSqlite = parsed.syncedAtSqlite || null;
        syncedVersionNo = parseSyncedVersionNo(parsed.syncedVersionNo);
        version = parsed.version || null;
        source = "kv";
      }
    }
  } catch (err) {
    console.error("[KV_CACHE] glossary_bundle read failed:", err);
  }

  if (!items && env.DB) {
    try {
      items = await fetchAllGlossaryTermsForBundle(env.DB);
      source = "db";
      serverUpdatedAt = getLatestUpdatedAtIso(items, new Date(nowMs).toISOString());
      syncedAtSqlite = formatUtcSqliteDateTime(nowMs - 2000);
      syncedVersionNo = getMaxItemVersionNo(items);
      version = `db_${nowMs}`;
    } catch (dbErr) {
      console.error("[KV_CACHE] glossary D1 fallback read failed:", dbErr);
    }
  }

  if (Array.isArray(items)) {
    cachedGlossaryBundleSnapshot = {
      bindingName,
      items,
      serverUpdatedAt: serverUpdatedAt || null,
      syncedAtSqlite: syncedAtSqlite || null,
      syncedVersionNo,
      version,
      fetchedAtMs: nowMs,
    };
  }

  return {
    kv,
    bindingName,
    items,
    serverUpdatedAt: serverUpdatedAt || null,
    syncedAtSqlite: syncedAtSqlite || null,
    syncedVersionNo,
    version,
    source: Array.isArray(items) ? source : "db",
  };
}

function resolveDeltaSinceSqlite(syncedAtSqlite, serverUpdatedAt) {
  if (syncedAtSqlite && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(String(syncedAtSqlite).trim())) {
    return String(syncedAtSqlite).trim();
  }
  const ms = parseIsoOrSqliteMs(serverUpdatedAt);
  if (Number.isFinite(ms)) {
    return formatUtcSqliteDateTime(ms - 2000);
  }
  return null;
}

async function getQuestionsKvWithUnsyncedDelta(env, ctx = null, { fresh = false } = {}) {
  if (fresh && env?.DB) {
    const rawQuestions = await getQuestionsFromDb(env.DB, {});
    return {
      questions: rawQuestions.map((q) => stripUserSubmissionFields(q)),
      source: "db",
      deltaCount: 0,
    };
  }

  const bundleRes = await getKvQuestionsBundleCached(env, ctx);
  if (!Array.isArray(bundleRes?.questions)) {
    if (!env?.DB) return { questions: [], source: "db", deltaCount: 0 };
    const rawQuestions = await getQuestionsFromDb(env.DB, {});
    return {
      questions: rawQuestions.map((q) => stripUserSubmissionFields(q)),
      source: "db",
      deltaCount: 0,
    };
  }

  if (!bundleRes.source.startsWith("kv") || !env?.DB) {
    return {
      questions: bundleRes.questions,
      source: bundleRes.source,
      deltaCount: 0,
    };
  }

  let deltaRows;
  if (bundleRes.syncedVersionNo !== null && bundleRes.syncedVersionNo !== undefined) {
    deltaRows = await getQuestionsSinceVersionFromDb(env.DB, bundleRes.syncedVersionNo);
  } else {
    const sinceSqlite = resolveDeltaSinceSqlite(bundleRes.syncedAtSqlite, bundleRes.serverUpdatedAt);
    if (!sinceSqlite) {
      const rawQuestions = await getQuestionsFromDb(env.DB, {});
      return {
        questions: rawQuestions.map((q) => stripUserSubmissionFields(q)),
        source: "db",
        deltaCount: 0,
      };
    }
    deltaRows = await getQuestionsUpdatedSinceFromDb(env.DB, sinceSqlite);
  }

  if (deltaRows.length === 0) {
    return {
      questions: bundleRes.questions,
      source: bundleRes.source,
      deltaCount: 0,
    };
  }

  const byId = new Map();
  for (const q of bundleRes.questions) {
    if (q?.id !== undefined) byId.set(String(q.id), q);
  }
  for (const q of deltaRows) {
    if (q?.id !== undefined) {
      const existing = byId.get(String(q.id));
      byId.set(String(q.id), {
        ...(existing ? { feedback: existing.feedback, favoriteCount: existing.favoriteCount } : {}),
        ...stripUserSubmissionFields(q),
      });
    }
  }
  const merged = Array.from(byId.values()).sort(
    (a, b) => Number(a?.no ?? 0) - Number(b?.no ?? 0) || String(a?.id ?? "").localeCompare(String(b?.id ?? ""))
  );
  return {
    questions: merged,
    source: "kv+delta",
    deltaCount: deltaRows.length,
  };
}

async function getGlossaryKvWithUnsyncedDelta(env, ctx = null, { fresh = false } = {}) {
  if (fresh && env?.DB) {
    const items = await fetchAllGlossaryTermsForBundle(env.DB);
    return { items, source: "db", deltaCount: 0 };
  }

  const bundleRes = await getKvGlossaryBundleCached(env, ctx);
  if (!Array.isArray(bundleRes?.items)) {
    if (!env?.DB) return { items: [], source: "db", deltaCount: 0 };
    const items = await fetchAllGlossaryTermsForBundle(env.DB);
    return { items, source: "db", deltaCount: 0 };
  }

  if (!bundleRes.source.startsWith("kv") || !env?.DB) {
    return {
      items: bundleRes.items,
      source: bundleRes.source,
      deltaCount: 0,
    };
  }

  let deltaRows;
  if (bundleRes.syncedVersionNo !== null && bundleRes.syncedVersionNo !== undefined) {
    deltaRows = await getGlossaryTermsSinceVersionFromDb(env.DB, bundleRes.syncedVersionNo);
  } else {
    const sinceSqlite = resolveDeltaSinceSqlite(bundleRes.syncedAtSqlite, bundleRes.serverUpdatedAt);
    if (!sinceSqlite) {
      const items = await fetchAllGlossaryTermsForBundle(env.DB);
      return { items, source: "db", deltaCount: 0 };
    }
    deltaRows = await getGlossaryTermsUpdatedSinceFromDb(env.DB, sinceSqlite);
  }

  if (deltaRows.length === 0) {
    return {
      items: bundleRes.items,
      source: bundleRes.source,
      deltaCount: 0,
    };
  }

  const byKey = new Map();
  for (const item of bundleRes.items) {
    const norm = normalizeGlossaryTermKey(
      item?.normalizedTerm ?? item?.term_normalized ?? item?.term ?? ""
    );
    if (norm) byKey.set(norm, item);
  }
  for (const item of deltaRows) {
    const norm = normalizeGlossaryTermKey(
      item?.normalizedTerm ?? item?.term_normalized ?? item?.term ?? ""
    );
    if (norm) byKey.set(norm, item);
  }

  const merged = Array.from(byKey.values()).sort((a, b) => {
    const lookupDiff = Number(b?.lookupCount ?? 0) - Number(a?.lookupCount ?? 0);
    if (lookupDiff !== 0) return lookupDiff;
    const descDiff =
      (glossaryItemHasDescription(a) ? 0 : 1) - (glossaryItemHasDescription(b) ? 0 : 1);
    if (descDiff !== 0) return descDiff;
    return Number(a?.id ?? 0) - Number(b?.id ?? 0);
  });

  return {
    items: merged,
    source: "kv+delta",
    deltaCount: deltaRows.length,
  };
}

async function getExistingGlossaryNormalizedSetFromKv(env, ctx = null) {
  try {
    const bundleRes = await getGlossaryKvWithUnsyncedDelta(env, ctx);
    if (!Array.isArray(bundleRes?.items)) return null;
    const set = new Set();
    for (const item of bundleRes.items) {
      const norm = normalizeGlossaryTermKey(
        item?.normalizedTerm ?? item?.term_normalized ?? item?.term ?? ""
      );
      if (norm) set.add(norm);
    }
    return set;
  } catch {
    return null;
  }
}

export function computeStudyInfoStatsFromQuestions(questions) {
  const list = Array.isArray(questions) ? questions : [];
  let missingCount = 0;
  let filledCount = 0;
  for (const q of list) {
    if (String(q?.studyInfo ?? q?.study_info ?? "").trim()) {
      filledCount += 1;
    } else {
      missingCount += 1;
    }
  }
  return {
    totalQuestions: list.length,
    missingCount,
    filledCount,
  };
}

async function getQuestionsMissingStudyInfoFromKvOrDb(
  env,
  limit = 10,
  ctx = null,
  { fresh = false } = {}
) {
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 20);
  if (!fresh) {
    const mergedRes = await getQuestionsKvWithUnsyncedDelta(env, ctx);
    if (Array.isArray(mergedRes?.questions)) {
      const candidates = mergedRes.questions
        .filter((q) => q && !String(q.studyInfo ?? q.study_info ?? "").trim())
        .sort(
          (a, b) =>
            Number(a?.no ?? 0) - Number(b?.no ?? 0) ||
            String(a?.id ?? "").localeCompare(String(b?.id ?? ""))
        );
      if (candidates.length === 0) return [];
      const slice = candidates.slice(0, safeLimit * 2);
      if (mergedRes.source.startsWith("kv") && env?.DB) {
        const existingSet = await getExistingQuestionIdsSubsetFromDb(
          env.DB,
          slice.map((q) => q.id)
        );
        return slice.filter((q) => existingSet.has(String(q.id))).slice(0, safeLimit);
      }
      return slice.slice(0, safeLimit);
    }
  }
  return getQuestionsMissingStudyInfoFromDb(env.DB, safeLimit);
}

async function getGlossaryTermsMissingDescriptionFromKvOrDb(
  env,
  limit = 5,
  ctx = null,
  { fresh = false } = {}
) {
  const safeLimit = Math.min(50, Math.max(1, Math.trunc(Number(limit) || 5)));
  if (!fresh) {
    const mergedRes = await getGlossaryKvWithUnsyncedDelta(env, ctx);
    if (Array.isArray(mergedRes?.items)) {
      const candidates = mergedRes.items
        .filter((item) => item && !glossaryItemHasDescription(item))
        .sort((a, b) => {
          const lookupDiff = Number(b?.lookupCount ?? 0) - Number(a?.lookupCount ?? 0);
          if (lookupDiff !== 0) return lookupDiff;
          return Number(a?.id ?? 0) - Number(b?.id ?? 0);
        });
      if (candidates.length === 0) return [];
      const slice = candidates.slice(0, Math.min(100, safeLimit * 2));
      if (mergedRes.source.startsWith("kv") && env?.DB) {
        const existingSet = await getExistingGlossaryIdsSubsetFromDb(
          env.DB,
          slice.map((item) => item.id)
        );
        return slice.filter((item) => existingSet.has(Number(item.id))).slice(0, safeLimit);
      }
      return slice.slice(0, safeLimit);
    }
  }
  return getGlossaryTermsMissingDescriptionFromDb(env.DB, safeLimit);
}

async function getAutoConfigsBundleCached(env, _ctx = null, { forceFresh = false } = {}) {
  if (!env?.DB) {
    return {
      kv: null,
      bindingName: null,
      configs: { ai: null, studyInfo: null, glossary: null, anonymousCleanup: null },
      source: "memory",
    };
  }

  const nowMs = Date.now();
  if (
    !forceFresh &&
    cachedAutoConfigsSnapshot &&
    cachedAutoConfigsSnapshot.db === env.DB &&
    nowMs - cachedAutoConfigsSnapshot.fetchedAtMs < AUTO_CONFIGS_MEMORY_TTL_MS &&
    cachedAutoConfigsSnapshot.configs?.ai &&
    cachedAutoConfigsSnapshot.configs?.studyInfo &&
    cachedAutoConfigsSnapshot.configs?.glossary &&
    cachedAutoConfigsSnapshot.configs?.anonymousCleanup
  ) {
    return {
      kv: null,
      bindingName: null,
      configs: cachedAutoConfigsSnapshot.configs,
      source: "memory",
    };
  }

  const [ai, studyInfo, glossary, anonymousCleanup] = await Promise.all([
    getAiAutoConfigFromDb(env.DB),
    getStudyInfoAutoConfigFromDb(env.DB),
    getGlossaryAutoConfigFromDb(env.DB),
    getAnonymousCleanupAutoConfigFromDb(env.DB),
  ]);
  const configs = { ai, studyInfo, glossary, anonymousCleanup };
  cachedAutoConfigsSnapshot = {
    db: env.DB,
    configs,
    fetchedAtMs: Date.now(),
  };

  return {
    kv: null,
    bindingName: null,
    configs,
    source: "db",
  };
}

async function updateAutoConfigsBundleInKv(env, _ctx = null, partial = {}) {
  const base =
    cachedAutoConfigsSnapshot && cachedAutoConfigsSnapshot.db === env?.DB
      ? cachedAutoConfigsSnapshot.configs
      : null;

  const nextAi = partial.ai !== undefined ? partial.ai : base?.ai || null;
  const nextStudyInfo = partial.studyInfo !== undefined ? partial.studyInfo : base?.studyInfo || null;
  const nextGlossary = partial.glossary !== undefined ? partial.glossary : base?.glossary || null;
  const nextAnonymousCleanup =
    partial.anonymousCleanup !== undefined ? partial.anonymousCleanup : base?.anonymousCleanup || null;

  const resolvedConfigs = {
    ai: nextAi,
    studyInfo: nextStudyInfo,
    glossary: nextGlossary,
    anonymousCleanup: nextAnonymousCleanup,
  };

  if (env?.DB) {
    const missingPromises = [];
    if (!resolvedConfigs.ai) missingPromises.push(getAiAutoConfigFromDb(env.DB).then((v) => ["ai", v]));
    if (!resolvedConfigs.studyInfo) {
      missingPromises.push(getStudyInfoAutoConfigFromDb(env.DB).then((v) => ["studyInfo", v]));
    }
    if (!resolvedConfigs.glossary) {
      missingPromises.push(getGlossaryAutoConfigFromDb(env.DB).then((v) => ["glossary", v]));
    }
    if (!resolvedConfigs.anonymousCleanup) {
      missingPromises.push(
        getAnonymousCleanupAutoConfigFromDb(env.DB).then((v) => ["anonymousCleanup", v])
      );
    }
    if (missingPromises.length > 0) {
      const entries = await Promise.all(missingPromises).catch(() => []);
      for (const [k, v] of entries) {
        resolvedConfigs[k] = v;
      }
    }
  }

  cachedAutoConfigsSnapshot = {
    db: env?.DB || null,
    configs: resolvedConfigs,
    fetchedAtMs: Date.now(),
  };

  return resolvedConfigs;
}

function getLatestUpdatedAtIso(items, fallbackIso) {
  let maxMs = NaN;
  let maxRaw = null;
  for (const item of items || []) {
    const raw = item?.updatedAt || item?.updated_at || "";
    const ms = parseIsoOrSqliteMs(raw);
    if (Number.isFinite(ms) && (!Number.isFinite(maxMs) || ms > maxMs)) {
      maxMs = ms;
      maxRaw = new Date(ms).toISOString();
    }
  }
  return maxRaw || fallbackIso;
}

function stripUserSubmissionFields(question) {
  if (!question || typeof question !== "object") return question;
  const {
    isSubmitted: _isSubmitted,
    selectedOption: _selectedOption,
    selectedOptionIndex: _selectedOptionIndex,
    submittedAt: _submittedAt,
    submissionIsCorrect: _submissionIsCorrect,
    ...publicQuestion
  } = question;
  return publicQuestion;
}

function buildBundleEtag(meta, category = "all") {
  const version = meta?.version || meta?.questionsServerUpdatedAt || meta?.updatedAt || "empty";
  const count = meta?.questionsCount ?? 0;
  const lastDeleted = meta?.lastDeletedAt || "";
  return buildStrongEtag(`qbundle:${category}:${version}:${count}:${lastDeleted}:ce${commentCacheEpoch}`);
}

function buildMetaEtag(meta) {
  if (!meta) return buildStrongEtag("cache_meta:empty");
  return buildStrongEtag(
    `meta:${meta.version || ""}:${meta.questionsServerUpdatedAt || ""}:${meta.glossaryServerUpdatedAt || ""}:${meta.lastDeletedAt || ""}:${meta.questionsCount ?? ""}:${meta.glossaryCount ?? ""}`
  );
}

async function getCacheMetaFast(env, { forceFresh = false } = {}) {
  const { kv, bindingName } = resolveKvBinding(env);
  if (!kv || typeof kv.get !== "function") {
    return { kv: null, bindingName: null, meta: null };
  }

  const nowMs = Date.now();
  if (
    !forceFresh &&
    cachedMetaSnapshot &&
    cachedMetaSnapshot.bindingName === bindingName &&
    nowMs - cachedMetaSnapshot.fetchedAtMs < META_MEMORY_TTL_MS
  ) {
    return { kv, bindingName, meta: cachedMetaSnapshot.meta };
  }

  let meta = null;
  try {
    const metaRaw = await kv.get("cache_meta");
    if (metaRaw) {
      meta = JSON.parse(metaRaw);
    }
  } catch (err) {
    console.error("[KV_CACHE] cache_meta read failed:", err);
  }

  cachedMetaSnapshot = { bindingName, meta, fetchedAtMs: nowMs };
  return { kv, bindingName, meta };
}

async function readDeletedQuestionsLog(kv) {
  if (!kv || typeof kv.get !== "function") return [];
  try {
    const raw = await kv.get("questions_deleted_log");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("[KV_CACHE] questions_deleted_log read failed:", err);
    return [];
  }
}

async function appendDeletedQuestionsLog(kv, deletedIds, nowIso) {
  if (!kv || typeof kv.put !== "function" || !Array.isArray(deletedIds) || deletedIds.length === 0) {
    return { entries: [], lastDeletedAt: null };
  }
  const existing = await readDeletedQuestionsLog(kv);
  const cutoffMs = Date.now() - DELETED_LOG_RETENTION_MS;
  const byId = new Map();

  for (const entry of existing) {
    const id = String(entry?.id ?? "").trim();
    const ms = parseIsoOrSqliteMs(entry?.deletedAt);
    if (!id || !Number.isFinite(ms) || ms < cutoffMs) continue;
    byId.set(id, { id, deletedAt: new Date(ms).toISOString() });
  }
  for (const rawId of deletedIds) {
    const id = String(rawId ?? "").trim();
    if (!id) continue;
    byId.set(id, { id, deletedAt: nowIso });
  }

  const merged = Array.from(byId.values())
    .sort((a, b) => parseIsoOrSqliteMs(a.deletedAt) - parseIsoOrSqliteMs(b.deletedAt))
    .slice(-DELETED_LOG_MAX_ENTRIES);

  await kv.put("questions_deleted_log", JSON.stringify(merged));
  const lastDeletedAt = merged.length > 0 ? merged[merged.length - 1].deletedAt : nowIso;
  return { entries: merged, lastDeletedAt };
}

function filterDeletedIdsSince(deletedEntries, sinceMs) {
  if (!Array.isArray(deletedEntries) || deletedEntries.length === 0 || !Number.isFinite(sinceMs)) {
    return [];
  }
  const ids = [];
  const seen = new Set();
  for (const entry of deletedEntries) {
    const id = String(entry?.id ?? "").trim();
    if (!id || seen.has(id)) continue;
    const deletedMs = parseIsoOrSqliteMs(entry?.deletedAt);
    if (Number.isFinite(deletedMs) && deletedMs >= sinceMs) {
      seen.add(id);
      ids.push(id);
    }
  }
  return ids;
}

function filterQuestionsSince(questions, sinceMs) {
  if (!Array.isArray(questions) || !Number.isFinite(sinceMs)) return questions || [];
  return questions.filter((q) => {
    const updatedMs = parseIsoOrSqliteMs(q?.updatedAt || q?.updated_at);
    return !Number.isFinite(updatedMs) || updatedMs >= sinceMs;
  });
}

function scheduleKvTask(ctx, promise) {
  const safe = Promise.resolve(promise).catch((err) => {
    console.error("[KV_CACHE] background task failed:", err);
  });
  if (ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(safe);
    return null;
  }
  return safe;
}

async function fetchAllGlossaryTermsForBundle(db) {
  const pageLimit = 500;
  const maxItems = 10000;
  const items = [];
  let offset = 0;

  while (offset < maxItems) {
    const page = await listGlossaryTermsFromDb(db, {
      limit: pageLimit,
      offset,
      includeStats: false,
      includeTotal: false,
    });
    const batch = Array.isArray(page?.items) ? page.items : [];
    items.push(...batch);
    if (batch.length < pageLimit) break;
    offset += pageLimit;
  }

  return items;
}

async function recordQuestionsMutationInKv() {
  // Intentionally no-op: questions & study_info save to D1 only.
  // KV bundles are updated exclusively via explicit admin sync (/api/admin/cache/sync-kv).
}

async function recordGlossaryMutationInKv() {
  // Intentionally no-op: glossary_terms save to D1 only.
  // KV bundles are updated exclusively via explicit admin sync (/api/admin/cache/sync-kv).
}

async function syncAllBundlesToKv(env, { syncedBy = "system", trigger = "manual" } = {}) {
  const { kv: availableKv, bindingName } = resolveKvBinding(env);
  if (!availableKv || typeof availableKv.put !== "function") {
    return {
      ok: false,
      kvBound: false,
      bindingName: null,
      kvPutCount: 0,
      version: null,
      etag: null,
      syncedAt: null,
      syncedAtSqlite: null,
      serverUpdatedAt: null,
      questionsServerUpdatedAt: null,
      glossaryServerUpdatedAt: null,
      lastDeletedAt: null,
      questionsCount: 0,
      glossaryCount: 0,
      syncedBy,
      trigger,
    };
  }

  invalidateCacheMetaMemory();
  invalidatedCommentQuestionIds.clear();
  invalidatedAllCommentFlags = false;
  if (env?.DB) {
    startupKvSyncDb = env.DB;
    startupKvSyncHandled = true;
  }
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const syncedAtSqlite = formatUtcSqliteDateTime(nowMs - 2000);
  const version = `v_${nowMs}`;

  let previousKvQuestionIds = [];
  if (typeof availableKv.get === "function") {
    try {
      const prevRaw = await availableKv.get("questions_bundle");
      if (prevRaw) {
        const prevParsed = JSON.parse(prevRaw);
        if (Array.isArray(prevParsed?.questions)) {
          previousKvQuestionIds = prevParsed.questions
            .map((q) => String(q?.id ?? "").trim())
            .filter(Boolean);
        }
      }
    } catch {
      // ignore previous KV bundle parse failure
    }
  }

  const [rawQuestions, glossaryItems, deletedEntries, aiCfg, studyCfg, glossaryCfg, anonymousCleanupCfg] =
    await Promise.all([
      getQuestionsFromDb(env.DB, {}),
      fetchAllGlossaryTermsForBundle(env.DB),
      readDeletedQuestionsLog(availableKv),
      getAiAutoConfigFromDb(env.DB),
      getStudyInfoAutoConfigFromDb(env.DB),
      getGlossaryAutoConfigFromDb(env.DB),
      getAnonymousCleanupAutoConfigFromDb(env.DB),
    ]);

  const questions = rawQuestions.map((q) => stripUserSubmissionFields(q));
  const currentQuestionIdSet = new Set(questions.map((q) => String(q.id)));
  const newlyDeletedIds = previousKvQuestionIds.filter((id) => !currentQuestionIdSet.has(id));

  let lastDeletedAt =
    deletedEntries.length > 0 ? deletedEntries[deletedEntries.length - 1].deletedAt : null;
  let kvPutCount = 3;
  if (newlyDeletedIds.length > 0) {
    const delRes = await appendDeletedQuestionsLog(availableKv, newlyDeletedIds, nowIso);
    if (delRes.lastDeletedAt) {
      lastDeletedAt = delRes.lastDeletedAt;
    }
    kvPutCount += 1;
  }

  const latestQ = getLatestUpdatedAtIso(questions, nowIso);
  const questionsServerUpdatedAt =
    parseIsoOrSqliteMs(latestQ) >= nowMs ? latestQ : nowIso;
  const glossaryServerUpdatedAt = getLatestUpdatedAtIso(glossaryItems, nowIso);
  const syncedQuestionsVersionNo = getMaxItemVersionNo(questions);
  const syncedGlossaryVersionNo = getMaxItemVersionNo(glossaryItems);

  const meta = {
    version,
    updatedAt: nowIso,
    syncedAtSqlite,
    syncedQuestionsVersionNo,
    syncedGlossaryVersionNo,
    serverUpdatedAt: questionsServerUpdatedAt,
    questionsServerUpdatedAt,
    glossaryServerUpdatedAt,
    lastDeletedAt,
    questionsCount: questions.length,
    glossaryCount: glossaryItems.length,
    syncedBy,
    trigger,
    bindingName,
  };
  meta.etag = buildBundleEtag(meta, "all");

  await Promise.all([
    availableKv.put(
      "questions_bundle",
      JSON.stringify({
        version,
        etag: meta.etag,
        updatedAt: nowIso,
        syncedAtSqlite,
        syncedVersionNo: syncedQuestionsVersionNo,
        serverUpdatedAt: questionsServerUpdatedAt,
        count: questions.length,
        questions,
      })
    ),
    availableKv.put(
      "glossary_bundle",
      JSON.stringify({
        version,
        updatedAt: nowIso,
        syncedAtSqlite,
        syncedVersionNo: syncedGlossaryVersionNo,
        serverUpdatedAt: glossaryServerUpdatedAt,
        count: glossaryItems.length,
        items: glossaryItems,
      })
    ),
    availableKv.put("cache_meta", JSON.stringify(meta)),
  ]);

  cachedMetaSnapshot = { bindingName, meta, fetchedAtMs: Date.now() };
  cachedQuestionsBundleSnapshot = {
    bindingName,
    questions,
    serverUpdatedAt: questionsServerUpdatedAt,
    syncedAtSqlite,
    syncedVersionNo: syncedQuestionsVersionNo,
    version,
    fetchedAtMs: Date.now(),
  };
  primeQuestionCommentFlagsCache(env.DB, questions, cachedQuestionsBundleSnapshot.fetchedAtMs);
  cachedGlossaryBundleSnapshot = {
    bindingName,
    items: glossaryItems,
    serverUpdatedAt: glossaryServerUpdatedAt,
    syncedAtSqlite,
    syncedVersionNo: syncedGlossaryVersionNo,
    version,
    fetchedAtMs: Date.now(),
  };
  cachedAutoConfigsSnapshot = {
    db: env.DB,
    configs: {
      ai: aiCfg,
      studyInfo: studyCfg,
      glossary: glossaryCfg,
      anonymousCleanup: anonymousCleanupCfg,
    },
    fetchedAtMs: Date.now(),
  };

  return {
    ok: true,
    kvBound: true,
    bindingName,
    kvPutCount,
    newlyDeletedLoggedCount: newlyDeletedIds.length,
    version,
    etag: meta.etag,
    syncedAt: nowIso,
    syncedAtSqlite,
    syncedQuestionsVersionNo,
    syncedGlossaryVersionNo,
    serverUpdatedAt: questionsServerUpdatedAt,
    questionsServerUpdatedAt,
    glossaryServerUpdatedAt,
    lastDeletedAt,
    questionsCount: questions.length,
    glossaryCount: glossaryItems.length,
    syncedBy,
    trigger,
  };
}

async function maybeRunStartupKvSync(env) {
  if (!env?.DB) return { skipped: true, reason: "no_db" };
  if (startupKvSyncDb !== env.DB) {
    startupKvSyncHandled = false;
    startupKvSyncPromise = null;
    startupKvSyncDb = env.DB;
  }
  if (!isStartSyncToKvEnabled(env)) {
    startupKvSyncHandled = true;
    return { skipped: true, reason: "disabled" };
  }
  if (startupKvSyncHandled) {
    return { skipped: true, reason: "already_handled" };
  }
  if (!startupKvSyncPromise) {
    startupKvSyncPromise = (async () => {
      try {
        const { kv } = resolveKvBinding(env);
        if (!kv || typeof kv.put !== "function") {
          return { ok: false, skipped: true, reason: "no_kv" };
        }
        await ensureQuestionsSchema(env.DB);
        return await syncAllBundlesToKv(env, {
          syncedBy: "system",
          trigger: "startup",
        });
      } catch (err) {
        console.error("[KV_CACHE] startup sync failed:", err);
        return {
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        };
      } finally {
        startupKvSyncHandled = true;
        startupKvSyncPromise = null;
      }
    })();
  }
  return await startupKvSyncPromise;
}

function htmlResponse(html, status = 200) {
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      ...CORS_HEADERS,
    },
  });
}

function extractUserKey(request, body = {}, defaultKey = "anonymous", auth = null) {
  if (auth?.authenticated && auth?.sub) {
    return auth.sub;
  }

  const bodyKey = String(
    body.userKey ?? body.user_key ?? body.authorKey ?? body.author_key ?? ""
  ).trim();
  if (bodyKey) return bodyKey;

  if (auth?.bearerRaw) {
    return auth.bearerRaw;
  }

  if (request) {
    const xUserKey = (request.headers.get("X-User-Key") || "").trim();
    if (xUserKey) return xUserKey;
  }

  return defaultKey;
}

function parseBooleanLikeFlag(value) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  const normalized = String(value ?? "").trim().toLowerCase();
  return normalized === "true" || normalized === "1" || normalized === "yes";
}

function resolveSubmissionSolveMode(body = {}, url = null) {
  const rawMode =
    body.mode ??
    body.solveMode ??
    body.solve_mode ??
    body.attemptMode ??
    body.attempt_mode ??
    body.attemptType ??
    body.attempt_type ??
    url?.searchParams?.get("mode") ??
    "";
  const normalized = String(rawMode ?? "").trim().toLowerCase();
  if (normalized) {
    if (
      normalized === "retry" ||
      normalized === "re_solve" ||
      normalized === "resubmit" ||
      normalized === "reattempt" ||
      normalized === "다시풀기"
    ) {
      return "retry";
    }
    if (
      normalized === "review" ||
      normalized === "wrong_review" ||
      normalized === "wrong-review" ||
      normalized === "복습"
    ) {
      return "review";
    }
    if (normalized !== "normal" && normalized !== "first") {
      const err = new Error("mode는 normal, retry, review 중 하나여야 합니다.");
      err.status = 400;
      throw err;
    }
  }

  if (parseBooleanLikeFlag(body.isRetry ?? body.is_retry)) {
    return "retry";
  }
  if (parseBooleanLikeFlag(body.isReview ?? body.is_review)) {
    return "review";
  }
  return "normal";
}

function parseQuestionsQuery(url) {
  const dayParam = url.searchParams.get("day");
  const limitParam = url.searchParams.get("limit");
  const categoryParam = url.searchParams.get("category");

  let dayNum = null;
  if (dayParam !== null && dayParam.trim() !== "") {
    const parsedDay = Number(dayParam);
    if (!Number.isInteger(parsedDay) || parsedDay < 1 || parsedDay > 365) {
      return { error: "day 파라미터는 1 이상 365 이하의 정수여야 합니다." };
    }
    dayNum = parsedDay;
  }

  let limitNum = null;
  if (limitParam !== null && limitParam.trim() !== "") {
    const parsedLimit = Number(limitParam);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1) {
      return { error: "limit 파라미터는 1 이상의 정수여야 합니다." };
    }
    limitNum = parsedLimit;
  }

  let categoryFilter = null;
  if (categoryParam !== null && categoryParam.trim() !== "") {
    const normalized = normalizeCategoryValue(categoryParam);
    if (normalized === undefined) {
      return {
        error:
          "category 파라미터는 essential(일일 문제), practice(연습 문제), anyone(누구나 문제) 또는 all 이어야 합니다.",
      };
    }
    categoryFilter =
      normalized === "essential" || normalized === "practice" || normalized === "anyone"
        ? normalized
        : null;
  }

  const search = (
    url.searchParams.get("search") ??
    url.searchParams.get("q") ??
    url.searchParams.get("keyword") ??
    ""
  ).trim();
  const topic = (url.searchParams.get("topic") ?? "").trim();
  const level = (url.searchParams.get("level") ?? "").trim();
  const authorKey = (
    url.searchParams.get("authorKey") ??
    url.searchParams.get("author_key") ??
    ""
  ).trim();

  const sortParam = (url.searchParams.get("sort") ?? "").trim().toLowerCase();
  let sort = "no_asc";
  if (sortParam) {
    if (
      sortParam === "no_asc" ||
      sortParam === "no_desc" ||
      sortParam === "newest" ||
      sortParam === "difficulty_asc" ||
      sortParam === "difficulty_desc"
    ) {
      sort = sortParam;
    } else {
      return {
        error: "sort 파라미터는 no_asc, no_desc, newest, difficulty_asc 또는 difficulty_desc 이어야 합니다.",
      };
    }
  }

  const matchRankParam = url.searchParams.get("matchRank");
  let matchRank = null;
  if (matchRankParam !== null && matchRankParam.trim() !== "") {
    const normalizedMatch = matchRankParam.trim().toLowerCase();
    if (normalizedMatch === "true" || normalizedMatch === "1") {
      matchRank = true;
    } else if (normalizedMatch === "false" || normalizedMatch === "0") {
      matchRank = false;
    } else {
      return { error: "matchRank 파라미터는 true 또는 false 여야 합니다." };
    }
  }

  const tierParam = (url.searchParams.get("tier") ?? "").trim().toLowerCase();
  let tierOverride = null;
  if (tierParam) {
    const validTiers = new Set(RANK_TIERS.map((t) => t.key));
    if (!validTiers.has(tierParam)) {
      return {
        error: `tier 파라미터는 ${[...validTiers].join(", ")} 중 하나여야 합니다.`,
      };
    }
    tierOverride = tierParam;
  }

  const startDayParam = url.searchParams.get("startDay") ?? url.searchParams.get("start_day");
  let startDay = null;
  if (startDayParam !== null && startDayParam.trim() !== "") {
    const parsedStart = Number(startDayParam);
    if (!Number.isInteger(parsedStart) || parsedStart < 1 || parsedStart > 365) {
      return { error: "startDay 파라미터는 1 이상 365 이하의 정수여야 합니다." };
    }
    startDay = parsedStart;
  }

  const sinceRaw = (
    url.searchParams.get("sinceUpdatedAt") ??
    url.searchParams.get("since") ??
    url.searchParams.get("modifiedAfter") ??
    ""
  ).trim();
  let sinceUpdatedAt = null;
  let sinceMs = NaN;
  if (sinceRaw) {
    const parsedMs = parseIsoOrSqliteMs(sinceRaw);
    if (!Number.isFinite(parsedMs)) {
      return {
        error: "sinceUpdatedAt(또는 since) 파라미터는 유효한 ISO-8601 시각(예: 2026-12-24T00:00:00Z)이어야 합니다.",
      };
    }
    sinceUpdatedAt = new Date(parsedMs).toISOString();
    sinceMs = parsedMs;
  }

  const filters = {};
  if (categoryFilter) filters.category = categoryFilter;
  if (search) filters.search = search;
  if (topic) filters.topic = topic;
  if (level) filters.level = level;
  if (authorKey) filters.authorKey = authorKey;
  if (sort !== "no_asc") filters.sort = sort;
  if (sinceUpdatedAt) filters.sinceUpdatedAt = sinceUpdatedAt;

  return {
    dayNum,
    limitNum,
    categoryFilter,
    search,
    topic,
    level,
    authorKey,
    sort,
    matchRank,
    tierOverride,
    startDay,
    sinceUpdatedAt,
    sinceMs,
    filters,
  };
}

function parseStatsQuery(url) {
  const includeStatsParam = url.searchParams.get("includeStats");
  let includeStats = false;
  if (includeStatsParam !== null && includeStatsParam.trim() !== "") {
    const normalized = includeStatsParam.trim().toLowerCase();
    if (normalized === "true" || normalized === "1") {
      includeStats = true;
    } else if (normalized === "false" || normalized === "0") {
      includeStats = false;
    } else {
      return { error: "includeStats 파라미터는 true 또는 false 여야 합니다." };
    }
  }

  const sourceParam = url.searchParams.get("source");
  let source = null;
  if (sourceParam !== null && sourceParam.trim() !== "") {
    const normalizedSource = sourceParam.trim().toLowerCase();
    if (normalizedSource === "web" || normalizedSource === "android") {
      source = normalizedSource;
    } else if (normalizedSource !== "all") {
      return { error: "source 파라미터는 web, android 또는 all 이어야 합니다." };
    }
  }

  return { includeStats, source };
}

function buildQuestionsResponse(allItems, dataSource, dayNum, limitNum) {
  const total = allItems.length;
  const effectiveLimit = limitNum !== null ? Math.min(limitNum, total) : null;

  let questions = allItems;
  if (dayNum !== null && total > 0) {
    const count = Math.min(effectiveLimit ?? 5, total);
    const startIdx = ((dayNum - 1) * count) % total;
    const picked = [];
    for (let slot = 0; slot < count; slot++) {
      const idx = (startIdx + slot) % total;
      picked.push(allItems[idx]);
    }
    questions = picked;
  } else if (dayNum !== null && total === 0) {
    questions = [];
  } else if (effectiveLimit !== null) {
    questions = allItems.slice(0, effectiveLimit);
  }

  const payload = {
    ok: true,
    dataSource,
    title: BANK_TITLE,
    mode: BANK_MODE,
    total,
  };
  if (dayNum !== null) {
    payload.day = dayNum;
  }
  if (dayNum !== null || limitNum !== null) {
    payload.limit = questions.length;
  }
  payload.questions = questions;
  return payload;
}

function validateCreateQuestionBody(body, optionsConfig = {}, request = null, auth = null) {
  const {
    forceCategory = null,
    defaultCategory = "essential",
    defaultAuthorKey = "admin",
    allowCustomIdNo = true,
  } = optionsConfig;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "JSON 객체 형식의 요청 본문이 필요합니다." };
  }

  const topic = String(body.topic ?? "").trim();
  const q = String(body.q ?? "").trim();
  const level = String(body.level ?? "중").trim() || "중";
  const explain = String(body.explain ?? "").trim();
  const studyInfo = String(body.studyInfo ?? body.study_info ?? "").trim();

  if (!topic) {
    return { error: "topic(주제) 값이 필요합니다." };
  }
  if (!q) {
    return { error: "q(문제 본문) 값이 필요합니다." };
  }

  if (!Array.isArray(body.options)) {
    return { error: "options는 최소 2개 이상의 보기 문자열 배열이어야 합니다." };
  }
  const options = body.options.map((opt) => String(opt ?? "").trim()).filter(Boolean);
  if (options.length < 2) {
    return { error: "options는 비어 있지 않은 보기 2개 이상이 필요합니다." };
  }

  const answer = Number(body.answer);
  if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) {
    return {
      error: `answer는 0 이상 ${options.length - 1} 이하의 정수 인덱스여야 합니다.`,
    };
  }

  let category = defaultCategory;
  if (forceCategory) {
    category = forceCategory;
  } else if (body.category !== undefined && body.category !== null && String(body.category).trim() !== "") {
    const normalized = normalizeCategoryValue(body.category);
    if (normalized !== "essential" && normalized !== "practice" && normalized !== "anyone") {
      return {
        error:
          "category는 essential(일일 문제), practice(연습 문제) 또는 anyone(누구나 문제) 이어야 합니다.",
      };
    }
    category = normalized;
  }

  const authorKey = extractUserKey(request, body, defaultAuthorKey, auth);

  let no = null;
  if (allowCustomIdNo && body.no !== undefined && body.no !== null && String(body.no).trim() !== "") {
    const parsedNo = Number(body.no);
    if (!Number.isInteger(parsedNo) || parsedNo < 1) {
      return { error: "no는 1 이상의 정수여야 합니다." };
    }
    no = parsedNo;
  }

  let id = null;
  if (allowCustomIdNo && body.id !== undefined && body.id !== null && String(body.id).trim() !== "") {
    id = String(body.id).trim();
  }

  const rawTerms = body.terms ?? body.glossaryTerms ?? body.glossary_terms;
  const terms = Array.isArray(rawTerms)
    ? rawTerms.map((t) => String(t ?? "").trim()).filter(Boolean).slice(0, 40)
    : [];

  return {
    data: { id, no, category, authorKey, level, topic, q, options, answer, explain, studyInfo, terms },
  };
}

function validateUpdateQuestionBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "JSON 객체 형식의 요청 본문이 필요합니다." };
  }

  const patch = {};
  let hasField = false;

  if (body.category !== undefined) {
    const normalized = normalizeCategoryValue(body.category);
    if (normalized !== "essential" && normalized !== "practice" && normalized !== "anyone") {
      return {
        error:
          "category는 essential(일일 문제), practice(연습 문제) 또는 anyone(누구나 문제) 이어야 합니다.",
      };
    }
    patch.category = normalized;
    hasField = true;
  }

  if (body.authorKey !== undefined || body.author_key !== undefined) {
    const authorKey = String(body.authorKey ?? body.author_key ?? "").trim();
    if (!authorKey) return { error: "authorKey 값은 비어 있을 수 없습니다." };
    patch.authorKey = authorKey;
    hasField = true;
  }

  if (body.level !== undefined) {
    const level = String(body.level ?? "").trim();
    if (!level) return { error: "level 값은 비어 있을 수 없습니다." };
    patch.level = level;
    hasField = true;
  }

  if (body.topic !== undefined) {
    const topic = String(body.topic ?? "").trim();
    if (!topic) return { error: "topic(주제) 값은 비어 있을 수 없습니다." };
    patch.topic = topic;
    hasField = true;
  }

  if (body.q !== undefined) {
    const q = String(body.q ?? "").trim();
    if (!q) return { error: "q(문제 본문) 값은 비어 있을 수 없습니다." };
    patch.q = q;
    hasField = true;
  }

  if (body.options !== undefined) {
    if (!Array.isArray(body.options)) {
      return { error: "options는 최소 2개 이상의 보기 문자열 배열이어야 합니다." };
    }
    const options = body.options.map((opt) => String(opt ?? "").trim()).filter(Boolean);
    if (options.length < 2) {
      return { error: "options는 비어 있지 않은 보기 2개 이상이 필요합니다." };
    }
    patch.options = options;
    hasField = true;
  }

  if (body.answer !== undefined) {
    const answer = Number(body.answer);
    if (!Number.isInteger(answer) || answer < 0) {
      return { error: "answer는 0 이상의 정수 인덱스여야 합니다." };
    }
    patch.answer = answer;
    hasField = true;
  }

  if (body.explain !== undefined) {
    patch.explain = String(body.explain ?? "").trim();
    hasField = true;
  }

  if (body.studyInfo !== undefined || body.study_info !== undefined) {
    patch.studyInfo = String(body.studyInfo ?? body.study_info ?? "").trim();
    hasField = true;
  }

  if (body.terms !== undefined || body.glossaryTerms !== undefined || body.glossary_terms !== undefined) {
    const rawTerms = body.terms ?? body.glossaryTerms ?? body.glossary_terms;
    if (Array.isArray(rawTerms)) {
      patch.terms = rawTerms.map((t) => String(t ?? "").trim()).filter(Boolean).slice(0, 40);
      hasField = true;
    }
  }

  if (body.no !== undefined) {
    const parsedNo = Number(body.no);
    if (!Number.isInteger(parsedNo) || parsedNo < 1) {
      return { error: "no는 1 이상의 정수여야 합니다." };
    }
    patch.no = parsedNo;
    hasField = true;
  }

  if (!hasField) {
    return { error: "수정할 필드를 하나 이상 전달해야 합니다." };
  }

  return { data: patch };
}

async function callGeminiWithRetryAndFallback(aiCallFn, primaryModel, fallbackModel = DEFAULT_AI_MODEL, maxRetries = 2) {
  const modelsToTry = [normalizeAiModel(primaryModel, DEFAULT_AI_MODEL)];
  const normFallback = normalizeAiModel(fallbackModel, DEFAULT_AI_MODEL);
  if (normFallback && !modelsToTry.includes(normFallback)) {
    modelsToTry.push(normFallback);
  }
  if (!modelsToTry.includes(DEFAULT_AI_MODEL)) {
    modelsToTry.push(DEFAULT_AI_MODEL);
  }

  let lastErr;
  for (let mIdx = 0; mIdx < modelsToTry.length; mIdx++) {
    const currentModel = modelsToTry[mIdx];
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await aiCallFn(currentModel);
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        const status = err && typeof err === "object" && typeof err.status === "number" ? err.status : 0;
        const isTransient =
          status === 524 ||
          status === 502 ||
          status === 503 ||
          status === 504 ||
          status === 429 ||
          msg.includes("524") ||
          msg.includes("502") ||
          msg.includes("503") ||
          msg.includes("504") ||
          msg.includes("timeout") ||
          msg.includes("ETIMEDOUT") ||
          msg.includes("ECONNRESET");

        if (!isTransient && attempt >= maxRetries) {
          throw err;
        }
        if (attempt < maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
        }
      }
    }
  }
  throw lastErr;
}

async function generateAiQuestionsWithGemini(
  db,
  env,
  optionalTopic,
  optionalLevel,
  count = 5,
  model = DEFAULT_AI_MODEL,
  options = {}
) {
  const apiKey = env.GEMINI_API_KEY || env.GOOGLE_API_KEY;
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY 또는 GOOGLE_API_KEY 환경 변수가 설정되어 있지 않습니다.");
    err.status = 500;
    throw err;
  }

  let existingSummary = "";
  try {
    const bundleRes = await getQuestionsKvWithUnsyncedDelta(env, options?.ctx || null);
    const existing = Array.isArray(bundleRes?.questions)
      ? bundleRes.questions
      : await getQuestionsFromDb(db);
    const recent = (Array.isArray(existing) ? existing : []).slice(-30);
    existingSummary = recent.map((q) => `- [${q.topic}] ${q.q}`).join("\n");
  } catch (e) {
    // ignore
  }

  const prompt = `아래는 기존에 출제된 문제들의 일부 주제와 내용입니다:
${existingSummary || "(기존 문제 없음)"}

위 기존 문제들과 주제나 사례가 중복되지 않도록, 새롭고 실무적으로 유익한 주택 경매 권리분석 4지선다형 퀴즈 ${count}문제를 출제해 주세요.
${optionalTopic ? `요청된 주제/힌트: ${optionalTopic}` : ""}
${optionalLevel ? `요청된 난이도: ${optionalLevel}` : ""}

각 문제는 다음 필드를 포함해야 합니다:
- topic: 주제명 (예: 선순위 임차인 · 대항력)
- level: "하", "중", "상" 중 하나
- q: 문제 본문 내용
- options: 4개의 보기 문자열 배열
- answer: 정답 인덱스 (0, 1, 2, 3 중 균등하게 분포되도록 선택)
- explain: 정답 상세 해설 (해설 문장에 "정답은 1번입니다"처럼 보기 번호를 직접 언급하지 말고 법리·내용 중심으로 작성)
- studyInfo: 해당 문제를 풀기 위해 미리 알아야 할 핵심 법률 조항, 판례 또는 권리분석 학습하기 정보 (카드 화면에 띄울 간략하고 명확한 요약 가이드)
- terms: 문제와 학습 정보에 등장하는 핵심 경매·법률 용어명 문자열 배열 (예: ["말소기준권리", "대항력", "근저당권"], 설명 없이 용어명만 나열)`;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });

  const targetModel = normalizeAiModel(model, DEFAULT_AI_MODEL);

  let interaction;
  try {
    interaction = await callGeminiWithRetryAndFallback(
      async (modelToUse) => {
        return await ai.interactions.create({
          model: modelToUse,
          input: prompt,
          system_instruction:
            "당신은 대한민국 부동산 경매 권리분석 및 주택임대차보호법 전문 출제위원입니다. 기존 문제와 중복되지 않는 정확한 4지선다형 경매 퀴즈를 지정된 JSON 배열 스키마로만 응답하세요.",
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  topic: { type: "string", description: "주제명 (예: 선순위 임차인 · 대항력)" },
                  level: { type: "string", description: "난이도 (하, 중, 상 중 하나)" },
                  q: { type: "string", description: "문제 본문 내용" },
                  options: {
                    type: "array",
                    items: { type: "string" },
                    description: "보기 4개 문자열 배열",
                  },
                  answer: { type: "integer", description: "정답 인덱스 (0 이상 3 이하의 정수)" },
                  explain: { type: "string", description: "정답 상세 해설" },
                  studyInfo: { type: "string", description: "문제를 풀기 위한 핵심 학습하기 정보 (요약 가이드)" },
                  terms: {
                    type: "array",
                    items: { type: "string" },
                    description: "문제·해설·학습정보에 등장하는 핵심 경매·법률 용어명 목록",
                  },
                },
                required: ["topic", "level", "q", "options", "answer", "explain", "studyInfo"],
              },
            },
          },
        });
      },
      targetModel,
      DEFAULT_AI_MODEL
    );
  } catch (apiErr) {
    const err = new Error(`Gemini API 호출 실패: ${apiErr instanceof Error ? apiErr.message : String(apiErr)}`);
    if (apiErr && typeof apiErr === "object" && typeof apiErr.status === "number") {
      err.status = apiErr.status;
    }
    throw err;
  }

  const textContent = interaction?.output_text;
  if (!textContent) {
    throw new Error("Gemini API에서 응답 텍스트를 받지 못했습니다.");
  }

  let cleaned = textContent.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3);
  }
  cleaned = cleaned.trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (parseErr) {
    throw new Error(`Gemini 응답 JSON 파싱 실패: ${parseErr.message} (원문: ${textContent})`);
  }

  if (!Array.isArray(parsed)) {
    if (parsed && typeof parsed === "object" && parsed.q) {
      parsed = [parsed];
    } else {
      throw new Error("Gemini 응답이 JSON 배열 형식이 아닙니다.");
    }
  }

  return parsed;
}

async function generateAndInsertAiQuestions(db, env, options = {}) {
  const {
    count = 5,
    optionalTopic = "",
    optionalLevel = "",
    category = "essential",
    model = DEFAULT_AI_MODEL,
    defaultAuthorKey = "ai-admin",
    request = null,
    auth = null,
  } = options;

  const normalizedCount = Math.min(Math.max(Number(count ?? 5) || 5, 1), 10);
  const normalizedCategory = normalizeQuestionCategory(category);
  const targetModel = normalizeAiModel(model, DEFAULT_AI_MODEL);

  const generatedList = await generateAiQuestionsWithGemini(
    db,
    env,
    optionalTopic,
    optionalLevel,
    normalizedCount,
    targetModel,
    { ctx: options.ctx || null }
  );

  const existingGlossarySet = await getExistingGlossaryNormalizedSetFromKv(env, options.ctx || null);
  const createdQuestions = [];
  let lastTotal = 0;
  let totalNewlyRegisteredGlossary = 0;

  for (let idx = 0; idx < generatedList.length; idx++) {
    const genItem = generatedList[idx];
    const validated = validateCreateQuestionBody(
      {
        ...genItem,
        category: normalizedCategory,
      },
      {
        defaultAuthorKey,
        allowCustomIdNo: false,
      },
      request,
      auth
    );

    if (!validated.error) {
      const qData = validated.data;
      if (Array.isArray(qData.options) && qData.options.length >= 2) {
        const correctText = qData.options[qData.answer];
        const others = qData.options.filter((_, optIdx) => optIdx !== qData.answer);
        for (let j = others.length - 1; j > 0; j--) {
          const k = Math.floor(Math.random() * (j + 1));
          [others[j], others[k]] = [others[k], others[j]];
        }
        const targetIdx = Math.floor(Math.random() * qData.options.length);
        const shuffledOptions = [...others];
        shuffledOptions.splice(targetIdx, 0, correctText);
        qData.options = shuffledOptions;
        qData.answer = targetIdx;
        if (qData.explain) {
          qData.explain = qData.explain.replace(
            /정답은\s*[1-4]번(입니다|이다|\.)?/g,
            (m, suffix = "") => `정답은 ${targetIdx + 1}번${suffix}`
          );
        }
      }
      const created = await insertQuestionToDb(db, qData, {
        existingGlossaryNormalizedSet: existingGlossarySet,
      });
      createdQuestions.push(created.question);
      lastTotal = created.total;
      totalNewlyRegisteredGlossary += Number(created.newlyRegisteredTermsCount ?? 0);
    }
  }

  if (createdQuestions.length === 0) {
    const err = new Error("AI가 생성한 문제를 검증하거나 등록하는 데 실패했습니다.");
    err.status = 400;
    err.raw = generatedList;
    throw err;
  }

  if (createdQuestions.length > 0) {
    await recordQuestionsMutationInKv(env, options.ctx || null, {
      action: "ai_generate",
      upsertedQuestions: createdQuestions,
      totalCount: lastTotal,
      syncedBy: defaultAuthorKey || "ai-generator",
    });
    if (totalNewlyRegisteredGlossary > 0) {
      await recordGlossaryMutationInKv(env, options.ctx || null, {
        action: "ai_question_glossary_extract",
        fullRefresh: true,
        syncedBy: defaultAuthorKey || "ai-generator",
      });
    }
  }

  return {
    category: normalizedCategory,
    categoryLabel: getCategoryLabel(normalizedCategory),
    generatedCount: createdQuestions.length,
    model: targetModel,
    total: lastTotal,
    questions: createdQuestions,
  };
}

async function generateStudyInfoWithGemini(
  db,
  env,
  questionsMissingStudyInfo,
  model = null,
  options = {}
) {
  const apiKey = env.GEMINI_API_KEY || env.GOOGLE_API_KEY;
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY 또는 GOOGLE_API_KEY 환경 변수가 설정되어 있지 않습니다.");
    err.status = 500;
    throw err;
  }

  const items = (Array.isArray(questionsMissingStudyInfo) ? questionsMissingStudyInfo : [])
    .filter((item) => item && String(item.id || "").trim() && String(item.q || "").trim())
    .slice(0, 20);

  const explicitModel = String(model || "").trim();
  let targetModel = explicitModel ? normalizeAiModel(explicitModel, DEFAULT_AI_MODEL) : "";
  if (!targetModel) {
    const cfgRes = await getAutoConfigsBundleCached(env, options?.ctx || null).catch(() => null);
    targetModel = normalizeAiModel(cfgRes?.configs?.studyInfo?.model, "");
    if (!targetModel) {
      targetModel = normalizeAiModel(cfgRes?.configs?.ai?.model, DEFAULT_AI_MODEL);
    }
  }
  targetModel = normalizeAiModel(targetModel, DEFAULT_AI_MODEL);

  if (items.length === 0) {
    return { generatedCount: 0, entries: [], model: targetModel };
  }

  const questionsBlock = items
    .map((item, idx) => {
      const optionsText = Array.isArray(item.options)
        ? item.options.map((opt, oIdx) => `  (${oIdx + 1}) ${opt}`).join("\n")
        : "";
      return [
        `[문항 ${idx + 1}]`,
        `id: ${item.id}`,
        `주제(topic): ${item.topic || ""}`,
        `난이도(level): ${item.level || "중"}`,
        `문제(q): ${item.q || ""}`,
        optionsText ? `보기:\n${optionsText}` : "",
        item.explain ? `참고 해설(정답 노출 금지): ${item.explain}` : "",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n\n---\n\n");

  const prompt = `아래의 주택 경매 권리분석 퀴즈 문항들에 대해, 사용자가 문제를 풀기 전 카드 한 화면에서 읽을 수 있는 핵심 '학습하기 정보(studyInfo)'를 각각 작성해 주세요.

작성 규칙:
1. 각 문항의 id를 정확히 유지하여 JSON 배열로 반환하세요.
2. 분량은 문항당 150~280자 내외로, 카드 한 화면에 깔끔하게 들어오도록 핵심 법리·판례 기준·체크포인트 2~4가지를 간명하게 요약하세요.
3. 사용자가 문제를 스스로 추론해 풀 수 있도록 개념과 판단 기준만 안내하고, **절대 정답 보기 번호(예: 1번, 2번 등)나 "정답은 ~이다" 같은 직접적인 정답 스포일러를 포함하지 마세요.**
4. 대한민국 주택임대차보호법, 민사집행법 등 현행 법리에 부합하는 정확한 내용만 작성하세요.

대상 문항:
${questionsBlock}`;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });

  let interaction;
  try {
    interaction = await callGeminiWithRetryAndFallback(
      async (modelToUse) => {
        return await ai.interactions.create({
          model: modelToUse,
          input: prompt,
          system_instruction:
            "당신은 대한민국 부동산 경매 권리분석 전문 강사입니다. 학습자가 퀴즈를 풀기 전 카드 화면에서 핵심 개념을 빠르게 학습할 수 있도록 정확한 학습 요약(studyInfo)을 지정된 JSON 배열 스키마로만 응답하세요. 정답 번호를 직접 노출하지 마세요.",
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", description: "원본 문항 ID" },
                  studyInfo: {
                    type: "string",
                    description: "문제를 풀기 전 카드 화면에 표시할 핵심 학습하기 정보 (정답 번호 스포일러 금지)",
                  },
                  terms: {
                    type: "array",
                    items: { type: "string" },
                    description: "문항 및 학습 정보에 등장하는 핵심 경매·법률 용어명 목록 (설명 없이 용어명만)",
                  },
                },
                required: ["id", "studyInfo"],
              },
            },
          },
        });
      },
      targetModel,
      DEFAULT_AI_MODEL
    );
  } catch (apiErr) {
    const err = new Error(`Gemini API 호출 실패: ${apiErr instanceof Error ? apiErr.message : String(apiErr)}`);
    if (apiErr && typeof apiErr === "object" && typeof apiErr.status === "number") {
      err.status = apiErr.status;
    }
    throw err;
  }

  const textContent = interaction?.output_text;
  if (!textContent) {
    throw new Error("Gemini API에서 학습 정보 응답 텍스트를 받지 못했습니다.");
  }

  let cleaned = textContent.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3);
  }
  cleaned = cleaned.trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (parseErr) {
    throw new Error(`Gemini 학습 정보 응답 JSON 파싱 실패: ${parseErr.message}`);
  }

  if (!Array.isArray(parsed)) {
    if (parsed && typeof parsed === "object" && (parsed.studyInfo || parsed.study_info)) {
      parsed = [parsed];
    } else {
      throw new Error("Gemini 학습 정보 응답이 JSON 배열 형식이 아닙니다.");
    }
  }

  const validIds = new Set(items.map((item) => String(item.id)));
  const entryMap = new Map();
  for (let i = 0; i < parsed.length; i++) {
    const row = parsed[i];
    if (!row || typeof row !== "object") continue;
    let id = String(row.id ?? "").trim();
    if (!id && items.length === 1 && i === 0) {
      id = String(items[0].id);
    }
    const studyInfo = String(row.studyInfo ?? row.study_info ?? "").trim();
    const rowTerms = Array.isArray(row.terms)
      ? row.terms.map((t) => String(t ?? "").trim()).filter(Boolean).slice(0, 20)
      : [];
    if (id && validIds.has(id) && studyInfo) {
      entryMap.set(id, { id, studyInfo, terms: rowTerms });
    }
  }

  const entries = Array.from(entryMap.values());
  if (entries.length > 0) {
    const existingGlossarySet = await getExistingGlossaryNormalizedSetFromKv(env, options?.ctx || null);
    let newlyRegisteredGlossaryCount = 0;
    await updateQuestionStudyInfoBatchInDb(db, entries, {
      existingGlossaryNormalizedSet: existingGlossarySet,
      onGlossaryInserted: (reg) => {
        newlyRegisteredGlossaryCount += Number(reg?.insertedCount ?? 0);
      },
    });
    await recordQuestionsMutationInKv(env, options?.ctx || null, {
      action: "study_info_update",
      studyInfoEntries: entries,
      syncedBy: "study-info-generator",
    });
    if (newlyRegisteredGlossaryCount > 0) {
      await recordGlossaryMutationInKv(env, options?.ctx || null, {
        action: "study_info_glossary_extract",
        fullRefresh: true,
        syncedBy: "study-info-generator",
      });
    }
  }

  return {
    generatedCount: entries.length,
    entries,
    model: targetModel,
  };
}

async function enrichQuestionsWithStudyInfo(db, env, questions, options = {}) {
  if (!Array.isArray(questions) || questions.length === 0) {
    return questions;
  }
  const apiKey = env.GEMINI_API_KEY || env.GOOGLE_API_KEY;
  if (!apiKey) {
    return questions;
  }

  const maxBatch = Math.min(Math.max(Number(options.maxBatch ?? 10) || 10, 1), 20);
  const missing = questions
    .filter((q) => q && !String(q.studyInfo ?? "").trim())
    .slice(0, maxBatch);

  if (missing.length === 0) {
    return questions;
  }

  try {
    const result = await generateStudyInfoWithGemini(db, env, missing, options.model || null, {
      ctx: options.ctx || null,
    });
    if (!result.entries || result.entries.length === 0) {
      return questions;
    }
    const generatedMap = new Map(result.entries.map((entry) => [String(entry.id), entry.studyInfo]));
    return questions.map((q) => {
      const gen = generatedMap.get(String(q.id));
      return gen ? { ...q, studyInfo: gen } : q;
    });
  } catch (err) {
    console.warn("Auto studyInfo generation warning:", err);
    return questions;
  }
}

async function generateGlossaryTermWithGemini(db, env, rawTerm, { context = "", model = null } = {}) {
  const apiKey = env.GEMINI_API_KEY || env.GOOGLE_API_KEY;
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY 또는 GOOGLE_API_KEY 환경 변수가 설정되어 있지 않습니다.");
    err.status = 500;
    throw err;
  }

  const { term } = validateGlossaryTermInput(rawTerm);
  const cleanContext = String(context ?? "").trim().slice(0, 500);
  const targetModel = normalizeAiModel(model, "gemini-helium");

  const prompt = `사용자가 부동산 경매·권리분석 학습 중 아래 용어의 의미가 어려워 용어 사전을 요청했습니다.
초보자도 정확하고 쉽게 이해하고 학습할 수 있도록 용어 해설 데이터를 작성해 주세요.

요청 용어: ${term}
${cleanContext ? `함께 전달된 문맥/문제: ${cleanContext}` : ""}

작성 규칙:
1. 대한민국 부동산 경매, 민사집행법, 주택·상가건물 임대차보호법, 민법 등 현행 법리에 부합하는 정확한 내용만 작성하세요.
2. category는 "권리분석", "임대차", "경매절차", "등기·물권", "세금·배당", "일반 법률" 중 가장 알맞은 하나를 선택하세요.
3. summary: 한 문장(50~90자)의 명확한 핵심 정의
4. meaning: 정확한 법률적·실무적 개념 설명 (120~240자)
5. easyExplanation: 비유나 쉬운 표현을 활용해 초보자가 한 번에 이해할 수 있는 쉬운 풀이 (120~240자)
6. auctionPoint: 경매 입찰·권리분석 실전에서 꼭 체크해야 할 핵심 포인트 (100~200자)
7. example: 실제 경매 상황에서 어떻게 적용되는지 구체적인 짧은 사례 (80~180자)
8. relatedTerms: 함께 공부하면 좋은 연관 경매·법률 용어 2~4개 배열`;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });

  let interaction;
  try {
    interaction = await callGeminiWithRetryAndFallback(
      async (modelToUse) => {
        return await ai.interactions.create({
          model: modelToUse,
          input: prompt,
          system_instruction:
            "당신은 대한민국 부동산 경매 및 권리분석 전문 강사입니다. 학습자가 어려운 법률·경매 용어를 직관적으로 이해할 수 있도록 정확한 한국어 용어 해설을 지정된 JSON 객체 스키마로만 응답하세요.",
          store: false,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                term: { type: "string", description: "정식 용어명" },
                category: { type: "string", description: "용어 분류" },
                summary: { type: "string", description: "한 줄 핵심 요약" },
                meaning: { type: "string", description: "정확한 개념 설명" },
                easyExplanation: { type: "string", description: "초보자용 쉬운 풀이 및 비유" },
                auctionPoint: { type: "string", description: "경매 실전 핵심 체크포인트" },
                example: { type: "string", description: "구체적인 실전 사례" },
                relatedTerms: {
                  type: "array",
                  items: { type: "string" },
                  description: "연관 용어 목록 (2~4개)",
                },
              },
              required: [
                "term",
                "category",
                "summary",
                "meaning",
                "easyExplanation",
                "auctionPoint",
                "example",
                "relatedTerms",
              ],
            },
          },
        });
      },
      targetModel,
      DEFAULT_AI_MODEL
    );
  } catch (apiErr) {
    const err = new Error(
      `Gemini API 호출 실패: ${apiErr instanceof Error ? apiErr.message : String(apiErr)}`
    );
    if (apiErr && typeof apiErr === "object" && typeof apiErr.status === "number") {
      err.status = apiErr.status;
    }
    throw err;
  }

  const textContent = interaction?.output_text;
  if (!textContent) {
    throw new Error("Gemini API에서 용어 사전 응답 텍스트를 받지 못했습니다.");
  }

  let cleaned = textContent.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3);
  }
  cleaned = cleaned.trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (parseErr) {
    throw new Error(`Gemini 용어 사전 응답 JSON 파싱 실패: ${parseErr.message}`);
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Gemini 용어 사전 응답이 JSON 객체 형식이 아닙니다.");
  }

  const saved = await upsertGlossaryTermToDb(db, {
    term,
    category: parsed.category || "부동산 경매",
    summary: parsed.summary || "",
    meaning: parsed.meaning || "",
    easyExplanation: parsed.easyExplanation || parsed.easy_explanation || "",
    auctionPoint: parsed.auctionPoint || parsed.auction_point || "",
    example: parsed.example || "",
    relatedTerms: Array.isArray(parsed.relatedTerms) ? parsed.relatedTerms : [],
    source: "ai",
    model: targetModel,
    incrementLookup: true,
  });

  return saved;
}

async function generateGlossaryDescriptionsBatchWithGemini(
  db,
  env,
  missingTermRows,
  model = null,
  options = {}
) {
  const apiKey = env.GEMINI_API_KEY || env.GOOGLE_API_KEY;
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY 또는 GOOGLE_API_KEY 환경 변수가 설정되어 있지 않습니다.");
    err.status = 500;
    throw err;
  }

  const items = (Array.isArray(missingTermRows) ? missingTermRows : [])
    .filter((item) => item && String(item.term || "").trim())
    .slice(0, 50);

  const explicitModel = String(model || "").trim();
  let targetModel = explicitModel ? normalizeAiModel(explicitModel, DEFAULT_AI_MODEL) : "";
  if (!targetModel) {
    const cfgRes = await getAutoConfigsBundleCached(env, options?.ctx || null).catch(() => null);
    targetModel = normalizeAiModel(cfgRes?.configs?.glossary?.model, DEFAULT_AI_MODEL);
  }
  targetModel = normalizeAiModel(targetModel, DEFAULT_AI_MODEL);

  if (items.length === 0) {
    return { generatedCount: 0, items: [], model: targetModel };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });

  const CHUNK_SIZE = 10;
  const savedItems = [];

  for (let start = 0; start < items.length; start += CHUNK_SIZE) {
    const chunk = items.slice(start, start + CHUNK_SIZE);
    const termsBlock = chunk
      .map((item, idx) => `${idx + 1}. ${item.term}${item.category ? ` (분류 힌트: ${item.category})` : ""}`)
      .join("\n");

    const prompt = `아래의 부동산 경매·법률 용어 목록에 대해, 초보자도 쉽고 정확하게 이해할 수 있는 학습용 용어 사전 해설을 각각 작성해 주세요.

대상 용어 목록:
${termsBlock}

작성 규칙:
1. 각 용어명(term)을 입력과 정확히 일치시켜 JSON 배열로 반환하세요.
2. category는 "권리분석", "임대차", "경매절차", "등기·물권", "세금·배당", "일반 법률" 중 가장 알맞은 하나를 선택하세요.
3. summary: 한 문장(50~90자)의 명확한 핵심 정의
4. meaning: 대한민국 현행 법리에 부합하는 정확한 개념 설명 (120~240자)
5. easyExplanation: 비유나 쉬운 표현을 활용해 초보자가 한 번에 이해할 수 있는 쉬운 풀이 (120~240자)
6. auctionPoint: 경매 입찰·권리분석 실전에서 꼭 체크해야 할 핵심 포인트 (100~200자)
7. example: 실제 경매 상황에서 어떻게 적용되는지 구체적인 짧은 사례 (80~180자)
8. relatedTerms: 함께 공부하면 좋은 연관 경매·법률 용어 2~4개 배열`;

    let interaction;
    try {
      interaction = await callGeminiWithRetryAndFallback(
        async (modelToUse) => {
          return await ai.interactions.create({
            model: modelToUse,
            input: prompt,
            system_instruction:
              "당신은 대한민국 부동산 경매 및 권리분석 전문 강사입니다. 요청된 모든 용어에 대해 정확한 한국어 용어 해설을 지정된 JSON 배열 스키마로만 응답하세요.",
            store: false,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    term: { type: "string", description: "원본 용어명" },
                    category: { type: "string", description: "용어 분류" },
                    summary: { type: "string", description: "한 줄 핵심 요약" },
                    meaning: { type: "string", description: "정확한 개념 설명" },
                    easyExplanation: { type: "string", description: "초보자용 쉬운 풀이 및 비유" },
                    auctionPoint: { type: "string", description: "경매 실전 핵심 체크포인트" },
                    example: { type: "string", description: "구체적인 실전 사례" },
                    relatedTerms: {
                      type: "array",
                      items: { type: "string" },
                      description: "연관 용어 목록 (2~4개)",
                    },
                  },
                  required: [
                    "term",
                    "category",
                    "summary",
                    "meaning",
                    "easyExplanation",
                    "auctionPoint",
                    "example",
                    "relatedTerms",
                  ],
                },
              },
            },
          });
        },
        targetModel,
        DEFAULT_AI_MODEL
      );
    } catch (apiErr) {
      const err = new Error(
        `Gemini API 호출 실패: ${apiErr instanceof Error ? apiErr.message : String(apiErr)}`
      );
      if (apiErr && typeof apiErr === "object" && typeof apiErr.status === "number") {
        err.status = apiErr.status;
      }
      throw err;
    }

    const textContent = interaction?.output_text;
    if (!textContent) {
      throw new Error("Gemini API에서 용어 사전 일괄 생성 응답 텍스트를 받지 못했습니다.");
    }

    let cleaned = textContent.trim();
    if (cleaned.startsWith("```json")) {
      cleaned = cleaned.slice(7);
    } else if (cleaned.startsWith("```")) {
      cleaned = cleaned.slice(3);
    }
    if (cleaned.endsWith("```")) {
      cleaned = cleaned.slice(0, -3);
    }
    cleaned = cleaned.trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (parseErr) {
      throw new Error(`Gemini 용어 사전 일괄 응답 JSON 파싱 실패: ${parseErr.message}`);
    }

    if (!Array.isArray(parsed)) {
      if (parsed && typeof parsed === "object" && parsed.term) {
        parsed = [parsed];
      } else {
        throw new Error("Gemini 용어 사전 일괄 응답이 JSON 배열 형식이 아닙니다.");
      }
    }

    const itemByNormalized = new Map(
      chunk.map((item) => [normalizeGlossaryTermKey(item.term), item])
    );

    for (let i = 0; i < parsed.length; i++) {
      const row = parsed[i];
      if (!row || typeof row !== "object") continue;
      const rawTerm = String(row.term ?? "").trim();
      const matchedOriginal =
        itemByNormalized.get(normalizeGlossaryTermKey(rawTerm)) ||
        (chunk.length === 1 && i === 0 ? chunk[0] : null);
      if (!matchedOriginal) continue;

      const summary = String(row.summary ?? "").trim();
      const meaning = String(row.meaning ?? "").trim();
      if (!summary || !meaning) continue;

      const saved = await upsertGlossaryTermToDb(db, {
        term: matchedOriginal.term,
        category: row.category || matchedOriginal.category || "부동산 경매",
        summary,
        meaning,
        easyExplanation: row.easyExplanation || row.easy_explanation || "",
        auctionPoint: row.auctionPoint || row.auction_point || "",
        example: row.example || "",
        relatedTerms: Array.isArray(row.relatedTerms) ? row.relatedTerms : [],
        source: "ai",
        model: targetModel,
        incrementLookup: false,
      });
      if (saved) {
        savedItems.push(saved);
      }
    }
  }

  return {
    generatedCount: savedItems.length,
    items: savedItems,
    model: targetModel,
  };
}

async function executeAnonymousUserCleanupBatch(
  db,
  env,
  {
    inactiveDays = 7,
    batchSize = 20,
    dryRun = false,
    maxPages = 10,
    perPage = 200,
    nowMs = Date.now(),
  } = {}
) {
  const supabaseUrl = String(env?.SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
  const serviceRoleKey = String(env?.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  if (!supabaseUrl || !serviceRoleKey) {
    const err = new Error(
      "SUPABASE_URL 또는 SUPABASE_SERVICE_ROLE_KEY 환경변수가 설정되어 있지 않아 익명 사용자 정리 배치를 실행할 수 없습니다."
    );
    err.status = 503;
    throw err;
  }

  const safeInactiveDays = Math.min(365, Math.max(1, Math.trunc(Number(inactiveDays) || 7)));
  const safeBatchSize = Math.min(200, Math.max(1, Math.trunc(Number(batchSize) || 20)));
  const safeMaxPages = Math.min(50, Math.max(1, Math.trunc(Number(maxPages) || 10)));
  const safePerPage = Math.min(1000, Math.max(1, Math.trunc(Number(perPage) || 200)));
  const safeNowMs = Number.isFinite(nowMs) ? nowMs : Date.now();
  const cutoffMs = safeNowMs - safeInactiveDays * 24 * 60 * 60 * 1000;
  const cutoffAt = new Date(cutoffMs).toISOString();

  let scannedUsers = 0;
  let scannedAnonymousUsers = 0;
  let pagesScanned = 0;
  let stoppedEarlyByPageCap = false;
  const authStaleCandidates = [];
  const seenCandidateIds = new Set();

  let page = 1;
  while (page <= safeMaxPages) {
    const pageRes = await listSupabaseAuthUsersPage(env, { page, perPage: safePerPage });
    if (!pageRes.ok) {
      const err = new Error(
        `Supabase Auth 사용자 목록 조회에 실패했습니다. (${pageRes.reason || "LIST_FAILED"}${pageRes.status ? `, HTTP ${pageRes.status}` : ""})`
      );
      err.status = pageRes.reason === "SERVICE_ROLE_KEY_NOT_CONFIGURED" ? 503 : 502;
      throw err;
    }

    pagesScanned += 1;
    const users = Array.isArray(pageRes.users) ? pageRes.users : [];
    scannedUsers += users.length;

    for (const user of users) {
      if (!isStrictSupabaseAnonymousUser(user, env)) {
        continue;
      }
      scannedAnonymousUsers += 1;
      const userId = String(user.id ?? "").trim();
      if (!userId || seenCandidateIds.has(userId)) {
        continue;
      }
      const lastAuthActiveMs = getSupabaseUserLastActiveMs(user);
      if (lastAuthActiveMs === null || lastAuthActiveMs > cutoffMs) {
        continue;
      }
      seenCandidateIds.add(userId);
      authStaleCandidates.push({
        userKey: userId,
        createdAt: user.created_at || null,
        lastSignInAt: user.last_sign_in_at || null,
        updatedAt: user.updated_at || null,
        lastAuthActiveAt: new Date(lastAuthActiveMs).toISOString(),
      });
    }

    if (authStaleCandidates.length >= safeBatchSize * 3) {
      stoppedEarlyByPageCap = users.length > 0;
      break;
    }
    if (users.length === 0) {
      break;
    }
    const reachedLastPage =
      pageRes.lastPage !== null
        ? page >= pageRes.lastPage
        : pageRes.nextPage === null && users.length < safePerPage;
    if (reachedLastPage) {
      break;
    }
    const nextPage = pageRes.nextPage !== null ? pageRes.nextPage : page + 1;
    if (nextPage <= page) {
      break;
    }
    if (page >= safeMaxPages) {
      stoppedEarlyByPageCap = true;
      break;
    }
    page = nextPage;
  }

  const recentD1Set =
    authStaleCandidates.length > 0
      ? await filterUserKeysWithRecentD1Activity(
          db,
          authStaleCandidates.map((c) => c.userKey),
          cutoffMs
        )
      : new Set();

  const skippedRecentD1UserKeys = [];
  const eligibleCandidates = [];
  for (const candidate of authStaleCandidates) {
    if (recentD1Set.has(candidate.userKey)) {
      skippedRecentD1UserKeys.push(candidate.userKey);
    } else {
      eligibleCandidates.push(candidate);
    }
  }

  const targets = eligibleCandidates.slice(0, safeBatchSize);
  const hasMoreCandidates =
    eligibleCandidates.length > safeBatchSize || stoppedEarlyByPageCap;

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      inactiveDays: safeInactiveDays,
      batchSize: safeBatchSize,
      cutoffAt,
      pagesScanned,
      scannedUsers,
      scannedAnonymousUsers,
      authStaleCandidatesCount: authStaleCandidates.length,
      skippedRecentD1Count: skippedRecentD1UserKeys.length,
      targetCount: targets.length,
      deletedCount: 0,
      supabaseDeletedCount: 0,
      d1DeletedRowsCount: 0,
      failedCount: 0,
      hasMoreCandidates,
      targets,
      deletedUserKeys: [],
      errors: [],
    };
  }

  let deletedCount = 0;
  let supabaseDeletedCount = 0;
  let d1DeletedRowsCount = 0;
  const deletedUserKeys = [];
  const deletedUsers = [];
  const errors = [];

  for (const target of targets) {
    const authCleanup = await deleteSupabaseAuthUser(target.userKey, env, {
      onlyAnonymous: true,
    });
    if (!authCleanup.deleted && authCleanup.reason !== "USER_NOT_FOUND") {
      errors.push({
        userKey: target.userKey,
        stage: "supabase_auth",
        reason: authCleanup.reason || "UNKNOWN",
        ...(authCleanup.status ? { status: authCleanup.status } : {}),
      });
      continue;
    }

    try {
      const d1Result = await deleteUserInDb(db, target.userKey);
      cachedUserAdModeMap.delete(target.userKey);
      if (
        Array.isArray(d1Result?.affectedCommentQuestionIds) &&
        d1Result.affectedCommentQuestionIds.length > 0
      ) {
        invalidateQuestionCommentCache(d1Result.affectedCommentQuestionIds);
      }

      deletedCount += 1;
      if (authCleanup.deleted) {
        supabaseDeletedCount += 1;
      }
      const d1Rows = Number(d1Result?.deletedCount ?? 0);
      d1DeletedRowsCount += d1Rows;
      deletedUserKeys.push(target.userKey);
      deletedUsers.push({
        userKey: target.userKey,
        lastAuthActiveAt: target.lastAuthActiveAt,
        supabaseDeleted: Boolean(authCleanup.deleted),
        ...(authCleanup.reason ? { supabaseReason: authCleanup.reason } : {}),
        d1DeletedRows: d1Rows,
      });
    } catch (d1Err) {
      errors.push({
        userKey: target.userKey,
        stage: "d1_cleanup",
        reason: d1Err instanceof Error ? d1Err.message : String(d1Err),
      });
    }
  }

  return {
    ok: true,
    dryRun: false,
    inactiveDays: safeInactiveDays,
    batchSize: safeBatchSize,
    cutoffAt,
    pagesScanned,
    scannedUsers,
    scannedAnonymousUsers,
    authStaleCandidatesCount: authStaleCandidates.length,
    skippedRecentD1Count: skippedRecentD1UserKeys.length,
    targetCount: targets.length,
    deletedCount,
    supabaseDeletedCount,
    d1DeletedRowsCount,
    failedCount: errors.length,
    hasMoreCandidates,
    deletedUserKeys,
    deletedUsers,
    errors,
  };
}

async function executeGlossaryAutoCollectionTask(
  db,
  env,
  {
    batchSize = 5,
    model = DEFAULT_AI_MODEL,
    extractFromQuestions = true,
    sinceUpdatedAt = null,
    ctx = null,
    fresh = false,
  } = {}
) {
  let extractedCount = 0;
  let scannedQuestions = 0;

  if (extractFromQuestions !== false) {
    const [questionsRes, existingGlossarySet] = !fresh
      ? await Promise.all([
          getQuestionsKvWithUnsyncedDelta(env, ctx),
          getExistingGlossaryNormalizedSetFromKv(env, ctx),
        ])
      : [null, null];
    const preloadedQuestions =
      !fresh && Array.isArray(questionsRes?.questions) ? questionsRes.questions : null;

    let offset = 0;
    const pageLimit = 1000;
    while (offset < 10000) {
      const scanRes = await extractAndRegisterGlossaryTermsFromAllQuestionsInDb(db, {
        limit: pageLimit,
        offset,
        dryRun: false,
        sinceUpdatedAt,
        preloadedQuestions,
        existingNormalizedSet: !fresh ? existingGlossarySet : null,
      });
      scannedQuestions += scanRes.scannedQuestions;
      extractedCount += scanRes.newlyRegisteredCount;
      if (scanRes.scannedQuestions < pageLimit) break;
      offset += pageLimit;
    }
  }

  const targets = await getGlossaryTermsMissingDescriptionFromKvOrDb(env, batchSize, ctx, { fresh });
  if (targets.length === 0) {
    return {
      extractedCount,
      scannedQuestions,
      generatedCount: 0,
      items: [],
      model: normalizeAiModel(model, DEFAULT_AI_MODEL),
      message: "설명이 비어 있는 용어가 없습니다.",
    };
  }

  const genRes = await generateGlossaryDescriptionsBatchWithGemini(db, env, targets, model, { ctx });
  return {
    extractedCount,
    scannedQuestions,
    generatedCount: genRes.generatedCount,
    items: genRes.items,
    model: genRes.model,
  };
}

async function lookupOrGenerateGlossaryTerm(
  db,
  env,
  {
    term,
    context = "",
    model = null,
    autoGenerate = true,
    forceRefresh = false,
    isAdmin = false,
    fresh = false,
    ctx = null,
  }
) {
  const validated = validateGlossaryTermInput(term);
  const shouldForce = Boolean(forceRefresh && isAdmin);

  let existing = null;
  let dataSource = "db";

  if (!shouldForce && !fresh) {
    const bundleRes = await getKvGlossaryBundleCached(env, ctx);
    if (Array.isArray(bundleRes.items)) {
      const matched = bundleRes.items.find(
        (item) =>
          normalizeGlossaryTermKey(
            item?.normalizedTerm ?? item?.term_normalized ?? item?.term ?? ""
          ) === validated.normalized
      );
      if (matched && glossaryItemHasDescription(matched)) {
        existing = { ...matched };
        dataSource = bundleRes.source.startsWith("kv") ? "kv" : "db";
      } else if (matched) {
        dataSource = bundleRes.source.startsWith("kv") ? "kv" : "db";
      }
    }
  }

  if (!existing) {
    const dbRow = await getGlossaryTermFromDb(db, validated.term, { incrementLookup: false });
    if (dbRow) {
      existing = dbRow;
      dataSource = "db";
    }
  }

  if (!shouldForce && existing && existing.hasDescription) {
    const nextLookupCount = Number(existing.lookupCount ?? 0) + 1;
    existing.lookupCount = nextLookupCount;
    if (cachedGlossaryBundleSnapshot && Array.isArray(cachedGlossaryBundleSnapshot.items)) {
      const idx = cachedGlossaryBundleSnapshot.items.findIndex(
        (item) =>
          normalizeGlossaryTermKey(
            item?.normalizedTerm ?? item?.term_normalized ?? item?.term ?? ""
          ) === validated.normalized
      );
      if (idx >= 0) {
        cachedGlossaryBundleSnapshot.items[idx] = {
          ...cachedGlossaryBundleSnapshot.items[idx],
          lookupCount: nextLookupCount,
        };
      }
    }
    const incPromise = incrementGlossaryLookupCountInDb(db, existing.id);
    if (dataSource === "kv" && ctx && typeof ctx.waitUntil === "function") {
      scheduleKvTask(ctx, incPromise);
    } else {
      await incPromise;
    }
    return {
      found: true,
      cached: true,
      generated: false,
      hasDescription: true,
      dataSource,
      glossary: existing,
    };
  }

  if (!autoGenerate) {
    if (existing) {
      return {
        found: true,
        cached: true,
        generated: false,
        hasDescription: Boolean(existing.hasDescription),
        dataSource,
        glossary: existing,
      };
    }
    return {
      found: false,
      cached: false,
      generated: false,
      dataSource,
      glossary: null,
      term: validated.term,
    };
  }

  const generated = await generateGlossaryTermWithGemini(
    db,
    env,
    existing?.term || validated.term,
    {
      context,
      model,
    }
  );

  if (generated) {
    await recordGlossaryMutationInKv(env, ctx, {
      action: "glossary_ai_generate",
      upsertedItems: [generated],
      syncedBy: "gemini",
    });
  }

  return {
    found: true,
    cached: false,
    generated: true,
    hasDescription: true,
    dataSource: "db",
    model: generated?.model || normalizeAiModel(model, "gemini-helium"),
    glossary: generated,
  };
}

let lastDailyReminderCronPollAtMs = 0;

async function dispatchCommentReplyPushNotification(env, createdComment, pushCtx) {
  if (!env?.DB || !createdComment) {
    console.log("[FCM_DEBUG] isSend: false (missing env.DB or createdComment)");
    return { skipped: true, reason: "missing_env_or_comment" };
  }
  if (createdComment.parentId === null) {
    console.log("[FCM_DEBUG] isSend: false (원글 댓글 등록 - parentId 없음)");
    return { skipped: true, reason: "not_eligible_reply" };
  }
  if (!pushCtx?.parentUserKey) {
    console.log("[FCM_DEBUG] isSend: false (부모 댓글의 작성자 userKey를 찾을 수 없음)");
    return { skipped: true, reason: "no_parent_user_key" };
  }
  if (pushCtx.parentUserKey === createdComment.userKey) {
    console.log("[FCM_DEBUG] isSend: false (본인 댓글에 본인이 작성한 답글 - 자가 답글 제외)", {
      replyUserKey: createdComment.userKey,
      parentUserKey: pushCtx.parentUserKey,
    });
    return { skipped: true, reason: "self_reply" };
  }

  const configured = isFcmConfigured(env);
  console.log("[FCM_DEBUG] isFcmConfigured:", configured);
  if (!configured) {
    console.log("[FCM_DEBUG] isSend: false (Firebase 서비스 계정 환경변수 미설정)");
    return { skipped: true, reason: "fcm_not_configured" };
  }

  try {
    const target = await getCommentReplyPushTargetInDb(env.DB, pushCtx.parentUserKey);
    console.log("[FCM_DEBUG] pushTarget:", {
      parentUserKey: pushCtx.parentUserKey,
      eligible: target.eligible,
      tokensCount: target.tokens?.length ?? 0,
    });
    if (!target.eligible || target.tokens.length === 0) {
      console.log("[FCM_DEBUG] isSend: false (원글 작성자의 comment 알림 비활성화 또는 활성 토큰 0개)");
      return { skipped: true, reason: "opt_out_or_no_active_tokens" };
    }

    const payload = buildCommentReplyPushPayload(env, {
      questionId: createdComment.questionId,
      questionNo: pushCtx.questionNo ?? "",
      category: pushCtx.category || "essential",
      commentId: createdComment.parentId,
      replyId: createdComment.id,
      replyAuthorName: createdComment.authorName || createdComment.nickname || "사용자",
      replyContent: createdComment.content,
    });

    const sendRes = await sendFcmNotificationToTokens(env, {
      tokens: target.tokens,
      notification: payload.notification,
      data: payload.data,
      androidPriority: "high",
    });

    console.log("[FCM_DEBUG] isSend: true (FCM 전송 완료):", JSON.stringify(sendRes));

    if (sendRes.invalidTokens?.length > 0) {
      await deactivateFcmTokensInDb(env.DB, sendRes.invalidTokens).catch(() => 0);
    }

    return sendRes;
  } catch (err) {
    console.log("[FCM_DEBUG] isSend: error:", err instanceof Error ? err.message : String(err));
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function executeDailyQuizReminderPushTask(
  env,
  { force = false, dryRun = false, limit = 300 } = {}
) {
  if (!env?.DB) {
    return { ok: false, skipped: true, reason: "no_db" };
  }

  const rawHour = Number(env?.FCM_REMINDER_KST_HOUR ?? 19);
  const reminderHour = Number.isFinite(rawHour)
    ? Math.min(23, Math.max(0, Math.trunc(rawHour)))
    : 19;
  const nowMs = Date.now();
  const kst = getKstDateAndHourInfo(nowMs);

  if (!force) {
    if (!isFcmConfigured(env)) {
      return { ok: true, skipped: true, reason: "fcm_not_configured", kstDate: kst.kstDate };
    }
    if (kst.kstHour < reminderHour || kst.kstHour >= 23) {
      return {
        ok: true,
        skipped: true,
        reason: "outside_reminder_window",
        kstDate: kst.kstDate,
        kstHour: kst.kstHour,
        reminderHour,
      };
    }
    if (nowMs - lastDailyReminderCronPollAtMs < 15 * 60 * 1000) {
      return { ok: true, skipped: true, reason: "throttled", kstDate: kst.kstDate };
    }
    lastDailyReminderCronPollAtMs = nowMs;
  }

  const candidates = await getDailyReminderPushCandidatesFromDb(env.DB, {
    kstDate: kst.kstDate,
    kstDayStartUtcSqlite: kst.kstDayStartUtcSqlite,
    limit,
  });

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      configured: isFcmConfigured(env),
      kstDate: kst.kstDate,
      kstHour: kst.kstHour,
      reminderHour,
      candidateUserCount: candidates.length,
      candidateTokenCount: candidates.reduce((sum, c) => sum + c.tokens.length, 0),
    };
  }

  if (!isFcmConfigured(env)) {
    return {
      ok: false,
      configured: false,
      skipped: true,
      reason: "fcm_not_configured",
      kstDate: kst.kstDate,
      candidateUserCount: candidates.length,
    };
  }

  if (candidates.length === 0) {
    return {
      ok: true,
      configured: true,
      kstDate: kst.kstDate,
      candidateUserCount: 0,
      sentUserCount: 0,
      sentMessageCount: 0,
      failedMessageCount: 0,
    };
  }

  const payload = buildTodayQuestionReminderPushPayload(env, { category: "essential" });
  const sentUserEntries = [];
  const allInvalidTokens = [];
  let sentMessageCount = 0;
  let failedMessageCount = 0;

  for (const candidate of candidates) {
    const res = await sendFcmNotificationToTokens(env, {
      tokens: candidate.tokens,
      notification: payload.notification,
      data: payload.data,
      androidPriority: "high",
    });
    sentMessageCount += res.sentCount || 0;
    failedMessageCount += res.failedCount || 0;
    if (res.invalidTokens?.length > 0) {
      allInvalidTokens.push(...res.invalidTokens);
    }
    if ((res.sentCount || 0) > 0) {
      sentUserEntries.push({
        userKey: candidate.userKey,
        sentCount: res.sentCount,
      });
    }
  }

  if (allInvalidTokens.length > 0) {
    await deactivateFcmTokensInDb(env.DB, allInvalidTokens).catch(() => 0);
  }
  if (sentUserEntries.length > 0) {
    await recordDailyReminderSentInDb(env.DB, kst.kstDate, sentUserEntries);
  }

  return {
    ok: true,
    configured: true,
    kstDate: kst.kstDate,
    kstHour: kst.kstHour,
    candidateUserCount: candidates.length,
    sentUserCount: sentUserEntries.length,
    sentMessageCount,
    failedMessageCount,
    deactivatedTokenCount: allInvalidTokens.length,
  };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const skipSchemaAutoInit =
      url.pathname === "/api/cache/meta" ||
      url.pathname === "/api/questions/bundle" ||
      url.pathname === "/api/admin/cache/status" ||
      url.pathname === "/api/openapi.json" ||
      (request.method === "POST" &&
        (url.pathname === "/api/admin/glossary/extract-from-questions" ||
          /^\/api\/questions\/[^/]+\/study-info$/.test(url.pathname))) ||
      (request.method === "GET" &&
        (url.pathname === "/api/db/questions" ||
          url.pathname === "/api/questions" ||
          url.pathname === "/api/admin/questions" ||
          url.pathname === "/api/admin/questions/stats" ||
          url.pathname === "/api/admin/questions/ai-auto-config" ||
          url.pathname === "/api/admin/questions/study-info-auto-config" ||
          url.pathname === "/api/glossary" ||
          url.pathname === "/api/admin/glossary" ||
          url.pathname === "/api/admin/glossary/auto-config" ||
          url.pathname === "/api/admin/questions/glossary-auto-config" ||
          /^\/api\/glossary\/[^/]+$/.test(url.pathname) ||
          /^\/api\/(?:db\/)?questions\/[^/]+$/.test(url.pathname)));

    if (env.DB && url.pathname.startsWith("/api/") && !skipSchemaAutoInit) {
      try {
        await ensureQuestionsSchema(env.DB);
      } catch (err) {
        console.warn("D1 schema auto-init warning:", err);
      }
    }

    if (
      env.DB &&
      url.pathname.startsWith("/api/") &&
      url.pathname !== "/api/openapi.json" &&
      !(url.pathname === "/api/admin/cache/sync-kv" && request.method === "POST") &&
      isStartSyncToKvEnabled(env)
    ) {
      await maybeRunStartupKvSync(env);
    }

    if (
      env.DB &&
      url.pathname.startsWith("/api/") &&
      url.pathname !== "/api/openapi.json" &&
      !isIapMemoryCacheLoaded()
    ) {
      const warmupTask = initializeIapProductsCache(env).catch((err) => {
        console.warn("[IAP] cold-start warmup warning:", err?.message || err);
      });
      if (
        url.pathname.startsWith("/api/iap/") ||
        url.pathname.startsWith("/api/payments/") ||
        url.pathname.startsWith("/api/store/") ||
        url.pathname.startsWith("/api/usage/")
      ) {
        await warmupTask;
      } else if (ctx && typeof ctx.waitUntil === "function") {
        ctx.waitUntil(warmupTask);
      }
    }

    if ((url.pathname === "/" || url.pathname === "/docs") && request.method === "GET") {
      const spec = getOpenApiSpec(url.origin);
      return htmlResponse(renderDocsHtml(spec));
    }

    if (
      (url.pathname === "/openapi.json" || url.pathname === "/api/openapi.json") &&
      request.method === "GET"
    ) {
      return jsonResponse(getOpenApiSpec(url.origin));
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return jsonResponse({ ok: true, service: "auction-quiz-api" });
    }

    if (
      (url.pathname === "/api/iap/products" ||
        url.pathname === "/api/payments/products" ||
        url.pathname === "/api/store/products" ||
        url.pathname === "/api/usage/products") &&
      request.method === "GET"
    ) {
      try {
        if (!isIapMemoryCacheLoaded()) {
          await initializeIapProductsCache(env);
        }
        const rawType = String(url.searchParams.get("type") || "").trim().toLowerCase();
        const productType = rawType === "inapp" || rawType === "subscription" ? rawType : null;
        const lang = url.searchParams.get("lang") || null;
        const rawQuotaKey = url.searchParams.get("quotaKey") ?? url.searchParams.get("quota_key") ?? "";
        const quotaKey = rawQuotaKey ? normalizeQuotaKey(rawQuotaKey) : null;
        if (rawQuotaKey && !quotaKey) {
          return jsonResponse(
            { ok: false, error: "quotaKey 형식이 올바르지 않습니다. (영문/숫자/._:- 1~64자)" },
            400
          );
        }

        const cachedItems = getIapMemoryCache({ activeOnly: true, productType }) || [];
        let products = cachedItems.map((item) => formatPublicIapProduct(item, { lang })).filter(Boolean);
        if (quotaKey) {
          products = products.filter(
            (p) => (p.usageLimit?.quotaKey || p.grantRule?.quotaKey) === quotaKey
          );
        }

        const initialQuotaInfo = env.DB
          ? await resolveMinInitialQuotaCountFromDb(env.DB, quotaKey || "default").catch(() => null)
          : null;

        return jsonResponse(
          {
            ok: true,
            source: "memory",
            syncedAt: getIapLastSyncedAt(),
            count: products.length,
            defaultInitialQuota: initialQuotaInfo
              ? {
                  quotaKey: quotaKey || "default",
                  count: initialQuotaInfo.count,
                  limitCount: initialQuotaInfo.count,
                  matchedSku: initialQuotaInfo.matchedSku,
                  source: initialQuotaInfo.source,
                }
              : null,
            products,
          },
          200,
          { "Cache-Control": "public, max-age=30" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "인앱결제 상품 목록을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    const iapDetailMatch = url.pathname.match(/^\/api\/(?:iap|payments|store|usage)\/products\/([^/]+)$/);
    if (iapDetailMatch && request.method === "GET") {
      try {
        if (!isIapMemoryCacheLoaded()) {
          await initializeIapProductsCache(env);
        }
        const sku = decodeURIComponent(iapDetailMatch[1]).trim();
        const lang = url.searchParams.get("lang") || null;
        const cachedItems = getIapMemoryCache({ activeOnly: true }) || [];
        const found = cachedItems.find((item) => item.sku === sku);
        if (!found) {
          return jsonResponse(
            {
              ok: false,
              error: `상품(${sku})을 찾을 수 없습니다.`,
              code: "IAP_PRODUCT_NOT_FOUND",
            },
            404
          );
        }
        return jsonResponse(
          {
            ok: true,
            source: "memory",
            syncedAt: getIapLastSyncedAt(),
            product: formatPublicIapProduct(found, { lang }),
          },
          200,
          { "Cache-Control": "public, max-age=30" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "인앱결제 상품 상세 정보를 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/iap/rules" || url.pathname === "/api/usage/rules") &&
      request.method === "GET"
    ) {
      try {
        if (!isIapMemoryCacheLoaded()) {
          await initializeIapProductsCache(env);
        }
        const rawQuotaKey = url.searchParams.get("quotaKey") ?? url.searchParams.get("quota_key") ?? "";
        const quotaKey = rawQuotaKey ? normalizeQuotaKey(rawQuotaKey) : null;
        if (rawQuotaKey && !quotaKey) {
          return jsonResponse(
            { ok: false, error: "quotaKey 형식이 올바르지 않습니다. (영문/숫자/._:- 1~64자)" },
            400
          );
        }
        const lang = url.searchParams.get("lang") || null;

        const allCached = getIapMemoryCache({ activeOnly: false }) || [];
        const cachedBySku = new Map(allCached.map((item) => [item.sku, item]));
        const ruleMap = new Map();
        const seenMatchedKeys = new Set();

        for (const item of allCached) {
          if (item.status !== "active") continue;
          const pub = formatPublicIapProduct(item, { lang });
          if (!pub) continue;

          const activeOptions = Array.isArray(pub.purchaseOptions) ? pub.purchaseOptions : [];
          const activePlans = Array.isArray(pub.basePlans) ? pub.basePlans : [];

          for (const opt of activeOptions) {
            if (!opt?.purchaseOptionId || !opt.usageLimit) continue;
            const entryKey = `${pub.sku}:${opt.purchaseOptionId}`;
            if (opt.usageLimit.matchedKey) seenMatchedKeys.add(opt.usageLimit.matchedKey);
            ruleMap.set(entryKey, {
              sku: opt.purchaseOptionId,
              parentSku: pub.sku,
              optionId: opt.purchaseOptionId,
              optionType: "purchaseOption",
              productType: pub.productType,
              title: pub.title,
              formattedPrice: opt.formattedPrice || pub.formattedPrice,
              priceMicros: opt.priceMicros ?? pub.priceMicros,
              currency: opt.currency || pub.currency,
              productSynced: true,
              ...opt.usageLimit,
            });
          }

          for (const plan of activePlans) {
            if (!plan?.basePlanId || !plan.usageLimit) continue;
            const entryKey = `${pub.sku}:${plan.basePlanId}`;
            if (plan.usageLimit.matchedKey) seenMatchedKeys.add(plan.usageLimit.matchedKey);
            ruleMap.set(entryKey, {
              sku: plan.basePlanId,
              parentSku: pub.sku,
              optionId: plan.basePlanId,
              basePlanId: plan.basePlanId,
              optionType: "basePlan",
              productType: pub.productType,
              title: pub.title,
              formattedPrice: plan.formattedPrice || pub.formattedPrice,
              priceMicros: plan.priceMicros ?? pub.priceMicros,
              currency: plan.currency || pub.currency,
              productSynced: true,
              ...plan.usageLimit,
            });
          }

          if (pub.usageLimit && ((activeOptions.length === 0 && activePlans.length === 0) || pub.usageLimit.matchedBy === "productId")) {
            if (pub.usageLimit.matchedKey) seenMatchedKeys.add(pub.usageLimit.matchedKey);
            ruleMap.set(pub.sku, {
              sku: pub.sku,
              parentSku: null,
              optionId: null,
              optionType: "product",
              productType: pub.productType,
              title: pub.title,
              formattedPrice: pub.formattedPrice,
              priceMicros: pub.priceMicros,
              currency: pub.currency,
              productSynced: true,
              ...pub.usageLimit,
            });
          }
        }

        if (env.DB) {
          const dbRules = await listIapProductRulesFromDb(env.DB).catch(() => []);
          for (const r of dbRules) {
            if (!r?.sku || !r.isActive) continue;
            if (ruleMap.has(r.sku) || seenMatchedKeys.has(r.sku)) continue;
            const cachedItem = cachedBySku.get(r.sku);
            if (cachedItem && cachedItem.status !== "active") continue;
            const usageLimit = buildPublicUsageLimitFromRule({ ...r, ruleSource: "db_rule" });
            if (!usageLimit) continue;
            ruleMap.set(r.sku, {
              sku: r.sku,
              parentSku: null,
              optionId: null,
              optionType: "rule",
              productType: cachedItem?.productType || null,
              title: cachedItem?.title || r.sku,
              formattedPrice: cachedItem?.formattedPrice || null,
              priceMicros: cachedItem?.priceMicros ?? null,
              currency: cachedItem?.currency || null,
              productSynced: Boolean(cachedItem),
              ...usageLimit,
            });
          }
        }

        let rules = Array.from(ruleMap.values());
        if (quotaKey) {
          rules = rules.filter((r) => r.quotaKey === quotaKey);
        }
        rules.sort((a, b) => a.sku.localeCompare(b.sku));

        const initialQuotaInfo = env.DB
          ? await resolveMinInitialQuotaCountFromDb(env.DB, quotaKey || "default").catch(() => null)
          : null;

        return jsonResponse(
          {
            ok: true,
            syncedAt: getIapLastSyncedAt(),
            count: rules.length,
            defaultInitialQuota: initialQuotaInfo
              ? {
                  quotaKey: quotaKey || "default",
                  count: initialQuotaInfo.count,
                  limitCount: initialQuotaInfo.count,
                  matchedSku: initialQuotaInfo.matchedSku,
                  source: initialQuotaInfo.source,
                }
              : null,
            rules,
          },
          200,
          { "Cache-Control": "public, max-age=30" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "이용상품 규칙 목록을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/iap/quota" || url.pathname === "/api/usage/quota") &&
      request.method === "GET"
    ) {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: auth.error || "로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const rawQuotaKey = url.searchParams.get("quotaKey") ?? url.searchParams.get("quota_key") ?? "";
        const quotaKey = rawQuotaKey ? normalizeQuotaKey(rawQuotaKey) : null;
        if (rawQuotaKey && !quotaKey) {
          return jsonResponse(
            { ok: false, error: "quotaKey 형식이 올바르지 않습니다. (영문/숫자/._:- 1~64자)" },
            400
          );
        }

        const includeLogs = url.searchParams.get("includeLogs") === "true";
        const includeProducts = url.searchParams.get("includeProducts") !== "false";
        const lang = url.searchParams.get("lang") || null;
        const logLimit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20", 10) || 20));
        const [result, subSummary] = await Promise.all([
          getUserUsageQuotaFromDb(env.DB, auth.sub, {
            quotaKey,
            includeLogs,
            logLimit,
          }),
          listUserSubscriptionsFromDb(env.DB, {
            userKey: auth.sub,
            quotaKey,
            includePurchaseToken: false,
          }).catch(() => ({
            isSubscribed: false,
            subscriptionStatus: "none",
            activeSubscription: null,
            activeSubscriptions: [],
            subscriptions: [],
            lastSyncedAt: null,
          })),
        ]);

        let publicProducts = [];
        if (includeProducts) {
          if (!isIapMemoryCacheLoaded()) {
            await initializeIapProductsCache(env).catch(() => null);
          }
          const cachedItems = getIapMemoryCache({ activeOnly: true }) || [];
          publicProducts = cachedItems.map((item) => formatPublicIapProduct(item, { lang })).filter(Boolean);
        }

        const initialCache = new Map();
        const getInitialInfo = async (key) => {
          const k = key || "default";
          if (!initialCache.has(k)) {
            const info = await resolveMinInitialQuotaCountFromDb(env.DB, k).catch(() => null);
            initialCache.set(k, info);
          }
          return initialCache.get(k);
        };

        const enrichedQuotas = await Promise.all(
          result.quotas.map(async (q) => {
            const initInfo = await getInitialInfo(q.quotaKey);
            const matchingProducts = includeProducts
              ? publicProducts
                  .filter((p) => (p.usageLimit?.quotaKey || p.grantRule?.quotaKey) === q.quotaKey)
                  .map((p) => ({
                    sku: p.sku,
                    productType: p.productType,
                    title: p.title,
                    formattedPrice: p.formattedPrice,
                    grantRule: p.grantRule,
                    usageLimit: p.usageLimit,
                  }))
              : [];
            return {
              ...q,
              initialLimitCount: initInfo ? initInfo.count : null,
              limitCount: q.isUnlimited ? null : q.totalGrantedCount,
              ...(includeProducts ? { availableProducts: matchingProducts } : {}),
            };
          })
        );

        const defaultInitialInfo = await getInitialInfo(quotaKey || "default");
        const filteredProducts = quotaKey
          ? publicProducts.filter(
              (p) => (p.usageLimit?.quotaKey || p.grantRule?.quotaKey) === quotaKey
            )
          : publicProducts;

        return jsonResponse(
          {
            ok: true,
            userKey: auth.sub,
            isSubscribed: subSummary.isSubscribed,
            subscriptionStatus: subSummary.subscriptionStatus,
            subscription: subSummary.activeSubscription,
            subscriptions: subSummary.subscriptions,
            subscriptionLastSyncedAt: subSummary.lastSyncedAt,
            ...(quotaKey ? { quota: enrichedQuotas[0] || null } : {}),
            quotas: enrichedQuotas,
            defaultInitialQuota: defaultInitialInfo
              ? {
                  quotaKey: quotaKey || "default",
                  count: defaultInitialInfo.count,
                  limitCount: defaultInitialInfo.count,
                  matchedSku: defaultInitialInfo.matchedSku,
                  source: defaultInitialInfo.source,
                }
              : null,
            ...(includeProducts ? { products: filteredProducts } : {}),
            ...(includeLogs ? { logs: result.logs } : {}),
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "이용 횟수 정보를 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/iap/quota/grant" ||
        url.pathname === "/api/payments/complete" ||
        url.pathname === "/api/usage/grant") &&
      request.method === "POST"
    ) {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      let grantUserKey = null;
      let grantToken = null;
      let grantSku = null;
      let grantProductType = null;
      let grantOrderId = null;
      let grantOptionId = null;
      let grantOfferId = null;
      let grantVerifiedPurchase = null;
      let grantSyncReason = null;
      let grantSyncSource = "quota_grant";
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: auth.error || "결제 반영에는 로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }
        grantUserKey = auth.sub;

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        let sku = String(body.sku ?? body.productId ?? body.product_id ?? "").trim();
        if (sku.length > 150) {
          return jsonResponse({ ok: false, error: "유효한 상품 ID(sku 또는 productId)가 필요합니다." }, 400);
        }
        grantSku = sku || null;

        const purchaseToken = String(body.purchaseToken ?? body.purchase_token ?? "").trim() || null;
        grantToken = purchaseToken;
        const syncReason = String(body.reason ?? body.syncReason ?? body.sync_reason ?? "").trim() || null;
        const syncSource = normalizeIapSyncSource(body.source, syncReason, "quota_grant");
        grantSyncReason = syncReason;
        grantSyncSource = syncSource;
        const allowUnverifiedDev = String(env.ALLOW_UNVERIFIED_IAP_GRANT || "").toLowerCase() === "true";

        if (!purchaseToken && !allowUnverifiedDev) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_TOKEN_REQUIRED",
              error: "결제 검증을 위해 purchaseToken이 필요합니다.",
            },
            400
          );
        }
        if (!sku && allowUnverifiedDev) {
          return jsonResponse({ ok: false, error: "유효한 상품 ID(sku 또는 productId)가 필요합니다." }, 400);
        }

        if (!isIapMemoryCacheLoaded()) {
          await initializeIapProductsCache(env);
        }
        const cachedItems = getIapMemoryCache({ activeOnly: false }) || [];
        let cachedProduct = sku ? cachedItems.find((p) => p.sku === sku) || null : null;
        const rawProductType = String(body.productType ?? body.product_type ?? "").trim().toLowerCase();
        let productType =
          rawProductType === "subscription" || rawProductType === "inapp"
            ? rawProductType
            : cachedProduct?.productType || (sku ? "inapp" : "auto");

        let verificationStatus = "unverified_dev";
        let verifiedOrderId = body.orderId ?? body.order_id ?? null;
        let expiresAtOverride = null;
        let verifiedPurchase = null;

        if (!allowUnverifiedDev) {
          verifiedPurchase = await verifyGooglePlayPurchase(env, {
            sku: sku || null,
            productType,
            purchaseToken,
            requireCompleted: false,
          });
          verificationStatus = "verified";
          sku = sku || String(verifiedPurchase.sku || "").trim();
          productType = verifiedPurchase.productType || (productType === "subscription" ? "subscription" : "inapp");
          verifiedOrderId = verifiedPurchase.orderId || verifiedOrderId;
          expiresAtOverride = verifiedPurchase.expiryTime || null;
          if (!cachedProduct && sku) {
            cachedProduct = cachedItems.find((p) => p.sku === sku) || null;
          }
        }

        if (!sku) {
          return jsonResponse({ ok: false, error: "결제 정보에서 상품 ID(sku)를 확인할 수 없습니다. sku를 함께 전달해 주세요." }, 400);
        }

        const devOptionId =
          String(
            body.purchaseOptionId ??
              body.purchase_option_id ??
              body.basePlanId ??
              body.base_plan_id ??
              body.optionId ??
              body.option_id ??
              ""
          ).trim() || null;
        const resolvedOptionId = verifiedPurchase
          ? verifiedPurchase.purchaseOptionId || verifiedPurchase.basePlanId || null
          : allowUnverifiedDev
            ? devOptionId
            : null;
        const resolvedOfferId = verifiedPurchase?.offerId || null;
        grantSku = sku || null;
        grantProductType = productType || null;
        grantOrderId = verifiedOrderId || null;
        grantOptionId = resolvedOptionId;
        grantOfferId = resolvedOfferId;
        grantVerifiedPurchase = verifiedPurchase;

        // Handle PENDING payments (deferred payment like convenience store/bank): defer acknowledge/:consume and quota grant, save to DB in pending_payment
        const isVerifiedPending = verifiedPurchase
          ? typeof verifiedPurchase.isPending === "boolean"
            ? verifiedPurchase.isPending
            : isPurchasePending(verifiedPurchase.purchaseState)
          : false;
        if (verifiedPurchase && isVerifiedPending) {
          const pendingMsg = "결제 승인 대기 중입니다. 완료되면 자동 반영됩니다.";
          let pendingRecord = null;
          if (purchaseToken || verifiedOrderId) {
            pendingRecord = await upsertIapPurchaseInDb(env.DB, {
              userKey: auth.sub,
              purchaseToken,
              sku,
              productType,
              orderId: verifiedOrderId,
              purchaseOptionId: verifiedPurchase.purchaseOptionId || null,
              basePlanId: verifiedPurchase.basePlanId || null,
              offerId: resolvedOfferId,
              quantity: verifiedPurchase.quantity || 1,
              purchaseState: "PENDING",
              consumptionState: verifiedPurchase.consumptionState ?? null,
              acknowledgementState: verifiedPurchase.acknowledgementState ?? null,
              isCompleted: false,
              status: "pending_payment",
              source: syncReason ? syncSource : "quota_grant_pending",
              reason: syncReason,
              meta: {
                userMessage: pendingMsg,
                ...(verifiedPurchase.subscriptionState ? { subscriptionState: verifiedPurchase.subscriptionState } : {}),
                ...(verifiedPurchase.expiryTime ? { expiryTime: verifiedPurchase.expiryTime } : {}),
              },
            }).catch(() => null);
            if (productType === "subscription" && purchaseToken) {
              await syncVerifiedSubscriptionRecordAndQuota(env, {
                userKey: auth.sub,
                purchaseToken,
                verified: verifiedPurchase,
                skuFallback: sku,
                orderIdFallback: verifiedOrderId,
                source: syncReason ? syncSource : "quota_grant_pending",
                syncReason,
                syncQuota: false,
              }).catch(() => null);
            }
          }

          console.log(`[IAP] 200 OK - PENDING purchase token ${maskPurchaseToken(purchaseToken)} for user ${auth.sub}; acknowledge/:consume deferred`);
          return jsonResponse(
            {
              ok: true,
              status: "pending_payment",
              isPending: true,
              isCompleted: false,
              needsGrant: false,
              purchaseState: "PENDING",
              sku,
              orderId: verifiedOrderId,
              purchaseToken,
              purchaseTokenMasked: maskPurchaseToken(purchaseToken),
              message: pendingMsg,
              userMessage: pendingMsg,
              pendingId: pendingRecord?.id ?? pendingRecord?.pendingId ?? null,
            },
            200
          );
        }

        // Handle CANCELED / REFUNDED / inactive purchases: mark terminal state in iap_purchases & user_subscriptions and reject cleanly
        const isVerifiedCanceled = verifiedPurchase
          ? typeof verifiedPurchase.isCanceled === "boolean"
            ? verifiedPurchase.isCanceled
            : isPurchaseCanceled(verifiedPurchase.purchaseState)
          : false;
        if (verifiedPurchase && isVerifiedCanceled) {
          if (purchaseToken || verifiedOrderId) {
            await upsertIapPurchaseInDb(env.DB, {
              userKey: auth.sub,
              purchaseToken,
              sku,
              productType,
              orderId: verifiedOrderId,
              purchaseOptionId: verifiedPurchase.purchaseOptionId || null,
              basePlanId: verifiedPurchase.basePlanId || null,
              offerId: resolvedOfferId,
              quantity: verifiedPurchase.quantity || 1,
              purchaseState: "CANCELED",
              consumptionState: verifiedPurchase.consumptionState ?? null,
              acknowledgementState: verifiedPurchase.acknowledgementState ?? null,
              isCompleted: false,
              status: "canceled",
              source: syncReason ? syncSource : "quota_grant_canceled",
              reason: syncReason,
              lastErrorCode: "PURCHASE_CANCELED",
              lastError: "취소 또는 환불된 결제 건입니다.",
              meta: {
                ...(verifiedPurchase.subscriptionState ? { subscriptionState: verifiedPurchase.subscriptionState } : {}),
                ...(verifiedPurchase.expiryTime ? { expiryTime: verifiedPurchase.expiryTime } : {}),
              },
            }).catch(() => null);
            if (productType === "subscription" && purchaseToken) {
              const ownership = await checkPurchaseTokenOwnership(env.DB, purchaseToken, auth.sub);
              if (!ownership.conflict) {
                await syncVerifiedSubscriptionRecordAndQuota(env, {
                  userKey: auth.sub,
                  purchaseToken,
                  verified: verifiedPurchase,
                  skuFallback: sku,
                  orderIdFallback: verifiedOrderId,
                  source: syncReason ? syncSource : "quota_grant_canceled",
                  syncReason,
                }).catch(() => null);
              }
            }
          }
          return jsonResponse(
            {
              ok: false,
              code: productType === "subscription" ? "SUBSCRIPTION_NOT_ACTIVE" : "PURCHASE_CANCELED",
              isCanceled: true,
              isCompleted: false,
              purchaseState: verifiedPurchase.purchaseState || "CANCELED",
              subscriptionState: verifiedPurchase.subscriptionState || null,
              error:
                productType === "subscription"
                  ? `구독이 활성 상태가 아닙니다. (state: ${verifiedPurchase.subscriptionState || "UNKNOWN"})`
                  : "취소 또는 환불된 결제 건입니다. 다시 확인해 주세요.",
            },
            400
          );
        }

        // Reject incomplete purchases that are neither PENDING nor PURCHASED
        if (verifiedPurchase && !verifiedPurchase.isCompleted) {
          if (purchaseToken || verifiedOrderId) {
            await upsertIapPurchaseInDb(env.DB, {
              userKey: auth.sub,
              purchaseToken,
              sku,
              productType,
              orderId: verifiedOrderId,
              purchaseOptionId: verifiedPurchase.purchaseOptionId || null,
              basePlanId: verifiedPurchase.basePlanId || null,
              offerId: resolvedOfferId,
              quantity: verifiedPurchase.quantity || 1,
              purchaseState: verifiedPurchase.purchaseState ?? "UNKNOWN",
              consumptionState: verifiedPurchase.consumptionState ?? null,
              acknowledgementState: verifiedPurchase.acknowledgementState ?? null,
              isCompleted: false,
              status: "grant_failed",
              source: syncSource,
              reason: syncReason,
              lastErrorCode: "PURCHASE_NOT_COMPLETED",
              lastError: `결제가 완료된 상태가 아닙니다. (purchaseState: ${verifiedPurchase.purchaseState || "UNKNOWN"})`,
            }).catch(() => null);
          }
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_NOT_COMPLETED",
              purchaseState: verifiedPurchase.purchaseState,
              error: `결제가 완료된 상태가 아닙니다. (purchaseState: ${verifiedPurchase.purchaseState || "UNKNOWN"})`,
            },
            402
          );
        }

        // Look up server-authoritative rule: optionId first if purchased item has an option, else productId (`sku`)
        const rule = await resolveEffectiveIapProductRuleFromDb(env.DB, sku, {
          optionId: resolvedOptionId,
          offerId: resolvedOfferId,
          productType,
        });
        if (!rule || rule.blockedByInactiveRule || !rule.isActive) {
          const targetDesc = resolvedOptionId
            ? `옵션(${resolvedOptionId}) 및 상품(${sku})`
            : `상품(${sku})`;
          const suggestedRuleSku = resolvedOptionId || sku;
          const ruleErrMsg = `${targetDesc}에 대한 이용 횟수 지급 규칙이 등록되어 있지 않거나 비활성 상태입니다. 관리자가 PUT /api/admin/iap/rules/${encodeURIComponent(suggestedRuleSku)} 로 규칙을 등록해 주세요.`;
          if (purchaseToken || verifiedOrderId) {
            await upsertIapPurchaseInDb(env.DB, {
              userKey: auth.sub,
              purchaseToken,
              sku,
              productType,
              orderId: verifiedOrderId,
              purchaseOptionId: verifiedPurchase?.purchaseOptionId || null,
              basePlanId: verifiedPurchase?.basePlanId || null,
              offerId: resolvedOfferId,
              quantity: verifiedPurchase?.quantity || 1,
              purchaseState: verifiedPurchase?.purchaseState ?? null,
              consumptionState: verifiedPurchase?.consumptionState ?? null,
              acknowledgementState: verifiedPurchase?.acknowledgementState ?? null,
              isCompleted: Boolean(verifiedPurchase?.isCompleted),
              status: "grant_failed",
              source: "grant_failed",
              reason: syncReason,
              lastErrorCode: "RULE_NOT_CONFIGURED",
              lastError: ruleErrMsg,
              meta: { suggestedRuleSku },
            }).catch(() => null);
          }
          return jsonResponse(
            {
              ok: false,
              code: "RULE_NOT_CONFIGURED",
              error: ruleErrMsg,
            },
            400
          );
        }

        let selectedOption = null;
        if (verifiedPurchase && cachedProduct) {
          const pubProd = formatPublicIapProduct(cachedProduct);
          if (verifiedPurchase.purchaseOptionId && Array.isArray(pubProd?.purchaseOptions)) {
            selectedOption =
              pubProd.purchaseOptions.find(
                (opt) => opt.purchaseOptionId === verifiedPurchase.purchaseOptionId
              ) || null;
          } else if (verifiedPurchase.basePlanId && Array.isArray(pubProd?.basePlans)) {
            selectedOption =
              pubProd.basePlans.find((plan) => plan.basePlanId === verifiedPurchase.basePlanId) || null;
          }
        }

        const idempotencyKey =
          String(body.idempotencyKey ?? body.idempotency_key ?? "").trim() || null;

        const granted = await grantUserUsageQuotaInDb(env.DB, {
          userKey: auth.sub,
          quotaKey: rule.quotaKey,
          grantType: rule.grantType,
          grantCount: rule.grantCount,
          unlimitedDays: rule.unlimitedDays,
          sku,
          productType,
          purchaseToken,
          orderId: verifiedOrderId,
          idempotencyKey,
          verificationStatus,
          reason: `iap_purchase:${rule.matchedKey || sku}`,
          expiresAtOverride,
          meta: {
            grantType: rule.grantType,
            grantCount: rule.grantCount,
            unlimitedDays: rule.unlimitedDays,
            ruleSource: rule.ruleSource,
            matchedKey: rule.matchedKey || sku,
            matchedBy: rule.matchedBy || "productId",
            ...(resolvedOptionId ? { optionId: resolvedOptionId } : {}),
            ...(verifiedPurchase
              ? {
                  apiSource: verifiedPurchase.apiSource,
                  purchaseOptionId: verifiedPurchase.purchaseOptionId,
                  basePlanId: verifiedPurchase.basePlanId,
                  offerId: verifiedPurchase.offerId,
                  offerTags: verifiedPurchase.offerTags,
                  quantity: verifiedPurchase.quantity,
                  purchaseState: verifiedPurchase.purchaseState ?? null,
                  consumptionState: verifiedPurchase.consumptionState ?? null,
                  acknowledgementState: verifiedPurchase.acknowledgementState ?? null,
                  playCheckedAt: new Date().toISOString(),
                }
              : {}),
          },
        });



        const autoFinalizeEnabled =
          body.autoFinalize !== false &&
          body.auto_finalize !== false &&
          body.autoConsume !== false &&
          body.auto_consume !== false;

        let finalLog = granted.log;
        let playFinalize = {
          attempted: false,
          succeeded: false,
          action: "none",
          status: "skipped",
          retryable: false,
          error: null,
        };

        if (autoFinalizeEnabled && verificationStatus === "verified" && purchaseToken && verifiedPurchase) {
          const logMeta = finalLog?.meta && typeof finalLog.meta === "object" ? finalLog.meta : {};
          const prevCons = normalizeConsumptionState(
            verifiedPurchase.consumptionState ?? logMeta.consumptionState
          );
          const prevAck = normalizeAcknowledgementState(
            verifiedPurchase.acknowledgementState ?? logMeta.acknowledgementState
          );
          const prevRetryCount = Math.max(0, Number(logMeta.playFinalizeRetryCount ?? 0));
          const nowIso = new Date().toISOString();

          if (productType === "subscription") {
            if (prevAck.isAcknowledged) {
              playFinalize = {
                attempted: false,
                succeeded: true,
                action: "acknowledge",
                status: "already_done",
                retryable: false,
                error: null,
              };
              if (finalLog?.id && logMeta.playFinalizeStatus !== "succeeded" && logMeta.playFinalizeStatus !== "already_done") {
                await updatePurchaseLogMetaInDb(env.DB, finalLog.id, {
                  acknowledgementState: verifiedPurchase.acknowledgementState ?? "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED",
                  acknowledgedAt: logMeta.acknowledgedAt || nowIso,
                  playFinalizeStatus: "already_done",
                  playFinalizeError: null,
                  playCheckedAt: nowIso,
                }).catch(() => null);
              }
            } else {
              try {
                const ack = await acknowledgeGooglePlayPurchase(env, {
                  sku: verifiedPurchase.sku || sku,
                  productType: "subscription",
                  purchaseToken,
                });
                verifiedPurchase.acknowledgementState = ack.acknowledgementState;
                playFinalize = {
                  attempted: true,
                  succeeded: true,
                  action: "acknowledge",
                  status: ack.alreadyAcknowledged ? "already_done" : "succeeded",
                  retryable: false,
                  error: null,
                };
                if (finalLog?.id) {
                  const updated = await updatePurchaseLogMetaInDb(env.DB, finalLog.id, {
                    acknowledgementState: ack.acknowledgementState,
                    acknowledgedAt: nowIso,
                    playFinalizeStatus: ack.alreadyAcknowledged ? "already_done" : "succeeded",
                    playFinalizeError: null,
                    playFinalizeFailedAt: null,
                    playCheckedAt: nowIso,
                  }).catch(() => null);
                  if (updated) {
                    finalLog = { ...finalLog, meta: { ...logMeta, acknowledgementState: ack.acknowledgementState, acknowledgedAt: nowIso, playFinalizeStatus: playFinalize.status, playFinalizeError: null, playCheckedAt: nowIso } };
                  }
                }
              } catch (err) {
                const errMsg = err instanceof Error ? err.message : String(err);
                playFinalize = {
                  attempted: true,
                  succeeded: false,
                  action: "acknowledge",
                  status: "failed",
                  retryable: true,
                  error: errMsg,
                };
                if (finalLog?.id) {
                  await updatePurchaseLogMetaInDb(env.DB, finalLog.id, {
                    playFinalizeStatus: "failed",
                    playFinalizeError: errMsg,
                    playFinalizeFailedAt: nowIso,
                    playFinalizeRetryCount: prevRetryCount + 1,
                    playCheckedAt: nowIso,
                  }).catch(() => null);
                  finalLog = {
                    ...finalLog,
                    meta: {
                      ...logMeta,
                      playFinalizeStatus: "failed",
                      playFinalizeError: errMsg,
                      playFinalizeFailedAt: nowIso,
                      playFinalizeRetryCount: prevRetryCount + 1,
                      playCheckedAt: nowIso,
                    },
                  };
                }
              }
            }
          } else {
            // One-time product (`inapp`): consume (which also acknowledges) if not yet consumed;
            // if already consumed but somehow still unacknowledged, call acknowledge.
            if (prevCons.isConsumed && prevAck.isAcknowledged) {
              playFinalize = {
                attempted: false,
                succeeded: true,
                action: "consume",
                status: "already_done",
                retryable: false,
                error: null,
              };
              if (finalLog?.id && logMeta.playFinalizeStatus !== "succeeded" && logMeta.playFinalizeStatus !== "already_done") {
                await updatePurchaseLogMetaInDb(env.DB, finalLog.id, {
                  consumptionState: verifiedPurchase.consumptionState ?? "CONSUMPTION_STATE_CONSUMED",
                  acknowledgementState: verifiedPurchase.acknowledgementState ?? "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED",
                  consumedAt: logMeta.consumedAt || nowIso,
                  acknowledgedAt: logMeta.acknowledgedAt || nowIso,
                  playFinalizeStatus: "already_done",
                  playFinalizeError: null,
                  playCheckedAt: nowIso,
                }).catch(() => null);
              }
            } else {
              let actionName = prevCons.isConsumed ? "acknowledge" : "consume";
              try {
                let nextConsState = verifiedPurchase.consumptionState;
                let nextAckState = verifiedPurchase.acknowledgementState;
                let alreadyDone = true;

                if (!prevCons.isConsumed) {
                  const cons = await consumeGooglePlayProductPurchase(env, {
                    sku: verifiedPurchase.sku || sku,
                    purchaseToken,
                  });
                  nextConsState = cons.consumptionState;
                  nextAckState = cons.acknowledgementState || nextAckState;
                  alreadyDone = Boolean(cons.alreadyConsumed);
                }

                if (!normalizeAcknowledgementState(nextAckState).isAcknowledged) {
                  actionName = prevCons.isConsumed ? "acknowledge" : "consume+acknowledge";
                  const ack = await acknowledgeGooglePlayPurchase(env, {
                    sku: verifiedPurchase.sku || sku,
                    productType: "inapp",
                    purchaseToken,
                  });
                  nextAckState = ack.acknowledgementState;
                  alreadyDone = alreadyDone && Boolean(ack.alreadyAcknowledged);
                }

                verifiedPurchase.consumptionState = nextConsState;
                verifiedPurchase.acknowledgementState = nextAckState;
                const statusLabel = alreadyDone ? "already_done" : "succeeded";
                playFinalize = {
                  attempted: true,
                  succeeded: true,
                  action: actionName,
                  status: statusLabel,
                  retryable: false,
                  error: null,
                };
                if (finalLog?.id) {
                  const patch = {
                    consumptionState: nextConsState,
                    acknowledgementState: nextAckState,
                    consumedAt: nowIso,
                    acknowledgedAt: nowIso,
                    playFinalizeStatus: statusLabel,
                    playFinalizeError: null,
                    playFinalizeFailedAt: null,
                    playCheckedAt: nowIso,
                  };
                  await updatePurchaseLogMetaInDb(env.DB, finalLog.id, patch).catch(() => null);
                  finalLog = { ...finalLog, meta: { ...logMeta, ...patch } };
                }
              } catch (err) {
                const errMsg = err instanceof Error ? err.message : String(err);
                playFinalize = {
                  attempted: true,
                  succeeded: false,
                  action: actionName,
                  status: "failed",
                  retryable: true,
                  error: errMsg,
                };
                if (finalLog?.id) {
                  const patch = {
                    playFinalizeStatus: "failed",
                    playFinalizeError: errMsg,
                    playFinalizeFailedAt: nowIso,
                    playFinalizeRetryCount: prevRetryCount + 1,
                    playCheckedAt: nowIso,
                  };
                  await updatePurchaseLogMetaInDb(env.DB, finalLog.id, patch).catch(() => null);
                  finalLog = { ...finalLog, meta: { ...logMeta, ...patch } };
                }
              }
            }
          }
        }

        let savedSubscription = null;
        let finalQuota = granted.quota;
        if (purchaseToken || verifiedOrderId) {
          const finalizeFailed = playFinalize?.status === "failed";
          await upsertIapPurchaseInDb(env.DB, {
            userKey: auth.sub,
            purchaseToken,
            sku,
            productType,
            orderId: verifiedOrderId,
            purchaseOptionId: verifiedPurchase?.purchaseOptionId || null,
            basePlanId: verifiedPurchase?.basePlanId || null,
            offerId: resolvedOfferId,
            quantity: verifiedPurchase?.quantity || 1,
            purchaseState: verifiedPurchase?.purchaseState || "PURCHASED",
            consumptionState: verifiedPurchase?.consumptionState || null,
            acknowledgementState: verifiedPurchase?.acknowledgementState || null,
            isCompleted: Boolean(verifiedPurchase?.isCompleted ?? true),
            status: finalizeFailed ? "grant_failed" : "completed",
            source: syncSource,
            reason: syncReason,
            lastErrorCode: finalizeFailed ? "PLAY_FINALIZE_FAILED" : null,
            lastError: playFinalize?.error || null,
            meta: {
              verificationStatus,
              ruleKey: rule.matchedKey || sku,
              quotaKey: rule.quotaKey,
              testPurchase: Boolean(verifiedPurchase?.testPurchase),
              playFinalize,
              ...(verifiedPurchase?.subscriptionState ? { subscriptionState: verifiedPurchase.subscriptionState } : {}),
              ...(verifiedPurchase?.expiryTime ? { expiryTime: verifiedPurchase.expiryTime } : {}),
              ...(verifiedPurchase?.startTime ? { startTime: verifiedPurchase.startTime } : {}),
              ...(verifiedPurchase?.autoRenewEnabled !== undefined && verifiedPurchase?.autoRenewEnabled !== null
                ? { autoRenewEnabled: verifiedPurchase.autoRenewEnabled }
                : {}),
              ...(verifiedPurchase?.isPrepaid ? { isPrepaid: true } : {}),
              ...(verifiedPurchase?.willCancelAtExpiry ? { willCancelAtExpiry: true } : {}),
            },
          }).catch((err) => {
            console.error("[IAP] upsertIapPurchaseInDb failed in quota/grant:", err);
            return null;
          });

          if (productType === "subscription" && purchaseToken) {
            const subSyncRes = await syncVerifiedSubscriptionRecordAndQuota(env, {
              userKey: auth.sub,
              purchaseToken,
              verified: verifiedPurchase || {
                productType: "subscription",
                sku,
                orderId: verifiedOrderId,
                basePlanId: resolvedOptionId,
                offerId: resolvedOfferId,
                subscriptionState: "SUBSCRIPTION_STATE_ACTIVE",
                isEntitled: true,
                isCompleted: true,
                autoRenewEnabled: true,
                expiryTime: expiresAtOverride,
              },
              skuFallback: sku,
              orderIdFallback: verifiedOrderId,
              source: syncSource,
              syncReason,
              quotaKeyOverride: rule.quotaKey,
              ruleHint: rule,
              syncQuota: Boolean(granted.alreadyProcessed),
            }).catch((err) => {
              console.error("[IAP] syncVerifiedSubscriptionRecordAndQuota failed in quota/grant:", err);
              return null;
            });
            savedSubscription = subSyncRes?.subUpsert?.savedRow || null;
            if (subSyncRes?.quotaSync?.quota) {
              finalQuota = subSyncRes.quotaSync.quota;
            }
          }
        }

        return jsonResponse(
          {
            ok: true,
            alreadyProcessed: granted.alreadyProcessed,
            verificationStatus,
            sku,
            optionId: resolvedOptionId,
            productType,
            rule: {
              quotaKey: rule.quotaKey,
              grantType: rule.grantType,
              grantCount: rule.grantCount,
              unlimitedDays: rule.unlimitedDays,
              ruleSource: rule.ruleSource,
              matchedKey: rule.matchedKey || sku,
              matchedBy: rule.matchedBy || "productId",
            },
            playFinalize,
            purchaseDetails: verifiedPurchase
              ? {
                  apiSource: verifiedPurchase.apiSource,
                  orderId: verifiedPurchase.orderId,
                  purchaseOptionId: verifiedPurchase.purchaseOptionId,
                  basePlanId: verifiedPurchase.basePlanId,
                  offerId: verifiedPurchase.offerId,
                  offerTags: verifiedPurchase.offerTags,
                  quantity: verifiedPurchase.quantity,
                  purchaseState: verifiedPurchase.purchaseState,
                  subscriptionState: verifiedPurchase.subscriptionState || null,
                  expiryTime: verifiedPurchase.expiryTime || null,
                  autoRenewEnabled: verifiedPurchase.autoRenewEnabled ?? null,
                  willCancelAtExpiry: Boolean(verifiedPurchase.willCancelAtExpiry),
                  acknowledgementState: verifiedPurchase.acknowledgementState,
                  consumptionState: verifiedPurchase.consumptionState,
                  regionCode: verifiedPurchase.regionCode,
                  testPurchase: verifiedPurchase.testPurchase,
                  selectedOption,
                  lineItems: verifiedPurchase.lineItems,
                }
              : null,
            ...(productType === "subscription"
              ? {
                  isSubscribed: Boolean(savedSubscription?.isSubscribed ?? true),
                  subscription: savedSubscription,
                }
              : {}),
            quota: finalQuota,
            log: finalLog,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        const errCode =
          err && typeof err === "object" && err.code ? String(err.code) : `HTTP_${status}`;
        const errMsg = err instanceof Error ? err.message : String(err);
        if (grantUserKey && (grantToken || grantOrderId) && errCode !== "PURCHASE_TOKEN_ALREADY_USED") {
          await upsertIapPurchaseInDb(env.DB, {
            userKey: grantUserKey,
            purchaseToken: grantToken,
            sku: grantSku || grantVerifiedPurchase?.sku || null,
            productType: grantProductType || grantVerifiedPurchase?.productType || null,
            orderId: grantOrderId || grantVerifiedPurchase?.orderId || null,
            purchaseOptionId: grantVerifiedPurchase?.purchaseOptionId || null,
            basePlanId: grantVerifiedPurchase?.basePlanId || null,
            offerId: grantOfferId,
            quantity: grantVerifiedPurchase?.quantity || 1,
            purchaseState: grantVerifiedPurchase?.purchaseState ?? null,
            consumptionState: grantVerifiedPurchase?.consumptionState ?? null,
            acknowledgementState: grantVerifiedPurchase?.acknowledgementState ?? null,
            isCompleted: Boolean(grantVerifiedPurchase?.isCompleted),
            status: "grant_failed",
            source: grantSyncReason ? grantSyncSource : "grant_failed",
            reason: grantSyncReason,
            lastErrorCode: errCode,
            lastError: errMsg,
          }).catch(() => null);
        }
        return jsonResponse(
          {
            ok: false,
            ...(err && typeof err === "object" && err.code ? { code: err.code } : {}),
            error: status !== 500 ? err.message : "결제 이용 횟수 지급 처리 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/iap/purchases/sync" ||
        url.pathname === "/api/iap/purchase/sync" ||
        url.pathname === "/api/payments/sync") &&
      request.method === "POST"
    ) {
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: "구매 토큰 동기화에는 로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const purchaseToken = String(body.purchaseToken ?? body.purchase_token ?? "").trim();
        if (!purchaseToken) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_TOKEN_REQUIRED",
              error: "동기화할 purchaseToken이 필요합니다.",
            },
            400
          );
        }

        const userKey = auth.sub;
        const requestedSku = String(body.sku ?? body.productId ?? body.product_id ?? "").trim() || null;
        const requestedOrderId = String(body.orderId ?? body.order_id ?? "").trim() || null;
        const rawType = String(body.productType ?? body.product_type ?? "").trim().toLowerCase();
        const syncReason = String(body.reason ?? body.syncReason ?? body.sync_reason ?? "").trim() || null;
        const source = normalizeIapSyncSource(body.source, syncReason, "client_sync");

        if (!env.DB) {
          return jsonResponse({ ok: false, error: "D1 데이터베이스가 연결되어 있지 않습니다." }, 500);
        }

        await ensureQuestionsSchema(env.DB);

        // 1. Verify with Google Play Developer API
        let verifyResult = null;
        try {
          verifyResult = await verifyGooglePlayPurchase(env, {
            sku: requestedSku,
            productType: rawType || "auto",
            purchaseToken,
            requireCompleted: false,
          });
        } catch (verifyErr) {
          const errCode = verifyErr?.code || "GOOGLE_PURCHASE_VERIFY_FAILED";
          const isCanceled = verifyErr?.isCanceled || errCode === "PURCHASE_CANCELED";
          const isPending = verifyErr?.isPending || errCode === "PURCHASE_PENDING";

          const terminalStatus = isCanceled ? "canceled" : isPending ? "pending_payment" : "grant_failed";
          const purchaseState = isCanceled ? "CANCELED" : isPending ? "PENDING" : "FAILED";

          await upsertIapPurchaseInDb(env.DB, {
            userKey,
            purchaseToken,
            sku: requestedSku,
            productType: rawType || "inapp",
            orderId: requestedOrderId,
            purchaseState,
            isCompleted: false,
            status: terminalStatus,
            source,
            reason: syncReason,
            lastErrorCode: errCode,
            lastError: verifyErr?.message || String(verifyErr),
          });

          return jsonResponse(
            {
              ok: false,
              code: errCode,
              error: verifyErr?.message || "Google Play 결제 검증에 실패했습니다.",
              isCanceled,
              isPending,
              purchaseState,
            },
            verifyErr?.status && verifyErr.status !== 502 ? verifyErr.status : 400
          );
        }

        const sku = verifyResult.sku || requestedSku;
        const productType = verifyResult.productType || rawType || "inapp";
        const orderId = verifyResult.orderId || requestedOrderId || null;
        const purchaseOptionId = verifyResult.purchaseOptionId || null;
        const basePlanId = verifyResult.basePlanId || null;
        const offerId = verifyResult.offerId || null;
        const quantity = verifyResult.quantity || 1;
        const purchaseState = verifyResult.purchaseState || "PURCHASED";
        const consumptionState = verifyResult.consumptionState || null;
        const acknowledgementState = verifyResult.acknowledgementState || null;
        const isCompleted = Boolean(verifyResult.isCompleted);
        const isCanceled =
          typeof verifyResult.isCanceled === "boolean"
            ? verifyResult.isCanceled
            : purchaseState === "CANCELED" || purchaseState === "REFUNDED";

        if (isCanceled) {
          const ownership = await checkPurchaseTokenOwnership(env.DB, purchaseToken, userKey);
          const ownerForLedger = ownership.conflict && ownership.ownerUserKey ? ownership.ownerUserKey : userKey;
          await upsertIapPurchaseInDb(env.DB, {
            userKey: ownerForLedger,
            purchaseToken,
            sku,
            productType,
            orderId,
            purchaseOptionId,
            basePlanId,
            offerId,
            quantity,
            purchaseState: "CANCELED",
            consumptionState,
            acknowledgementState,
            isCompleted: false,
            status: "canceled",
            source,
            reason: syncReason,
            lastErrorCode: "PURCHASE_CANCELED",
            lastError: "Purchase was canceled or refunded by Google Play.",
            meta: {
              ...(verifyResult.subscriptionState ? { subscriptionState: verifyResult.subscriptionState } : {}),
              ...(verifyResult.expiryTime ? { expiryTime: verifyResult.expiryTime } : {}),
            },
          });

          let subSyncCanceled = null;
          if (productType === "subscription" && !ownership.conflict) {
            subSyncCanceled = await syncVerifiedSubscriptionRecordAndQuota(env, {
              userKey,
              purchaseToken,
              verified: verifyResult,
              skuFallback: sku,
              orderIdFallback: orderId,
              source,
              syncReason,
            }).catch(() => null);
          }

          return jsonResponse({
            ok: true,
            status: "canceled",
            message:
              productType === "subscription"
                ? "만료되었거나 취소/중지된 구독 토큰입니다. 구독 상태가 비활성으로 동기화되었습니다."
                : "취소되었거나 환불된 결제 토큰입니다. 지급 대상에서 제외되었습니다.",
            purchaseToken: maskPurchaseToken(purchaseToken),
            sku,
            productType,
            purchaseState: verifyResult.subscriptionState || "CANCELED",
            ...(productType === "subscription"
              ? {
                  isSubscribed: Boolean(subSyncCanceled?.subUpsert?.savedRow?.isSubscribed),
                  subscription: subSyncCanceled?.subUpsert?.savedRow || null,
                }
              : {}),
          });
        }

        const isPendingSync =
          typeof verifyResult.isPending === "boolean"
            ? verifyResult.isPending
            : isPurchasePending(purchaseState);
        if (isPendingSync) {
          await upsertIapPurchaseInDb(env.DB, {
            userKey,
            purchaseToken,
            sku,
            productType,
            orderId,
            purchaseOptionId,
            basePlanId,
            offerId,
            quantity,
            purchaseState: "PENDING",
            consumptionState,
            acknowledgementState,
            isCompleted: false,
            status: "pending_payment",
            source,
            reason: syncReason,
          });
          if (productType === "subscription") {
            await syncVerifiedSubscriptionRecordAndQuota(env, {
              userKey,
              purchaseToken,
              verified: verifyResult,
              skuFallback: sku,
              orderIdFallback: orderId,
              source,
              syncReason,
              syncQuota: false,
            }).catch(() => null);
          }

          return jsonResponse({
            ok: true,
            status: "pending_payment",
            message: "결제 승인 대기 중입니다. 완료되면 자동 반영됩니다.",
            purchaseToken: maskPurchaseToken(purchaseToken),
            sku,
            productType,
            purchaseState: "PENDING",
          });
        }

        const existingPurchase = await getIapPurchaseByTokenOrOrderIdInDb(env.DB, {
          purchaseToken,
          orderId,
          userKey,
        });
        const existingGrantMap = await findGrantedPurchasesByTokensFromDb(env.DB, [purchaseToken]);
        const existingGrantLog = existingGrantMap.get(purchaseToken) || null;
        const ownership = await checkPurchaseTokenOwnership(env.DB, purchaseToken, userKey);
        if (ownership.conflict) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_TOKEN_OWNED_BY_OTHER_USER",
              error: "다른 계정으로 이미 반영된 결제 토큰입니다.",
            },
            409
          );
        }
        const alreadyGranted = Boolean(existingGrantLog) || (existingPurchase && existingPurchase.status === "completed");

        let grantResult = null;
        let usageLimit = null;
        let resolvedSyncRule = null;

        const rule = await resolveEffectiveIapProductRuleFromDb(env.DB, sku, {
          optionId: purchaseOptionId || basePlanId || null,
          offerId,
          productType,
        });
        resolvedSyncRule = rule;
        usageLimit = buildPublicUsageLimitFromRule(rule);

        if (!alreadyGranted && isCompleted) {
          if (rule && !rule.blockedByInactiveRule && rule.isActive !== false) {
            const grantType = String(rule.grantType || "count");
            const grantCount = Math.max(0, Number(rule.grantCount ?? 0));
            const unlimitedDays = Math.max(0, Number(rule.unlimitedDays ?? 0));
            const quotaKey = normalizeQuotaKey(rule.quotaKey || "default");

            grantResult = await grantUserUsageQuotaInDb(env.DB, {
              userKey,
              quotaKey,
              grantType,
              grantCount,
              unlimitedDays,
              sku,
              productType,
              purchaseToken,
              orderId,
              idempotencyKey: `sync_${purchaseToken}`,
              verificationStatus: verifyResult.apiSource || "verified",
              reason: "google_play_purchase_sync",
              expiresAtOverride: verifyResult.expiryTime || null,
              meta: {
                ruleSource: rule.ruleSource || "db_rule",
                matchedKey: rule.matchedKey || sku,
                matchedBy: rule.matchedBy || "productId",
                grantType,
                grantCount,
                unlimitedDays,
              },
            });
          }
        }

        const autoFinalizeEnabled =
          body.autoFinalize !== false &&
          body.auto_finalize !== false &&
          body.autoConsume !== false &&
          body.auto_consume !== false;

        let finalConsumptionState = consumptionState;
        let finalAcknowledgementState = acknowledgementState;
        let playFinalize = {
          attempted: false,
          succeeded: false,
          action: "none",
          status: "skipped",
          retryable: false,
          error: null,
        };
        const targetLogId = grantResult?.log?.id ?? existingGrantLog?.id ?? null;

        if (autoFinalizeEnabled && isCompleted && !isCanceled) {
          const prevCons = normalizeConsumptionState(finalConsumptionState);
          const prevAck = normalizeAcknowledgementState(finalAcknowledgementState);
          const nowIso = new Date().toISOString();

          if (productType === "subscription") {
            if (prevAck.isAcknowledged) {
              playFinalize = {
                attempted: false,
                succeeded: true,
                action: "acknowledge",
                status: "already_done",
                retryable: false,
                error: null,
              };
            } else {
              try {
                const ack = await acknowledgeGooglePlayPurchase(env, {
                  sku,
                  productType: "subscription",
                  purchaseToken,
                });
                finalAcknowledgementState = ack.acknowledgementState;
                playFinalize = {
                  attempted: true,
                  succeeded: true,
                  action: "acknowledge",
                  status: ack.alreadyAcknowledged ? "already_done" : "succeeded",
                  retryable: false,
                  error: null,
                };
                if (targetLogId) {
                  await updatePurchaseLogMetaInDb(env.DB, targetLogId, {
                    acknowledgementState: finalAcknowledgementState,
                    acknowledgedAt: nowIso,
                    playFinalizeStatus: playFinalize.status,
                    playFinalizeError: null,
                    playCheckedAt: nowIso,
                  }).catch(() => null);
                }
              } catch (err) {
                const errMsg = err instanceof Error ? err.message : String(err);
                playFinalize = {
                  attempted: true,
                  succeeded: false,
                  action: "acknowledge",
                  status: "failed",
                  retryable: true,
                  error: errMsg,
                };
              }
            }
          } else {
            if (prevCons.isConsumed && prevAck.isAcknowledged) {
              playFinalize = {
                attempted: false,
                succeeded: true,
                action: "consume",
                status: "already_done",
                retryable: false,
                error: null,
              };
            } else {
              let actionName = prevCons.isConsumed ? "acknowledge" : "consume";
              try {
                let alreadyDone = true;
                if (!prevCons.isConsumed) {
                  const cons = await consumeGooglePlayProductPurchase(env, {
                    sku,
                    purchaseToken,
                  });
                  finalConsumptionState = cons.consumptionState;
                  finalAcknowledgementState = cons.acknowledgementState || finalAcknowledgementState;
                  alreadyDone = Boolean(cons.alreadyConsumed);
                }
                if (!normalizeAcknowledgementState(finalAcknowledgementState).isAcknowledged) {
                  actionName = prevCons.isConsumed ? "acknowledge" : "consume+acknowledge";
                  const ack = await acknowledgeGooglePlayPurchase(env, {
                    sku,
                    productType: "inapp",
                    purchaseToken,
                  });
                  finalAcknowledgementState = ack.acknowledgementState;
                  alreadyDone = alreadyDone && Boolean(ack.alreadyAcknowledged);
                }
                playFinalize = {
                  attempted: true,
                  succeeded: true,
                  action: actionName,
                  status: alreadyDone ? "already_done" : "succeeded",
                  retryable: false,
                  error: null,
                };
                if (targetLogId) {
                  await updatePurchaseLogMetaInDb(env.DB, targetLogId, {
                    consumptionState: finalConsumptionState,
                    acknowledgementState: finalAcknowledgementState,
                    consumedAt: nowIso,
                    acknowledgedAt: nowIso,
                    playFinalizeStatus: playFinalize.status,
                    playFinalizeError: null,
                    playCheckedAt: nowIso,
                  }).catch(() => null);
                }
              } catch (err) {
                const errMsg = err instanceof Error ? err.message : String(err);
                playFinalize = {
                  attempted: true,
                  succeeded: false,
                  action: actionName,
                  status: "failed",
                  retryable: true,
                  error: errMsg,
                };
              }
            }
          }
        }

        const finalizeFailed = playFinalize.status === "failed";
        const savedStatus = finalizeFailed
          ? "grant_failed"
          : alreadyGranted || grantResult
            ? "completed"
            : "pending_grant";

        const savedPurchase = await upsertIapPurchaseInDb(env.DB, {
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
          consumptionState: finalConsumptionState,
          acknowledgementState: finalAcknowledgementState,
          isCompleted,
          status: savedStatus,
          source,
          reason: syncReason,
          lastErrorCode: finalizeFailed ? "PLAY_FINALIZE_FAILED" : null,
          lastError: finalizeFailed ? playFinalize.error : null,
          meta: {
            apiSource: verifyResult.apiSource,
            regionCode: verifyResult.regionCode,
            testPurchase: verifyResult.testPurchase,
            playFinalize,
            syncedAt: new Date().toISOString(),
            ...(usageLimit?.quotaKey ? { quotaKey: usageLimit.quotaKey } : {}),
            ...(verifyResult.subscriptionState ? { subscriptionState: verifyResult.subscriptionState } : {}),
            ...(verifyResult.expiryTime ? { expiryTime: verifyResult.expiryTime } : {}),
            ...(verifyResult.startTime ? { startTime: verifyResult.startTime } : {}),
            ...(verifyResult.autoRenewEnabled !== undefined && verifyResult.autoRenewEnabled !== null
              ? { autoRenewEnabled: verifyResult.autoRenewEnabled }
              : {}),
            ...(verifyResult.isPrepaid ? { isPrepaid: true } : {}),
            ...(verifyResult.willCancelAtExpiry ? { willCancelAtExpiry: true } : {}),
          },
        });

        let savedSubscriptionSync = null;
        if (productType === "subscription") {
          savedSubscriptionSync = await syncVerifiedSubscriptionRecordAndQuota(env, {
            userKey,
            purchaseToken,
            verified: {
              ...verifyResult,
              acknowledgementState: finalAcknowledgementState,
            },
            skuFallback: sku,
            orderIdFallback: orderId,
            source,
            syncReason,
            ruleHint: resolvedSyncRule,
            syncQuota: true,
          }).catch(() => null);
        }

        const targetQuotaKey = resolvedSyncRule?.quotaKey || savedSubscriptionSync?.quotaKey || "default";
        const currentQuota = await getUserUsageQuotaFromDb(env.DB, userKey, { quotaKey: targetQuotaKey });

        return jsonResponse({
          ok: true,
          status: "synchronized",
          alreadyGranted,
          playFinalize,
          purchaseToken: maskPurchaseToken(purchaseToken),
          purchase: {
            sku,
            productType,
            orderId,
            purchaseOptionId,
            basePlanId,
            offerId,
            quantity,
            purchaseState,
            subscriptionState: verifyResult.subscriptionState || null,
            expiryTime: verifyResult.expiryTime || null,
            autoRenewEnabled: verifyResult.autoRenewEnabled ?? null,
            willCancelAtExpiry: Boolean(verifyResult.willCancelAtExpiry),
            consumptionState: finalConsumptionState,
            acknowledgementState: finalAcknowledgementState,
            isCompleted,
            status: savedPurchase?.status || savedStatus,
            source: savedPurchase?.source || source,
            reason: syncReason,
            syncedAt: savedPurchase?.updated_at || new Date().toISOString(),
          },
          ...(productType === "subscription"
            ? {
                isSubscribed: Boolean(savedSubscriptionSync?.subUpsert?.savedRow?.isSubscribed),
                subscriptionChanged: Boolean(savedSubscriptionSync?.subUpsert?.changed),
                subscription: savedSubscriptionSync?.subUpsert?.savedRow || null,
              }
            : {}),
          usageLimit,
          grantResult,
          quota: currentQuota,
        });
      } catch (err) {
        const status = Number(err?.status) && Number.isInteger(err.status) ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            code: err?.code || "PURCHASE_SYNC_FAILED",
            error: err instanceof Error ? err.message : String(err),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/iap/verify" ||
        url.pathname === "/api/iap/purchase/verify" ||
        url.pathname === "/api/payments/verify" ||
        url.pathname === "/api/usage/verify") &&
      request.method === "POST"
    ) {
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: auth.error || "결제 조회 및 검증에는 로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const purchaseToken = String(body.purchaseToken ?? body.purchase_token ?? "").trim();
        if (!purchaseToken) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_TOKEN_REQUIRED",
              error: "Google Play 조회를 위해 purchaseToken이 필요합니다.",
            },
            400
          );
        }

        const requestedSku = String(body.sku ?? body.productId ?? body.product_id ?? "").trim() || null;
        const requestedOrderId = String(body.orderId ?? body.order_id ?? "").trim() || null;
        const syncReason = String(body.reason ?? body.syncReason ?? body.sync_reason ?? "").trim() || null;
        const syncSource = normalizeIapSyncSource(body.source, syncReason, "client_verify");
        if (!isIapMemoryCacheLoaded()) {
          await initializeIapProductsCache(env).catch(() => null);
        }
        const cachedItems = getIapMemoryCache({ activeOnly: false }) || [];
        const cachedByInputSku = requestedSku ? cachedItems.find((p) => p.sku === requestedSku) || null : null;

        const rawType = String(body.productType ?? body.product_type ?? "").trim().toLowerCase();
        const productType =
          rawType === "inapp" || rawType === "subscription"
            ? rawType
            : cachedByInputSku?.productType || "auto";
        const requireCompleted = body.strict !== false;

        let verified = null;
        try {
          verified = await verifyGooglePlayPurchase(env, {
            sku: requestedSku,
            productType,
            purchaseToken,
            requireCompleted,
          });
        } catch (verifyErr) {
          if (env.DB && (verifyErr?.isCanceled || verifyErr?.isPending)) {
            await upsertIapPurchaseInDb(env.DB, {
              userKey: auth.sub,
              purchaseToken,
              sku: requestedSku,
              productType: productType === "auto" ? "inapp" : productType,
              orderId: requestedOrderId,
              purchaseState: verifyErr.isCanceled ? "CANCELED" : "PENDING",
              isCompleted: false,
              status: verifyErr.isCanceled ? "canceled" : "pending_payment",
              source: syncSource,
              reason: syncReason,
              lastErrorCode: verifyErr.code || null,
              lastError: verifyErr.message || String(verifyErr),
            }).catch((dbErr) => {
              console.error("[IAP] upsertIapPurchaseInDb failed in verify error branch:", dbErr);
              return null;
            });
          }
          throw verifyErr;
        }

        const resolvedSku = verified.sku || requestedSku;
        const resolvedOrderId = verified.orderId || requestedOrderId || null;
        const matchedProductRaw = resolvedSku
          ? cachedItems.find((p) => p.sku === resolvedSku) || null
          : null;
        const matchedProduct = matchedProductRaw ? formatPublicIapProduct(matchedProductRaw) : null;

        let selectedOption = null;
        if (matchedProduct) {
          if (verified.purchaseOptionId && Array.isArray(matchedProduct.purchaseOptions)) {
            selectedOption =
              matchedProduct.purchaseOptions.find(
                (opt) => opt.purchaseOptionId === verified.purchaseOptionId
              ) || null;
          } else if (verified.basePlanId && Array.isArray(matchedProduct.basePlans)) {
            selectedOption =
              matchedProduct.basePlans.find((plan) => plan.basePlanId === verified.basePlanId) || null;
          }
        }

        const verifiedOptionId = verified.purchaseOptionId || verified.basePlanId || null;
        const rule =
          (resolvedSku || verifiedOptionId) && env.DB
            ? await resolveEffectiveIapProductRuleFromDb(env.DB, resolvedSku, {
                optionId: verifiedOptionId,
                offerId: verified.offerId || null,
                productType: verified.productType,
              }).catch(() => null)
            : null;
        const usageLimit = buildPublicUsageLimitFromRule(rule);

        let savedPurchaseRecord = null;
        let savedSubscriptionRecord = null;
        if (env.DB) {
          const [grantMap, existingPurchase, ownership] = await Promise.all([
            findGrantedPurchasesByTokensFromDb(env.DB, [purchaseToken]).catch(() => new Map()),
            getIapPurchaseByTokenOrOrderIdInDb(env.DB, {
              purchaseToken,
              orderId: resolvedOrderId,
              userKey: auth.sub,
            }).catch(() => null),
            checkPurchaseTokenOwnership(env.DB, purchaseToken, auth.sub),
          ]);
          const existingGrantLog = grantMap.get(purchaseToken) || null;
          const cons = normalizeConsumptionState(verified.consumptionState);
          const ack = normalizeAcknowledgementState(verified.acknowledgementState);
          const isCanceledVerify =
            typeof verified.isCanceled === "boolean"
              ? verified.isCanceled
              : isPurchaseCanceled(verified.purchaseState);
          const isPendingVerify =
            typeof verified.isPending === "boolean"
              ? verified.isPending
              : isPurchasePending(verified.purchaseState);
          const isDoneOnPlay =
            verified.productType === "subscription"
              ? ack.isAcknowledged
              : cons.isConsumed && ack.isAcknowledged;
          const verifyStatus = isCanceledVerify
            ? "canceled"
            : isPendingVerify
              ? "pending_payment"
              : existingGrantLog || existingPurchase?.status === "completed" || isDoneOnPlay
                ? "completed"
                : "pending_grant";

          const ledgerOwner = ownership.conflict && ownership.ownerUserKey ? ownership.ownerUserKey : auth.sub;
          savedPurchaseRecord = await upsertIapPurchaseInDb(env.DB, {
            userKey: ledgerOwner,
            purchaseToken,
            sku: resolvedSku,
            productType: verified.productType || (productType === "subscription" ? "subscription" : "inapp"),
            orderId: resolvedOrderId,
            purchaseOptionId: verified.purchaseOptionId || null,
            basePlanId: verified.basePlanId || null,
            offerId: verified.offerId || null,
            quantity: verified.quantity || 1,
            purchaseState: verified.purchaseState || "PURCHASED",
            consumptionState: verified.consumptionState ?? null,
            acknowledgementState: verified.acknowledgementState ?? null,
            isCompleted: Boolean(verified.isCompleted),
            status: verifyStatus,
            source: syncSource,
            reason: syncReason,
            lastErrorCode: isCanceledVerify ? "PURCHASE_CANCELED" : null,
            lastError: isCanceledVerify ? "취소 또는 환불된 결제 건입니다." : null,
            meta: {
              apiSource: verified.apiSource,
              offerTags: verified.offerTags,
              testPurchase: Boolean(verified.testPurchase),
              ...(usageLimit?.quotaKey ? { quotaKey: usageLimit.quotaKey } : {}),
              ...(verified.subscriptionState ? { subscriptionState: verified.subscriptionState } : {}),
              ...(verified.expiryTime ? { expiryTime: verified.expiryTime } : {}),
              ...(verified.startTime ? { startTime: verified.startTime } : {}),
              ...(verified.autoRenewEnabled !== undefined && verified.autoRenewEnabled !== null
                ? { autoRenewEnabled: verified.autoRenewEnabled }
                : {}),
              ...(verified.isPrepaid ? { isPrepaid: true } : {}),
              ...(verified.willCancelAtExpiry ? { willCancelAtExpiry: true } : {}),
            },
          }).catch((dbErr) => {
            console.error("[IAP] upsertIapPurchaseInDb failed in verify API:", dbErr);
            return null;
          });

          if (verified.productType === "subscription" && !ownership.conflict) {
            const subSyncRes = await syncVerifiedSubscriptionRecordAndQuota(env, {
              userKey: auth.sub,
              purchaseToken,
              verified,
              skuFallback: resolvedSku,
              orderIdFallback: resolvedOrderId,
              source: syncSource,
              syncReason,
              ruleHint: rule,
            }).catch((dbErr) => {
              console.error("[IAP] syncVerifiedSubscriptionRecordAndQuota failed in verify API:", dbErr);
              return null;
            });
            savedSubscriptionRecord = subSyncRes?.subUpsert?.savedRow || null;
          }
        }

        return jsonResponse(
          {
            ok: true,
            verified: verified.verified,
            isCompleted: verified.isCompleted,
            apiSource: verified.apiSource,
            productType: verified.productType,
            sku: resolvedSku,
            orderId: resolvedOrderId,
            purchaseOptionId: verified.purchaseOptionId,
            basePlanId: verified.basePlanId,
            offerId: verified.offerId,
            offerTags: verified.offerTags,
            quantity: verified.quantity,
            purchaseState: verified.purchaseState,
            subscriptionState: verified.subscriptionState || null,
            expiryTime: verified.expiryTime || null,
            startTime: verified.startTime || null,
            autoRenewEnabled: verified.autoRenewEnabled ?? null,
            willCancelAtExpiry: Boolean(verified.willCancelAtExpiry),
            isPrepaid: verified.isPrepaid ?? false,
            acknowledgementState: verified.acknowledgementState,
            consumptionState: verified.consumptionState,
            purchaseCompletionTime: verified.purchaseCompletionTime || null,
            purchaseTimeMillis: verified.purchaseTimeMillis || null,
            regionCode: verified.regionCode,
            testPurchase: verified.testPurchase,
            lineItems: verified.lineItems,
            selectedOption,
            product: matchedProduct
              ? {
                  sku: matchedProduct.sku,
                  productType: matchedProduct.productType,
                  title: matchedProduct.title,
                  formattedPrice: matchedProduct.formattedPrice,
                  usageLimit: matchedProduct.usageLimit,
                }
              : null,
            grantRule: usageLimit,
            usageLimit,
            ...(verified.productType === "subscription"
              ? {
                  isSubscribed: Boolean(savedSubscriptionRecord?.isSubscribed ?? verified.isEntitled),
                  subscription: savedSubscriptionRecord,
                }
              : {}),
            purchaseRecord: savedPurchaseRecord
              ? {
                  id: Number(savedPurchaseRecord.id),
                  status: savedPurchaseRecord.status,
                  source: savedPurchaseRecord.source,
                  reason: syncReason,
                }
              : null,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            ...(err && typeof err === "object" && err.code ? { code: err.code } : {}),
            error: status !== 500 ? err.message : "Google Play 결제 정보 조회 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/iap/purchases" && request.method === "GET") {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: auth.error || "로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const rawStatus = String(url.searchParams.get("status") || "all").trim().toLowerCase();
        const allowedStatuses = new Set([
          "all",
          "completed",
          "pending_payment",
          "pending_grant",
          "grant_failed",
          "canceled",
        ]);
        const status = allowedStatuses.has(rawStatus) ? rawStatus : "all";

        const rawProductType = String(
          url.searchParams.get("productType") ?? url.searchParams.get("product_type") ?? "all"
        )
          .trim()
          .toLowerCase();
        const productType =
          rawProductType === "inapp" || rawProductType === "subscription" ? rawProductType : "all";
        const includeToken = url.searchParams.get("includeToken") !== "false";
        const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "50", 10) || 50));
        const offset = Math.max(0, parseInt(url.searchParams.get("offset") || "0", 10) || 0);

        const data = await listUserIapPurchasesFromDb(env.DB, {
          userKey: auth.sub,
          status,
          productType,
          includePurchaseToken: includeToken,
          limit,
          offset,
        });

        return jsonResponse(
          {
            ok: true,
            userKey: auth.sub,
            status,
            productType,
            ...data,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "구매 내역을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/iap/purchases/unconsumed" ||
        url.pathname === "/api/payments/unconsumed" ||
        url.pathname === "/api/usage/unconsumed") &&
      request.method === "GET"
    ) {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: auth.error || "로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const rawQuotaKey = url.searchParams.get("quotaKey") ?? url.searchParams.get("quota_key") ?? "";
        const quotaKey = rawQuotaKey ? normalizeQuotaKey(rawQuotaKey) : null;
        if (rawQuotaKey && !quotaKey) {
          return jsonResponse(
            { ok: false, error: "quotaKey 형식이 올바르지 않습니다. (영문/숫자/._:- 1~64자)" },
            400
          );
        }

        const rawProductType = String(
          url.searchParams.get("productType") ?? url.searchParams.get("product_type") ?? "inapp"
        )
          .trim()
          .toLowerCase();
        const productType =
          rawProductType === "subscription" || rawProductType === "all" ? rawProductType : "inapp";
        const includeConsumed = url.searchParams.get("includeConsumed") === "true";
        const includeToken = url.searchParams.get("includeToken") !== "false";
        const refreshPlay = url.searchParams.get("refreshPlay") === "true";
        const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "50", 10) || 50));

        const initialList = await listUnconsumedPurchasesFromDb(env.DB, {
          userKey: auth.sub,
          quotaKey,
          productType,
          includeConsumed,
          includePurchaseToken: true,
          limit,
        });

        let refreshedPlayCount = 0;
        const playWarnings = [];
        let finalList = initialList;

        if (refreshPlay && initialList.rawRows.length > 0) {
          const targets = initialList.rawRows.slice(0, 20);
          for (const row of targets) {
            const tok = row?.purchase_token ? String(row.purchase_token).trim() : "";
            if (!tok) continue;
            try {
              const verified = await verifyGooglePlayPurchase(env, {
                sku: row.sku || null,
                productType: row.product_type === "subscription" ? "subscription" : "inapp",
                purchaseToken: tok,
                requireCompleted: false,
              });
              const consumption = normalizeConsumptionState(verified.consumptionState);
              const acknowledgement = normalizeAcknowledgementState(verified.acknowledgementState);
              const nowIso = new Date().toISOString();
              const isCanceledRefresh = isPurchaseCanceled(verified.purchaseState);
              const isPendingRefresh = isPurchasePending(verified.purchaseState);
              const grantLogId =
                row.__grantLogId ?? (row.__recordType === "quota_log" ? Number(row.id) : null);

              if (grantLogId) {
                await updatePurchaseLogMetaInDb(env.DB, grantLogId, {
                  purchaseState: verified.purchaseState ?? null,
                  consumptionState: verified.consumptionState ?? null,
                  acknowledgementState: verified.acknowledgementState ?? null,
                  testPurchase: Boolean(verified.testPurchase),
                  playCheckedAt: nowIso,
                  ...(consumption.isConsumed ? { consumedAt: nowIso } : {}),
                  ...(acknowledgement.isAcknowledged ? { acknowledgedAt: nowIso } : {}),
                }).catch(() => null);
              }
              await upsertIapPurchaseInDb(env.DB, {
                userKey: row.user_key || auth.sub,
                purchaseToken: tok,
                sku: verified.sku || row.sku || null,
                productType: verified.productType || row.product_type || "inapp",
                orderId: verified.orderId || row.order_id || null,
                purchaseOptionId: verified.purchaseOptionId || row.purchase_option_id || null,
                basePlanId: verified.basePlanId || row.base_plan_id || null,
                offerId: verified.offerId || row.offer_id || null,
                quantity: verified.quantity || row.quantity || 1,
                purchaseState: verified.purchaseState ?? "PURCHASED",
                consumptionState: verified.consumptionState ?? null,
                acknowledgementState: verified.acknowledgementState ?? null,
                isCompleted: Boolean(verified.isCompleted),
                status: isCanceledRefresh
                  ? "canceled"
                  : isPendingRefresh
                    ? "pending_payment"
                    : grantLogId || (consumption.isConsumed && acknowledgement.isAcknowledged)
                      ? "completed"
                      : "pending_grant",
                source: row.source || "unconsumed_refresh",
                meta: {
                  testPurchase: Boolean(verified.testPurchase),
                },
              }).catch(() => null);
              refreshedPlayCount += 1;
            } catch (err) {
              playWarnings.push({
                logId: row.__recordType === "pending_grant" ? -Number(row.id ?? 0) : Number(row.id ?? 0),
                sku: row.sku || null,
                purchaseTokenMasked: maskPurchaseToken(tok),
                error: err instanceof Error ? err.message : String(err),
              });
            }
          }

          finalList = await listUnconsumedPurchasesFromDb(env.DB, {
            userKey: auth.sub,
            quotaKey,
            productType,
            includeConsumed,
            includePurchaseToken: true,
            limit,
          });
        }

        const sanitizedPurchases = finalList.purchases.map((item) => {
          if (includeToken) return item;
          const { purchaseToken: _omitted, ...rest } = item;
          return rest;
        });

        const quotaResult = await getUserUsageQuotaFromDb(env.DB, auth.sub, {
          quotaKey,
          includeLogs: false,
          skipInitialGrant: true,
        });

        return jsonResponse(
          {
            ok: true,
            userKey: auth.sub,
            filter: {
              quotaKey,
              productType,
              includeConsumed,
              includeToken,
              refreshPlay,
              limit,
            },
            refreshedPlayCount,
            ...(refreshPlay && playWarnings.length > 0 ? { playWarnings } : {}),
            hasMore: finalList.hasMore,
            summary: finalList.summary,
            purchases: sanitizedPurchases,
            quotas: quotaResult.quotas,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "미소비 결제 내역을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/iap/purchases/unconsumed" ||
        url.pathname === "/api/payments/unconsumed" ||
        url.pathname === "/api/usage/unconsumed") &&
      request.method === "POST"
    ) {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: auth.error || "로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const rawDefaultType = String(body.productType ?? body.product_type ?? "inapp")
          .trim()
          .toLowerCase();
        const defaultProductType =
          rawDefaultType === "subscription" || rawDefaultType === "auto" ? rawDefaultType : "inapp";
        const includeConsumed = body.includeConsumed === true;
        const includeRule = body.includeRule !== false;
        const defaultReason =
          String(body.reason ?? body.syncReason ?? body.sync_reason ?? "").trim() || null;
        const defaultSource = String(body.source ?? "").trim() || null;

        const inputItems = [];
        if (Array.isArray(body.purchases)) {
          for (const entry of body.purchases) {
            if (!entry || typeof entry !== "object") continue;
            const tok = String(entry.purchaseToken ?? entry.purchase_token ?? "").trim();
            if (!tok) continue;
            const sku = String(entry.sku ?? entry.productId ?? entry.product_id ?? "").trim() || null;
            const orderId = String(entry.orderId ?? entry.order_id ?? "").trim() || null;
            const entryTypeRaw = String(entry.productType ?? entry.product_type ?? defaultProductType)
              .trim()
              .toLowerCase();
            const entryType =
              entryTypeRaw === "subscription" || entryTypeRaw === "auto" ? entryTypeRaw : "inapp";
            const reason =
              String(entry.reason ?? entry.syncReason ?? entry.sync_reason ?? defaultReason ?? "").trim() || null;
            const source = normalizeIapSyncSource(entry.source ?? defaultSource, reason, "unconsumed_scan");
            inputItems.push({ purchaseToken: tok, sku, orderId, productType: entryType, reason, source });
          }
        }
        if (Array.isArray(body.purchaseTokens)) {
          for (const rawTok of body.purchaseTokens) {
            const tok = String(rawTok ?? "").trim();
            if (!tok) continue;
            const source = normalizeIapSyncSource(defaultSource, defaultReason, "unconsumed_scan");
            inputItems.push({
              purchaseToken: tok,
              sku: null,
              orderId: null,
              productType: defaultProductType,
              reason: defaultReason,
              source,
            });
          }
        }
        if (inputItems.length === 0 && typeof body.purchaseToken === "string" && body.purchaseToken.trim()) {
          const source = normalizeIapSyncSource(defaultSource, defaultReason, "unconsumed_scan");
          inputItems.push({
            purchaseToken: body.purchaseToken.trim(),
            sku: String(body.sku ?? body.productId ?? body.product_id ?? "").trim() || null,
            orderId: String(body.orderId ?? body.order_id ?? "").trim() || null,
            productType: defaultProductType,
            reason: defaultReason,
            source,
          });
        }

        const deduped = [];
        const seenTokens = new Set();
        for (const item of inputItems) {
          if (seenTokens.has(item.purchaseToken)) continue;
          seenTokens.add(item.purchaseToken);
          deduped.push(item);
        }

        if (deduped.length === 0) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_TOKENS_REQUIRED",
              error: "조회할 purchaseTokens 또는 purchases 목록이 필요합니다.",
            },
            400
          );
        }
        if (deduped.length > 20) {
          return jsonResponse(
            {
              ok: false,
              code: "TOO_MANY_PURCHASE_TOKENS",
              error: "한 번에 최대 20건까지 조회할 수 있습니다.",
            },
            400
          );
        }

        const grantedMap = await findGrantedPurchasesByTokensFromDb(
          env.DB,
          deduped.map((d) => d.purchaseToken)
        );

        if (!isIapMemoryCacheLoaded()) {
          await initializeIapProductsCache(env).catch(() => null);
        }
        const cachedItems = getIapMemoryCache({ activeOnly: false }) || [];

        const results = [];
        let unconsumedCount = 0;
        let consumedCount = 0;
        let failedCount = 0;
        let notGrantedCount = 0;
        let alreadyGrantedCount = 0;

        for (const entry of deduped) {
          const existingLog = grantedMap.get(entry.purchaseToken) || null;
          const grantedToCurrentUser = Boolean(existingLog && String(existingLog.user_key) === String(auth.sub));
          const grantedToOtherUser = Boolean(existingLog && String(existingLog.user_key) !== String(auth.sub));
          const alreadyGranted = Boolean(existingLog);

          try {
            const verified = await verifyGooglePlayPurchase(env, {
              sku: entry.sku,
              productType: entry.productType,
              purchaseToken: entry.purchaseToken,
              requireCompleted: false,
            });
            const consumption = normalizeConsumptionState(verified.consumptionState);

            if (grantedToCurrentUser && existingLog?.id) {
              const nowIso = new Date().toISOString();
              await updatePurchaseLogMetaInDb(env.DB, existingLog.id, {
                purchaseState: verified.purchaseState ?? null,
                consumptionState: verified.consumptionState ?? null,
                acknowledgementState: verified.acknowledgementState ?? null,
                playCheckedAt: nowIso,
                ...(consumption.isConsumed ? { consumedAt: nowIso } : {}),
              }).catch(() => null);
            }

            const resolvedSku = verified.sku || entry.sku;
            const resolvedOrderId = verified.orderId || entry.orderId || null;
            const verifiedOptionId = verified.purchaseOptionId || verified.basePlanId || null;
            let usageLimit = null;
            if (includeRule && (resolvedSku || verifiedOptionId)) {
              const rule = await resolveEffectiveIapProductRuleFromDb(env.DB, resolvedSku, {
                optionId: verifiedOptionId,
                offerId: verified.offerId || null,
                productType: verified.productType,
              }).catch(() => null);
              usageLimit = buildPublicUsageLimitFromRule(rule);
            }

            const acknowledgement = normalizeAcknowledgementState(verified.acknowledgementState);
            const isPendingPurchase =
              typeof verified.isPending === "boolean"
                ? verified.isPending
                : isPurchasePending(verified.purchaseState);
            const isCanceledPurchase =
              typeof verified.isCanceled === "boolean"
                ? verified.isCanceled
                : isPurchaseCanceled(verified.purchaseState);
            const pendingMsg = isPendingPurchase ? "결제 승인 대기 중입니다. 완료되면 자동 반영됩니다." : null;
            const logMeta = safeParseJsonObject(existingLog?.meta_json, {});
            const isPlayDone =
              verified.productType === "subscription"
                ? acknowledgement.isAcknowledged
                : consumption.isConsumed && acknowledgement.isAcknowledged;
            const ledgerStatus = isCanceledPurchase
              ? "canceled"
              : isPendingPurchase
                ? "pending_payment"
                : alreadyGranted
                  ? !isPlayDone && logMeta?.playFinalizeStatus === "failed"
                    ? "grant_failed"
                    : "completed"
                  : isPlayDone
                    ? "completed"
                    : "pending_grant";

            // Always upsert verified store-cache / scan purchases into main iap_purchases ledger
            const ledgerUserKey = grantedToOtherUser && existingLog?.user_key ? existingLog.user_key : auth.sub;
            const pendingRecord = await upsertIapPurchaseInDb(env.DB, {
              userKey: ledgerUserKey,
              purchaseToken: entry.purchaseToken,
              sku: resolvedSku,
              productType: verified.productType,
              orderId: resolvedOrderId,
              purchaseOptionId: verified.purchaseOptionId,
              basePlanId: verified.basePlanId,
              offerId: verified.offerId,
              quantity: verified.quantity,
              purchaseState: isCanceledPurchase ? "CANCELED" : isPendingPurchase ? "PENDING" : verified.purchaseState,
              consumptionState: verified.consumptionState,
              acknowledgementState: verified.acknowledgementState,
              isCompleted: !isCanceledPurchase && !isPendingPurchase && Boolean(verified.isCompleted),
              status: ledgerStatus,
              source: entry.source,
              reason: entry.reason,
              lastErrorCode: isCanceledPurchase ? "PURCHASE_CANCELED" : null,
              lastError: isCanceledPurchase ? "취소 또는 환불된 결제 건입니다." : null,
              meta: {
                apiSource: verified.apiSource,
                offerTags: verified.offerTags,
                testPurchase: Boolean(verified.testPurchase),
                ...(pendingMsg ? { userMessage: pendingMsg } : {}),
                ...(usageLimit?.quotaKey ? { quotaKey: usageLimit.quotaKey } : {}),
                ...(verified.subscriptionState ? { subscriptionState: verified.subscriptionState } : {}),
                ...(verified.expiryTime ? { expiryTime: verified.expiryTime } : {}),
                ...(verified.startTime ? { startTime: verified.startTime } : {}),
                ...(verified.autoRenewEnabled !== undefined && verified.autoRenewEnabled !== null
                  ? { autoRenewEnabled: verified.autoRenewEnabled }
                  : {}),
                ...(verified.isPrepaid ? { isPrepaid: true } : {}),
                ...(verified.willCancelAtExpiry ? { willCancelAtExpiry: true } : {}),
              },
            }).catch((dbErr) => {
              console.error("[IAP] upsertIapPurchaseInDb failed in unconsumed POST:", dbErr);
              return null;
            });

            if (verified.productType === "subscription" && !grantedToOtherUser) {
              const ownership = await checkPurchaseTokenOwnership(env.DB, entry.purchaseToken, auth.sub);
              if (!ownership.conflict) {
                await syncVerifiedSubscriptionRecordAndQuota(env, {
                  userKey: auth.sub,
                  purchaseToken: entry.purchaseToken,
                  verified,
                  skuFallback: resolvedSku,
                  orderIdFallback: resolvedOrderId,
                  source: entry.source,
                  syncReason: entry.reason,
                }).catch(() => null);
              }
            }

            if (isCanceledPurchase && !includeConsumed) {
              continue;
            }

            if (consumption.isConsumed) {
              consumedCount += 1;
              if (!includeConsumed) continue;
            } else {
              unconsumedCount += 1;
            }

            if (alreadyGranted) alreadyGrantedCount += 1;
            else notGrantedCount += 1;

            const matchedRaw = resolvedSku ? cachedItems.find((p) => p.sku === resolvedSku) || null : null;
            const matchedProduct = matchedRaw ? formatPublicIapProduct(matchedRaw) : null;
            let selectedOption = null;
            if (matchedProduct) {
              if (verified.purchaseOptionId && Array.isArray(matchedProduct.purchaseOptions)) {
                selectedOption =
                  matchedProduct.purchaseOptions.find((o) => o.purchaseOptionId === verified.purchaseOptionId) || null;
              } else if (verified.basePlanId && Array.isArray(matchedProduct.basePlans)) {
                selectedOption =
                  matchedProduct.basePlans.find((b) => b.basePlanId === verified.basePlanId) || null;
              }
            }

            results.push({
              ok: true,
              purchaseToken: entry.purchaseToken,
              purchaseTokenMasked: maskPurchaseToken(entry.purchaseToken),
              apiSource: verified.apiSource,
              productType: verified.productType,
              sku: resolvedSku,
              optionId: verifiedOptionId,
              purchaseOptionId: verified.purchaseOptionId,
              basePlanId: verified.basePlanId,
              offerId: verified.offerId,
              orderId: verified.orderId,
              quantity: verified.quantity,
              isCompleted: verified.isCompleted,
              isPending: isPendingPurchase,
              isCanceled: isCanceledPurchase,
              purchaseState: verified.purchaseState,
              subscriptionState: verified.subscriptionState || null,
              expiryTime: verified.expiryTime || null,
              acknowledgementState: verified.acknowledgementState,
              isAcknowledged: acknowledgement.isAcknowledged,
              consumptionState: consumption.raw,
              consumptionStatus: consumption.status,
              isConsumed: consumption.isConsumed,
              alreadyGranted,
              grantedToCurrentUser,
              grantedToOtherUser,
              grantLogId: grantedToCurrentUser ? Number(existingLog.id) : null,
              grantedAt: grantedToCurrentUser ? existingLog.created_at || null : null,
              pendingSynced: Boolean(pendingRecord),
              pendingId: pendingRecord?.id ?? pendingRecord?.pendingId ?? null,
              testPurchase: Boolean(verified.testPurchase),
              canConsume:
                !isPendingPurchase &&
                !isCanceledPurchase &&
                !consumption.isConsumed &&
                verified.productType !== "subscription",
              needsGrant: !isPendingPurchase && !isCanceledPurchase && verified.isCompleted && !consumption.isConsumed && !alreadyGranted,
              message: pendingMsg,
              userMessage: pendingMsg,
              selectedOption,
              usageLimit,
            });
          } catch (err) {
            if (err && typeof err === "object" && (err.isCanceled || err.isPending)) {
              const ledgerUserKey = grantedToOtherUser && existingLog?.user_key ? existingLog.user_key : auth.sub;
              await upsertIapPurchaseInDb(env.DB, {
                userKey: ledgerUserKey,
                purchaseToken: entry.purchaseToken,
                sku: entry.sku,
                productType: entry.productType === "auto" ? "inapp" : entry.productType,
                orderId: entry.orderId,
                purchaseState: err.isCanceled ? "CANCELED" : "PENDING",
                isCompleted: false,
                status: err.isCanceled ? "canceled" : "pending_payment",
                source: entry.source,
                reason: entry.reason,
                lastErrorCode: err.code || null,
                lastError: err.message || String(err),
              }).catch(() => null);
            }
            failedCount += 1;
            results.push({
              ok: false,
              purchaseToken: entry.purchaseToken,
              purchaseTokenMasked: maskPurchaseToken(entry.purchaseToken),
              sku: entry.sku,
              alreadyGranted,
              grantedToCurrentUser,
              grantedToOtherUser,
              code: err && typeof err === "object" && err.code ? err.code : "VERIFY_FAILED",
              error: err instanceof Error ? err.message : String(err),
            });
          }
        }

        return jsonResponse(
          {
            ok: true,
            userKey: auth.sub,
            summary: {
              requestedCount: deduped.length,
              returnedCount: results.length,
              unconsumedCount,
              consumedCount,
              alreadyGrantedCount,
              notGrantedCount,
              failedCount,
            },
            purchases: results,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "Google Play 미소비 결제 내역을 확인하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/iap/purchases/consume" ||
        url.pathname === "/api/payments/consume" ||
        url.pathname === "/api/usage/purchase/consume") &&
      request.method === "POST"
    ) {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: auth.error || "로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const purchaseToken = String(body.purchaseToken ?? body.purchase_token ?? "").trim();
        if (!purchaseToken) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_TOKEN_REQUIRED",
              error: "소비 처리를 위해 purchaseToken이 필요합니다.",
            },
            400
          );
        }

        const grantedMap = await findGrantedPurchasesByTokensFromDb(env.DB, [purchaseToken]);
        const existingLog = grantedMap.get(purchaseToken) || null;
        if (existingLog && String(existingLog.user_key) !== String(auth.sub)) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_TOKEN_OWNED_BY_OTHER_USER",
              error: "다른 계정으로 반영된 결제 토큰입니다.",
            },
            409
          );
        }

        let sku = String(body.sku ?? body.productId ?? body.product_id ?? existingLog?.sku ?? "").trim();
        if (!sku) {
          const verified = await verifyGooglePlayPurchase(env, {
            sku: null,
            productType: "inapp",
            purchaseToken,
            requireCompleted: false,
          });
          sku = String(verified.sku || "").trim();
        }
        if (!sku) {
          return jsonResponse({ ok: false, error: "상품 ID(sku)를 확인할 수 없습니다." }, 400);
        }

        const existingPurchase = await getIapPurchaseByTokenInDb(env.DB, purchaseToken);
        if (existingPurchase && String(existingPurchase.user_key) !== String(auth.sub)) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_TOKEN_OWNED_BY_OTHER_USER",
              error: "다른 계정으로 반영된 결제 토큰입니다.",
            },
            409
          );
        }

        const result = await consumeGooglePlayProductPurchase(env, { sku, purchaseToken });
        const nowIso = new Date().toISOString();
        if (existingLog?.id) {
          await updatePurchaseLogMetaInDb(env.DB, existingLog.id, {
            consumptionState: result.consumptionState,
            acknowledgementState: result.acknowledgementState,
            consumedAt: nowIso,
            playFinalizeStatus: result.alreadyConsumed ? "already_done" : "succeeded",
            playFinalizeError: null,
            playCheckedAt: nowIso,
          });
        }
        const savedPurchase = await upsertIapPurchaseInDb(env.DB, {
          userKey: auth.sub,
          purchaseToken,
          sku: result.sku || sku,
          productType: existingPurchase?.product_type || "inapp",
          orderId: existingPurchase?.order_id || existingLog?.order_id || null,
          purchaseOptionId: existingPurchase?.purchase_option_id || null,
          basePlanId: existingPurchase?.base_plan_id || null,
          offerId: existingPurchase?.offer_id || null,
          quantity: existingPurchase?.quantity || 1,
          purchaseState: "PURCHASED",
          consumptionState: result.consumptionState,
          acknowledgementState: result.acknowledgementState,
          isCompleted: true,
          status: "completed",
          source: "consume_api",
          lastErrorCode: null,
          lastError: null,
          meta: {
            consumedAt: nowIso,
            playFinalize: {
              attempted: true,
              succeeded: true,
              action: "consume",
              status: result.alreadyConsumed ? "already_done" : "succeeded",
              retryable: false,
              error: null,
            },
          },
        }).catch((err) => {
          console.error("[IAP] upsertIapPurchaseInDb failed in consume API:", err);
          return null;
        });

        return jsonResponse(
          {
            ok: true,
            sku: result.sku,
            purchaseTokenMasked: maskPurchaseToken(purchaseToken),
            alreadyConsumed: result.alreadyConsumed,
            consumptionState: result.consumptionState,
            acknowledgementState: result.acknowledgementState,
            dbUpdated: Boolean(existingLog?.id || savedPurchase),
            grantLogId: existingLog?.id ? Number(existingLog.id) : null,
            purchaseStatus: savedPurchase?.status || null,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            ...(err && typeof err === "object" && err.code ? { code: err.code } : {}),
            error: status !== 500 ? err.message : "Google Play 소비(consume) 처리 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/iap/purchases/acknowledge" ||
        url.pathname === "/api/payments/acknowledge") &&
      request.method === "POST"
    ) {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: auth.error || "로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const purchaseToken = String(body.purchaseToken ?? body.purchase_token ?? "").trim();
        if (!purchaseToken) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_TOKEN_REQUIRED",
              error: "확정 처리를 위해 purchaseToken이 필요합니다.",
            },
            400
          );
        }

        const grantedMap = await findGrantedPurchasesByTokensFromDb(env.DB, [purchaseToken]);
        const existingLog = grantedMap.get(purchaseToken) || null;
        if (existingLog && String(existingLog.user_key) !== String(auth.sub)) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_TOKEN_OWNED_BY_OTHER_USER",
              error: "다른 계정으로 반영된 결제 토큰입니다.",
            },
            409
          );
        }

        let sku = String(body.sku ?? body.productId ?? body.product_id ?? existingLog?.sku ?? "").trim();
        const rawType = String(body.productType ?? body.product_type ?? existingLog?.product_type ?? "inapp")
          .trim()
          .toLowerCase();
        let productType = rawType === "subscription" ? "subscription" : "inapp";

        if (!sku) {
          const verified = await verifyGooglePlayPurchase(env, {
            sku: null,
            productType: rawType === "auto" ? "auto" : productType,
            purchaseToken,
            requireCompleted: false,
          });
          sku = String(verified.sku || "").trim();
          productType = verified.productType === "subscription" ? "subscription" : "inapp";
        }
        if (!sku) {
          return jsonResponse({ ok: false, error: "상품 ID(sku)를 확인할 수 없습니다." }, 400);
        }

        const existingPurchase = await getIapPurchaseByTokenInDb(env.DB, purchaseToken);
        if (existingPurchase && String(existingPurchase.user_key) !== String(auth.sub)) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_TOKEN_OWNED_BY_OTHER_USER",
              error: "다른 계정으로 반영된 결제 토큰입니다.",
            },
            409
          );
        }

        const result = await acknowledgeGooglePlayPurchase(env, {
          sku,
          productType,
          purchaseToken,
          developerPayload: typeof body.developerPayload === "string" ? body.developerPayload : null,
        });
        const nowIso = new Date().toISOString();
        if (existingLog?.id) {
          await updatePurchaseLogMetaInDb(env.DB, existingLog.id, {
            acknowledgementState: result.acknowledgementState,
            acknowledgedAt: nowIso,
            playFinalizeStatus: result.alreadyAcknowledged ? "already_done" : "succeeded",
            playFinalizeError: null,
            playCheckedAt: nowIso,
          });
        }
        const isInappStillUnconsumed =
          productType !== "subscription" &&
          !normalizeConsumptionState(existingPurchase?.consumption_state).isConsumed;
        const nextStatus =
          existingPurchase?.status === "canceled"
            ? "canceled"
            : isInappStillUnconsumed && existingPurchase?.status === "pending_grant"
              ? "pending_grant"
              : "completed";
        const savedPurchase = await upsertIapPurchaseInDb(env.DB, {
          userKey: auth.sub,
          purchaseToken,
          sku: result.sku || sku,
          productType: result.productType || productType,
          orderId: existingPurchase?.order_id || existingLog?.order_id || null,
          purchaseOptionId: existingPurchase?.purchase_option_id || null,
          basePlanId: existingPurchase?.base_plan_id || null,
          offerId: existingPurchase?.offer_id || null,
          quantity: existingPurchase?.quantity || 1,
          purchaseState: existingPurchase?.purchase_state || "PURCHASED",
          consumptionState: existingPurchase?.consumption_state || null,
          acknowledgementState: result.acknowledgementState,
          isCompleted: nextStatus !== "canceled",
          status: nextStatus,
          source: "acknowledge_api",
          lastErrorCode: null,
          lastError: null,
          meta: {
            acknowledgedAt: nowIso,
            playFinalize: {
              attempted: true,
              succeeded: true,
              action: "acknowledge",
              status: result.alreadyAcknowledged ? "already_done" : "succeeded",
              retryable: false,
              error: null,
            },
          },
        }).catch((err) => {
          console.error("[IAP] upsertIapPurchaseInDb failed in acknowledge API:", err);
          return null;
        });

        if (productType === "subscription") {
          await env.DB
            .prepare(
              `UPDATE user_subscriptions
               SET acknowledgement_state = ?2,
                   last_synced_at = datetime('now'),
                   updated_at = datetime('now')
               WHERE purchase_token = ?1 AND user_key = ?3`
            )
            .bind(purchaseToken, result.acknowledgementState || "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED", auth.sub)
            .run()
            .catch(() => null);
        }

        return jsonResponse(
          {
            ok: true,
            sku: result.sku,
            productType: result.productType,
            purchaseTokenMasked: maskPurchaseToken(purchaseToken),
            alreadyAcknowledged: result.alreadyAcknowledged,
            acknowledgementState: result.acknowledgementState,
            dbUpdated: Boolean(existingLog?.id || savedPurchase),
            grantLogId: existingLog?.id ? Number(existingLog.id) : null,
            purchaseStatus: savedPurchase?.status || null,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            ...(err && typeof err === "object" && err.code ? { code: err.code } : {}),
            error: status !== 500 ? err.message : "Google Play 확정(acknowledge) 처리 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/iap/purchases/refund" ||
        url.pathname === "/api/payments/refund" ||
        url.pathname === "/api/usage/refund") &&
      request.method === "POST"
    ) {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: auth.error || "로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const rawPurchaseId = body.purchaseId ?? body.id ?? null;
        const purchaseId =
          rawPurchaseId !== null && rawPurchaseId !== undefined && Number(rawPurchaseId) > 0
            ? Math.floor(Number(rawPurchaseId))
            : null;
        const purchaseToken =
          String(body.purchaseToken ?? body.purchase_token ?? body.token ?? "").trim() || null;
        const orderId = String(body.orderId ?? body.order_id ?? "").trim() || null;
        const reason =
          String(body.reason ?? body.refundReason ?? "user_requested").trim().slice(0, 200) ||
          "user_requested";

        if (!purchaseId && !purchaseToken && !orderId) {
          return jsonResponse(
            {
              ok: false,
              code: "REFUND_TARGET_REQUIRED",
              error: "환불 요청을 위해 purchaseId, purchaseToken, 또는 orderId 중 하나가 필요합니다.",
            },
            400
          );
        }

        const lookup = await findUserIapPurchaseForRefundFromDb(env.DB, {
          userKey: auth.sub,
          purchaseId,
          purchaseToken,
          orderId,
        });
        if (!lookup.found) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_NOT_FOUND",
              error: "해당 구매 내역을 찾을 수 없습니다.",
            },
            404
          );
        }
        if (lookup.forbidden || !lookup.purchaseRow) {
          return jsonResponse(
            {
              ok: false,
              code: "FORBIDDEN",
              error: "본인의 구매 내역만 환불 요청할 수 있습니다.",
            },
            403
          );
        }

        let purchaseRow = lookup.purchaseRow;
        let resolvedOrderId = purchaseRow.order_id ? String(purchaseRow.order_id).trim() : null;
        const rawTok = purchaseRow.purchase_token ? String(purchaseRow.purchase_token).trim() : "";

        // Sync live Play state & resolve missing orderId before evaluating eligibility
        if (rawTok && !rawTok.startsWith("order:") && purchaseRow.status !== "canceled") {
          const liveVerified = await verifyGooglePlayPurchase(env, {
            sku: purchaseRow.sku || null,
            productType: purchaseRow.product_type === "subscription" ? "subscription" : "inapp",
            purchaseToken: rawTok,
            requireCompleted: false,
          }).catch(() => null);

          if (liveVerified) {
            if (liveVerified.orderId && !resolvedOrderId) {
              resolvedOrderId = String(liveVerified.orderId).trim();
            }
            if (isPurchaseCanceled(liveVerified.purchaseState)) {
              await upsertIapPurchaseInDb(env.DB, {
                userKey: auth.sub,
                purchaseToken: rawTok,
                sku: liveVerified.sku || purchaseRow.sku || null,
                productType: liveVerified.productType || purchaseRow.product_type || "inapp",
                orderId: resolvedOrderId || purchaseRow.order_id || null,
                purchaseOptionId: liveVerified.purchaseOptionId || purchaseRow.purchase_option_id || null,
                basePlanId: liveVerified.basePlanId || purchaseRow.base_plan_id || null,
                offerId: liveVerified.offerId || purchaseRow.offer_id || null,
                quantity: liveVerified.quantity || purchaseRow.quantity || 1,
                purchaseState: liveVerified.purchaseState || "CANCELED",
                consumptionState: liveVerified.consumptionState ?? purchaseRow.consumption_state ?? null,
                acknowledgementState:
                  liveVerified.acknowledgementState ?? purchaseRow.acknowledgement_state ?? null,
                isCompleted: false,
                status: "canceled",
                source: purchaseRow.source || "user_refund_sync",
                lastErrorCode: "PURCHASE_CANCELED",
                lastError: "Already canceled/refunded on Google Play",
              }).catch(() => null);

              return jsonResponse(
                {
                  ok: false,
                  code: "ALREADY_REFUNDED",
                  error: "이미 Google Play에서 취소 또는 환불 처리된 구매 건입니다.",
                },
                409,
                { "Cache-Control": "no-store" }
              );
            }
            if (isPurchasePending(liveVerified.purchaseState)) {
              return jsonResponse(
                {
                  ok: false,
                  code: "PURCHASE_PENDING",
                  error: "결제 승인 대기 중인 건은 환불할 수 없습니다.",
                },
                409,
                { "Cache-Control": "no-store" }
              );
            }
          }
        }

        const evalRes = await getUserPurchaseRefundEligibilityFromDb(env.DB, {
          userKey: auth.sub,
          purchaseRow:
            resolvedOrderId && !purchaseRow.order_id
              ? { ...purchaseRow, order_id: resolvedOrderId }
              : purchaseRow,
        });

        if (!evalRes.eligibility.refundEligible) {
          const rejectStatus =
            evalRes.eligibility.refundIneligibleReason === "MISSING_ORDER_ID" ? 400 : 409;
          return jsonResponse(
            {
              ok: false,
              code: evalRes.eligibility.refundIneligibleReason || "REFUND_NOT_ELIGIBLE",
              error: evalRes.eligibility.refundMessage || "환불이 불가능한 구매 건입니다.",
              eligibility: evalRes.eligibility,
            },
            rejectStatus,
            { "Cache-Control": "no-store" }
          );
        }

        const claimRes = await claimAndClawbackUserPurchaseRefundInDb(env.DB, {
          userKey: auth.sub,
          purchaseId: Number(purchaseRow.id),
          resolvedOrderId,
        });
        if (!claimRes.ok) {
          return jsonResponse(
            {
              ok: false,
              code: claimRes.code || "REFUND_NOT_ELIGIBLE",
              error: claimRes.error || "환불을 처리할 수 없습니다.",
              ...(claimRes.eligibility ? { eligibility: claimRes.eligibility } : {}),
            },
            claimRes.status || 409,
            { "Cache-Control": "no-store" }
          );
        }

        let playRefundResult = null;
        try {
          playRefundResult = await refundGooglePlayPurchase(env, {
            orderId: resolvedOrderId || purchaseRow.order_id || null,
            sku: purchaseRow.sku || null,
            productType: purchaseRow.product_type || "inapp",
            purchaseToken: rawTok || null,
            revoke: true,
          });
        } catch (playErr) {
          await rollbackUserPurchaseRefundClaimInDb(env.DB, claimRes.rollbackState);
          const errStatus =
            playErr && typeof playErr === "object" && typeof playErr.status === "number"
              ? playErr.status
              : 502;
          return jsonResponse(
            {
              ok: false,
              code: (playErr && typeof playErr === "object" && playErr.code) || "GOOGLE_PLAY_REFUND_FAILED",
              error:
                playErr instanceof Error
                  ? playErr.message
                  : "Google Play 환불 요청 중 오류가 발생했습니다.",
            },
            errStatus,
            { "Cache-Control": "no-store" }
          );
        }

        const finalized = await finalizeUserPurchaseRefundInDb(env.DB, {
          rollbackState: claimRes.rollbackState,
          playRefundResult,
          reason,
        });

        return jsonResponse(
          {
            ok: true,
            refunded: true,
            revoked: Boolean(playRefundResult?.revoked ?? true),
            alreadyCanceledOnPlay: Boolean(playRefundResult?.alreadyCanceled),
            apiSource: playRefundResult?.apiSource || "orders.refund",
            message: "환불 요청이 완료되었으며 지급된 이용 권한이 회수되었습니다.",
            purchase: finalized.purchase,
            quota: finalized.quota,
            refundLog: finalized.refundLog,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            ...(err && typeof err === "object" && err.code ? { code: err.code } : {}),
            error: status !== 500 ? err.message : "환불 요청 처리 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/iap/subscriptions" ||
        url.pathname === "/api/payments/subscriptions" ||
        url.pathname === "/api/usage/subscriptions") &&
      request.method === "GET"
    ) {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: auth.error || "구독 상태 조회에는 로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const rawQuotaKey = url.searchParams.get("quotaKey") ?? url.searchParams.get("quota_key") ?? "";
        const quotaKey = rawQuotaKey ? normalizeQuotaKey(rawQuotaKey) : null;
        if (rawQuotaKey && !quotaKey) {
          return jsonResponse(
            { ok: false, error: "quotaKey 형식이 올바르지 않습니다. (영문/숫자/._:- 1~64자)" },
            400
          );
        }

        const includePurchaseToken =
          url.searchParams.get("includeToken") === "true" ||
          url.searchParams.get("includePurchaseToken") === "true";
        const refreshPlay = url.searchParams.get("refreshPlay") === "true";

        let refreshedFromPlay = false;
        const changes = [];

        if (refreshPlay) {
          const initialList = await listUserSubscriptionsFromDb(env.DB, {
            userKey: auth.sub,
            quotaKey,
            includePurchaseToken: true,
          });
          refreshedFromPlay = true;
          for (const sub of initialList.subscriptions.slice(0, 20)) {
            if (!sub.purchaseToken) continue;
            try {
              const verified = await verifyGooglePlayPurchase(env, {
                sku: sub.sku,
                productType: "subscription",
                purchaseToken: sub.purchaseToken,
                requireCompleted: false,
              });
              const syncRes = await syncVerifiedSubscriptionRecordAndQuota(env, {
                userKey: auth.sub,
                purchaseToken: sub.purchaseToken,
                verified,
                skuFallback: sub.sku,
                orderIdFallback: sub.orderId,
                source: "refresh_play_get",
                syncReason: "subscriptions_get_refresh",
                quotaKeyOverride: quotaKey || sub.quotaKey || null,
              });
              if (syncRes?.subUpsert?.changed) {
                changes.push({
                  sku: syncRes.subUpsert.savedRow?.sku || sub.sku,
                  changeType: syncRes.subUpsert.changeType,
                  changeReasons: syncRes.subUpsert.changeReasons,
                  subscription: syncRes.subUpsert.savedRow,
                });
              }
            } catch (err) {
              console.warn("[IAP] subscriptions GET refreshPlay verify failed:", err?.message || err);
            }
          }
        }

        const [subSummary, quotaResult] = await Promise.all([
          listUserSubscriptionsFromDb(env.DB, {
            userKey: auth.sub,
            quotaKey,
            includePurchaseToken,
          }),
          getUserUsageQuotaFromDb(env.DB, auth.sub, {
            quotaKey,
            skipInitialGrant: true,
          }),
        ]);

        return jsonResponse(
          {
            ok: true,
            userKey: auth.sub,
            isSubscribed: subSummary.isSubscribed,
            subscriptionStatus: subSummary.subscriptionStatus,
            subscription: subSummary.activeSubscription,
            activeSubscriptions: subSummary.activeSubscriptions,
            subscriptions: subSummary.subscriptions,
            lastSyncedAt: subSummary.lastSyncedAt,
            refreshedFromPlay,
            changed: changes.length > 0,
            changes,
            quotas: quotaResult.quotas,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "구독 상태 조회 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/iap/subscriptions/sync" ||
        url.pathname === "/api/payments/subscriptions/sync" ||
        url.pathname === "/api/usage/subscriptions/sync") &&
      request.method === "POST"
    ) {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: auth.error || "구독 동기화에는 로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const hasArrayInput = Array.isArray(body.purchases) || Array.isArray(body.purchaseTokens);
        const reconcileMissing =
          hasArrayInput ? body.reconcileMissing !== false : body.reconcileMissing === true;
        const autoAcknowledge = body.autoAcknowledge !== false && body.auto_acknowledge !== false;
        const includePurchaseToken =
          body.includeToken === true || body.includePurchaseToken === true;
        const syncReason = String(body.reason ?? body.syncReason ?? body.sync_reason ?? "").trim() || null;
        const syncSource = normalizeIapSyncSource(body.source, syncReason, "app_launch_sync");

        const rawEntries = [];
        if (Array.isArray(body.purchases)) {
          for (const item of body.purchases) {
            if (typeof item === "string") {
              rawEntries.push({ purchaseToken: item });
            } else if (item && typeof item === "object") {
              rawEntries.push(item);
            }
          }
        }
        if (Array.isArray(body.purchaseTokens)) {
          for (const tok of body.purchaseTokens) {
            if (typeof tok === "string") {
              rawEntries.push({ purchaseToken: tok });
            }
          }
        }
        const singleToken = String(body.purchaseToken ?? body.purchase_token ?? "").trim();
        if (singleToken) {
          rawEntries.push({
            purchaseToken: singleToken,
            sku: body.sku ?? body.productId ?? body.product_id ?? null,
            orderId: body.orderId ?? body.order_id ?? null,
            basePlanId: body.basePlanId ?? body.base_plan_id ?? null,
            offerId: body.offerId ?? body.offer_id ?? null,
          });
        }

        if (!hasArrayInput && rawEntries.length === 0) {
          return jsonResponse(
            {
              ok: false,
              code: "SUBSCRIPTION_SYNC_INPUT_REQUIRED",
              error: "동기화할 purchases 배열, purchaseTokens 배열, 또는 purchaseToken이 필요합니다.",
            },
            400
          );
        }

        const dedupedMap = new Map();
        for (const item of rawEntries) {
          const tok = String(item?.purchaseToken ?? item?.purchase_token ?? "").trim();
          if (!tok || tok.length > 2048) continue;
          if (!dedupedMap.has(tok)) {
            dedupedMap.set(tok, {
              purchaseToken: tok,
              sku: String(item?.sku ?? item?.productId ?? item?.product_id ?? "").trim() || null,
              orderId: String(item?.orderId ?? item?.order_id ?? "").trim() || null,
            });
          }
        }

        if (dedupedMap.size > 50) {
          return jsonResponse(
            {
              ok: false,
              code: "TOO_MANY_SUBSCRIPTION_TOKENS",
              error: "한 번에 최대 50개의 구독 토큰만 동기화할 수 있습니다.",
            },
            400
          );
        }

        const submittedEntries = Array.from(dedupedMap.values());
        const existingBeforeList = await listUserSubscriptionsFromDb(env.DB, {
          userKey: auth.sub,
          includePurchaseToken: true,
        });

        const results = [];
        const changes = [];
        let verifiedCount = 0;
        let reconciledCount = 0;
        let failedCount = 0;

        const processSubscriptionToken = async ({ purchaseToken, sku = null, orderId = null, mode = "submitted" }) => {
          const ownership = await checkPurchaseTokenOwnership(env.DB, purchaseToken, auth.sub);
          if (ownership.conflict) {
            if (!hasArrayInput && submittedEntries.length === 1) {
              const err = new Error("다른 계정으로 이미 등록된 구독 결제 토큰입니다.");
              err.status = 409;
              err.code = "PURCHASE_TOKEN_OWNED_BY_OTHER_USER";
              throw err;
            }
            failedCount += 1;
            results.push({
              ok: false,
              mode,
              sku,
              purchaseTokenMasked: maskPurchaseToken(purchaseToken),
              grantedToOtherUser: true,
              code: "PURCHASE_TOKEN_OWNED_BY_OTHER_USER",
              error: "다른 계정으로 이미 등록된 구독 결제 토큰입니다.",
            });
            return;
          }

          try {
            const verified = await verifyGooglePlayPurchase(env, {
              sku,
              productType: "subscription",
              purchaseToken,
              requireCompleted: false,
            });

            const resolvedSku = verified.sku || sku || null;
            const resolvedOrderId = verified.orderId || orderId || null;
            let finalAckState = verified.acknowledgementState || null;
            let acknowledgedNow = false;

            if (
              autoAcknowledge &&
              verified.isEntitled &&
              !normalizeAcknowledgementState(finalAckState).isAcknowledged &&
              resolvedSku
            ) {
              try {
                const ack = await acknowledgeGooglePlayPurchase(env, {
                  sku: resolvedSku,
                  productType: "subscription",
                  purchaseToken,
                });
                finalAckState = ack.acknowledgementState;
                acknowledgedNow = !ack.alreadyAcknowledged;
              } catch (ackErr) {
                console.warn("[IAP] subscriptions/sync autoAcknowledge failed:", ackErr?.message || ackErr);
              }
            }

            const syncRes = await syncVerifiedSubscriptionRecordAndQuota(env, {
              userKey: auth.sub,
              purchaseToken,
              verified: {
                ...verified,
                acknowledgementState: finalAckState,
              },
              skuFallback: resolvedSku,
              orderIdFallback: resolvedOrderId,
              source: syncSource,
              syncReason: syncReason || (mode === "reconciled" ? "reconcile_missing" : null),
            });

            const ledgerStatus = verified.isCanceled
              ? "canceled"
              : verified.isPending
                ? "pending_payment"
                : "completed";
            await upsertIapPurchaseInDb(env.DB, {
              userKey: auth.sub,
              purchaseToken,
              sku: resolvedSku,
              productType: "subscription",
              orderId: resolvedOrderId,
              basePlanId: verified.basePlanId || null,
              offerId: verified.offerId || null,
              quantity: 1,
              purchaseState: verified.isCanceled
                ? "CANCELED"
                : verified.isPending
                  ? "PENDING"
                  : verified.purchaseState || "SUBSCRIPTION_STATE_ACTIVE",
              acknowledgementState: finalAckState,
              isCompleted: Boolean(verified.isEntitled),
              status: ledgerStatus,
              source: syncSource,
              reason: syncReason,
              lastErrorCode: verified.isCanceled ? "SUBSCRIPTION_INACTIVE" : null,
              lastError: verified.isCanceled ? `Subscription state: ${verified.subscriptionState}` : null,
              meta: {
                apiSource: verified.apiSource,
                testPurchase: Boolean(verified.testPurchase),
                quotaKey: syncRes?.quotaKey || "default",
                subscriptionState: verified.subscriptionState || null,
                expiryTime: verified.expiryTime || null,
                startTime: verified.startTime || null,
                autoRenewEnabled: verified.autoRenewEnabled ?? null,
                isPrepaid: Boolean(verified.isPrepaid),
                willCancelAtExpiry: Boolean(verified.willCancelAtExpiry),
              },
            }).catch(() => null);

            if (mode === "reconciled") reconciledCount += 1;
            else verifiedCount += 1;

            const savedSub = syncRes?.subUpsert?.savedRow || null;
            if (syncRes?.subUpsert?.changed) {
              changes.push({
                mode,
                sku: resolvedSku,
                changeType: syncRes.subUpsert.changeType,
                changeReasons: syncRes.subUpsert.changeReasons,
                previous: syncRes.subUpsert.previousRow,
                current: savedSub,
              });
            }

            results.push({
              ok: true,
              mode,
              sku: resolvedSku,
              orderId: resolvedOrderId,
              purchaseTokenMasked: maskPurchaseToken(purchaseToken),
              changed: Boolean(syncRes?.subUpsert?.changed),
              changeType: syncRes?.subUpsert?.changeType || "unchanged",
              acknowledgedNow,
              quotaAction: syncRes?.quotaSync?.action || "unchanged",
              subscription: savedSub,
            });
          } catch (verifyErr) {
            failedCount += 1;
            results.push({
              ok: false,
              mode,
              sku,
              purchaseTokenMasked: maskPurchaseToken(purchaseToken),
              code: verifyErr?.code || "SUBSCRIPTION_VERIFY_FAILED",
              error: verifyErr instanceof Error ? verifyErr.message : String(verifyErr),
            });
          }
        };

        for (const entry of submittedEntries) {
          await processSubscriptionToken({
            purchaseToken: entry.purchaseToken,
            sku: entry.sku,
            orderId: entry.orderId,
            mode: "submitted",
          });
        }

        if (reconcileMissing) {
          const submittedTokens = new Set(submittedEntries.map((e) => e.purchaseToken));
          const missingActiveSubs = existingBeforeList.subscriptions.filter(
            (s) => s.isSubscribed && s.purchaseToken && !submittedTokens.has(s.purchaseToken)
          );
          for (const missingSub of missingActiveSubs) {
            await processSubscriptionToken({
              purchaseToken: missingSub.purchaseToken,
              sku: missingSub.sku,
              orderId: missingSub.orderId,
              mode: "reconciled",
            });
          }
        }

        const [finalSummary, finalQuotas] = await Promise.all([
          listUserSubscriptionsFromDb(env.DB, {
            userKey: auth.sub,
            includePurchaseToken,
          }),
          getUserUsageQuotaFromDb(env.DB, auth.sub, {
            skipInitialGrant: true,
          }),
        ]);

        return jsonResponse(
          {
            ok: true,
            userKey: auth.sub,
            changed: changes.length > 0,
            changes,
            isSubscribed: finalSummary.isSubscribed,
            subscriptionStatus: finalSummary.subscriptionStatus,
            subscription: finalSummary.activeSubscription,
            activeSubscriptions: finalSummary.activeSubscriptions,
            subscriptions: finalSummary.subscriptions,
            lastSyncedAt: finalSummary.lastSyncedAt,
            summary: {
              submittedCount: submittedEntries.length,
              verifiedCount,
              reconciledCount,
              changedCount: changes.length,
              failedCount,
            },
            results,
            quotas: finalQuotas.quotas,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            ...(err && typeof err === "object" && err.code ? { code: err.code } : {}),
            error: status !== 500 ? err.message : "구독 상태 동기화 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/iap/rtdn" ||
        url.pathname === "/api/iap/webhook" ||
        url.pathname === "/api/webhooks/google-play") &&
      request.method === "POST"
    ) {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object") {
          return jsonResponse({ ok: false, error: "유효한 JSON 본문이 필요합니다." }, 400);
        }

        let payload = body;
        // 1. Google Cloud Pub/Sub Push format: body.message.data is Base64 encoded
        if (body.message && typeof body.message.data === "string") {
          try {
            const rawData = body.message.data;
            const decodedStr =
              typeof atob === "function"
                ? atob(rawData)
                : Buffer.from(rawData, "base64").toString("utf-8");
            payload = JSON.parse(decodedStr);
          } catch (e) {
            console.error("[RTDN] PubSub message.data decoding failed:", e);
            return jsonResponse({ ok: true, status: "malformed_pubsub_data_ignored" }, 200);
          }
        }

        console.log("[RTDN] Notification payload received:", JSON.stringify(payload));

        // 2. Handle Google Play Test Notification
        if (payload.testNotification) {
          console.log("[RTDN] 200 OK - Test notification received:", payload.testNotification);
          return jsonResponse(
            {
              ok: true,
              status: "test_notification_acknowledged",
              version: payload.testNotification.version || payload.version || "1.0",
            },
            200
          );
        }

        const oneTimeNotif = payload.oneTimeProductNotification;
        const subNotif = payload.subscriptionNotification;

        // 3. Handle One-Time In-App Product Notification (ONE_TIME_PRODUCT_PURCHASED, etc.)
        if (oneTimeNotif) {
          const notificationType = Number(oneTimeNotif.notificationType);
          const purchaseToken = String(oneTimeNotif.purchaseToken || "").trim();
          const sku = String(oneTimeNotif.sku || "").trim() || null;

          if (!purchaseToken) {
            return jsonResponse({ ok: true, status: "missing_purchase_token_ignored" }, 200);
          }

          // Type 2: ONE_TIME_PRODUCT_CANCELED (환불 / 취소)
          if (notificationType === 2) {
            await env.DB
              .prepare(
                `UPDATE iap_purchases
                 SET status = 'canceled',
                     purchase_state = 'CANCELED',
                     is_completed = 0,
                     last_error_code = 'PURCHASE_CANCELED',
                     last_error = 'RTDN ONE_TIME_PRODUCT_CANCELED',
                     updated_at = datetime('now')
                 WHERE purchase_token = ?1`
              )
              .bind(purchaseToken)
              .run()
              .catch(() => null);
            console.log(`[RTDN] 200 OK - ONE_TIME_PRODUCT_CANCELED: marked canceled ${maskPurchaseToken(purchaseToken)}`);
            return jsonResponse(
              {
                ok: true,
                status: "purchase_canceled_processed",
                notificationType: 2,
                purchaseTokenMasked: maskPurchaseToken(purchaseToken),
              },
              200
            );
          }

          // Type 1: ONE_TIME_PRODUCT_PURCHASED (대기 결제 승인 완료 등)
          // First check if already granted
          const existingGrant = await env.DB
            .prepare("SELECT * FROM user_usage_quota_logs WHERE purchase_token = ?1 AND action = 'grant' LIMIT 1")
            .bind(purchaseToken)
            .first();

          if (existingGrant) {
            const logMeta = safeParseJsonObject(existingGrant.meta_json, {});
            if (logMeta.playFinalizeStatus !== "succeeded" && logMeta.playFinalizeStatus !== "already_done") {
              const consumeRes = await consumeGooglePlayProductPurchase(env, {
                sku: existingGrant.sku || sku,
                purchaseToken,
              }).catch(() => null);
              if (consumeRes) {
                await updatePurchaseLogMetaInDb(env.DB, existingGrant.id, {
                  consumptionState: consumeRes.consumptionState,
                  consumedAt: new Date().toISOString(),
                  playFinalizeStatus: "succeeded",
                  playFinalizeError: null,
                }).catch(() => null);
              }
            }
            console.log(`[RTDN] 200 OK - Already granted for user ${existingGrant.user_key}`);
            return jsonResponse({ ok: true, status: "already_granted", userKey: existingGrant.user_key }, 200);
          }

          // Verify current purchase state from Google Play
          const verified = await verifyGooglePlayPurchase(env, {
            sku,
            productType: "inapp",
            purchaseToken,
            requireCompleted: false,
          }).catch((err) => {
            console.error("[RTDN] verifyGooglePlayPurchase error:", err);
            return null;
          });

          if (!verified) {
            return jsonResponse({ ok: true, status: "verify_failed_logged" }, 200);
          }

          // If still PENDING
          if (isPurchasePending(verified.purchaseState)) {
            console.log(`[RTDN] 200 OK - Purchase token ${maskPurchaseToken(purchaseToken)} is still PENDING`);
            return jsonResponse({ ok: true, status: "still_pending", purchaseState: "PENDING" }, 200);
          }

          // If CANCELED
          if (isPurchaseCanceled(verified.purchaseState)) {
            await env.DB
              .prepare(
                `UPDATE iap_purchases
                 SET status = 'canceled',
                     purchase_state = 'CANCELED',
                     is_completed = 0,
                     last_error_code = 'PURCHASE_CANCELED',
                     last_error = 'Google Play purchase state is CANCELED',
                     updated_at = datetime('now')
                 WHERE purchase_token = ?1`
              )
              .bind(purchaseToken)
              .run()
              .catch(() => null);
            console.log(`[RTDN] 200 OK - Purchase token ${maskPurchaseToken(purchaseToken)} is CANCELED, marked canceled`);
            return jsonResponse({ ok: true, status: "canceled_cleaned_up", purchaseState: "CANCELED" }, 200);
          }

          // If PURCHASED (승인 완료!): Look up pending purchase in iap_purchases to resolve userKey
          const pendingRow = await env.DB
            .prepare("SELECT * FROM iap_purchases WHERE purchase_token = ?1 LIMIT 1")
            .bind(purchaseToken)
            .first();

          if (!pendingRow || !pendingRow.user_key) {
            console.log(`[RTDN] 200 OK - Approved purchase token ${maskPurchaseToken(purchaseToken)} not yet synced by user app; will be granted on app launch`);
            return jsonResponse(
              {
                ok: true,
                status: "approved_waiting_user_sync",
                purchaseState: verified.purchaseState,
              },
              200
            );
          }

          const targetUserKey = pendingRow.user_key;
          const resolvedSku = verified.sku || pendingRow.sku || sku;
          const resolvedOption = verified.purchaseOptionId || pendingRow.purchase_option_id || pendingRow.base_plan_id || null;

          const rule = await resolveEffectiveIapProductRuleFromDb(env.DB, resolvedSku, {
            optionId: resolvedOption,
            offerId: verified.offerId || null,
            productType: "inapp",
          });

          if (!rule || rule.blockedByInactiveRule || !rule.isActive) {
            console.error(`[RTDN] Rule not configured for sku ${resolvedSku}`);
            await updatePendingIapPurchaseInDb(env.DB, pendingRow.id, {
              status: "grant_failed",
              lastErrorCode: "RULE_NOT_CONFIGURED",
              lastError: `상품(${resolvedSku}) 규칙 미등록`,
            }).catch(() => null);
            return jsonResponse({ ok: true, status: "rule_not_configured", sku: resolvedSku }, 200);
          }

          // Grant quota to user in DB
          const granted = await grantUserUsageQuotaInDb(env.DB, {
            userKey: targetUserKey,
            quotaKey: rule.quotaKey,
            grantType: rule.grantType,
            grantCount: rule.grantCount,
            unlimitedDays: rule.unlimitedDays,
            sku: resolvedSku,
            productType: "inapp",
            purchaseToken,
            orderId: verified.orderId || pendingRow.order_id || null,
            verificationStatus: "verified",
            reason: `rtdn_approved:${rule.matchedKey || resolvedSku}`,
            meta: {
              rtdnSource: "oneTimeProductNotification",
              notificationType,
              playCheckedAt: new Date().toISOString(),
            },
          });

          // Automatically consume on Google Play
          const consumeRes = await consumeGooglePlayProductPurchase(env, {
            sku: resolvedSku,
            purchaseToken,
          }).catch((err) => {
            console.error("[RTDN] consume error after grant:", err);
            return null;
          });

          if (granted.log?.id && consumeRes) {
            await updatePurchaseLogMetaInDb(env.DB, granted.log.id, {
              consumptionState: consumeRes.consumptionState,
              consumedAt: new Date().toISOString(),
              playFinalizeStatus: "succeeded",
              playFinalizeError: null,
            }).catch(() => null);
          }

          await upsertIapPurchaseInDb(env.DB, {
            userKey: targetUserKey,
            purchaseToken,
            sku: resolvedSku,
            productType: "inapp",
            orderId: verified.orderId || pendingRow.order_id || null,
            purchaseOptionId: verified.purchaseOptionId || pendingRow.purchase_option_id || null,
            basePlanId: verified.basePlanId || pendingRow.base_plan_id || null,
            offerId: verified.offerId || pendingRow.offer_id || null,
            quantity: verified.quantity || 1,
            purchaseState: verified.purchaseState || "PURCHASED",
            consumptionState: consumeRes?.consumptionState || verified.consumptionState || null,
            acknowledgementState: verified.acknowledgementState || null,
            isCompleted: true,
            status: consumeRes ? "completed" : "grant_failed",
            source: "rtdn",
            lastErrorCode: consumeRes ? null : "PLAY_FINALIZE_FAILED",
            lastError: consumeRes ? null : "RTDN 자동 consume 실패",
          }).catch(() => null);

          console.log(`[RTDN] 200 OK - Approved purchase granted and consumed for user ${targetUserKey}, orderId: ${verified.orderId}`);
          return jsonResponse(
            {
              ok: true,
              status: "granted_and_consumed",
              userKey: targetUserKey,
              orderId: verified.orderId,
              quotaKey: rule.quotaKey,
              grantCount: rule.grantCount,
              consumed: Boolean(consumeRes),
            },
            200
          );
        }

        // 4. Handle Subscription Notification (RECOVERED=1, RENEWED=2, CANCELED=3, PURCHASED=4, ON_HOLD=5, IN_GRACE_PERIOD=6, RESTARTED=7, PRICE_CHANGE_CONFIRMED=8, DEFERRED=9, PAUSED=10, PAUSE_SCHEDULE_CHANGED=11, REVOKED=12, EXPIRED=13, PENDING_PURCHASE_CANCELED=20)
        if (subNotif) {
          const notificationType = Number(subNotif.notificationType);
          const purchaseToken = String(subNotif.purchaseToken || "").trim();
          const subscriptionId = String(subNotif.subscriptionId || "").trim() || null;

          if (!purchaseToken) {
            return jsonResponse({ ok: true, status: "missing_purchase_token_ignored" }, 200);
          }

          let targetUserKey = null;
          const existingSubRow = await getUserSubscriptionByTokenInDb(env.DB, purchaseToken).catch(() => null);
          const pendingRow = await env.DB
            .prepare("SELECT * FROM iap_purchases WHERE purchase_token = ?1 LIMIT 1")
            .bind(purchaseToken)
            .first();

          if (existingSubRow?.user_key) {
            targetUserKey = existingSubRow.user_key;
          } else if (pendingRow?.user_key) {
            targetUserKey = pendingRow.user_key;
          } else {
            const prevLog = await env.DB
              .prepare("SELECT user_key FROM user_usage_quota_logs WHERE purchase_token = ?1 ORDER BY id DESC LIMIT 1")
              .bind(purchaseToken)
              .first();
            if (prevLog?.user_key) targetUserKey = prevLog.user_key;
          }

          const verified = await verifyGooglePlayPurchase(env, {
            sku: subscriptionId || existingSubRow?.sku || pendingRow?.sku || null,
            productType: "subscription",
            purchaseToken,
            requireCompleted: false,
          }).catch(() => null);

          if (verified && targetUserKey) {
            const resolvedSku = verified.sku || subscriptionId || existingSubRow?.sku || pendingRow?.sku || null;
            let finalAckState = verified.acknowledgementState || null;
            if (verified.isEntitled && !normalizeAcknowledgementState(finalAckState).isAcknowledged && resolvedSku) {
              const ackRes = await acknowledgeGooglePlayPurchase(env, {
                sku: resolvedSku,
                productType: "subscription",
                purchaseToken,
              }).catch(() => null);
              if (ackRes?.acknowledgementState) {
                finalAckState = ackRes.acknowledgementState;
              }
            }

            const syncRes = await syncVerifiedSubscriptionRecordAndQuota(env, {
              userKey: targetUserKey,
              purchaseToken,
              verified: {
                ...verified,
                acknowledgementState: finalAckState,
              },
              skuFallback: resolvedSku,
              orderIdFallback: pendingRow?.order_id || existingSubRow?.order_id || null,
              source: "rtdn",
              syncReason: `rtdn_subscription_type_${notificationType}`,
            }).catch((err) => {
              console.error("[RTDN] syncVerifiedSubscriptionRecordAndQuota error:", err);
              return null;
            });

            const ledgerStatus = verified.isCanceled
              ? "canceled"
              : verified.isPending
                ? "pending_payment"
                : "completed";
            await upsertIapPurchaseInDb(env.DB, {
              userKey: targetUserKey,
              purchaseToken,
              sku: resolvedSku,
              productType: "subscription",
              orderId: verified.orderId || pendingRow?.order_id || null,
              purchaseOptionId: verified.purchaseOptionId || pendingRow?.purchase_option_id || null,
              basePlanId: verified.basePlanId || pendingRow?.base_plan_id || null,
              offerId: verified.offerId || pendingRow?.offer_id || null,
              quantity: verified.quantity || 1,
              purchaseState: verified.isCanceled
                ? "CANCELED"
                : verified.isPending
                  ? "PENDING"
                  : verified.purchaseState || "SUBSCRIPTION_STATE_ACTIVE",
              consumptionState: verified.consumptionState || null,
              acknowledgementState: finalAckState,
              isCompleted: Boolean(verified.isEntitled),
              status: ledgerStatus,
              source: "rtdn",
              reason: `rtdn_type_${notificationType}`,
              lastErrorCode: verified.isCanceled ? "SUBSCRIPTION_INACTIVE" : null,
              lastError: verified.isCanceled ? `RTDN subscription state: ${verified.subscriptionState}` : null,
              meta: {
                rtdnSource: "subscriptionNotification",
                notificationType,
                subscriptionState: verified.subscriptionState || null,
                expiryTime: verified.expiryTime || null,
                startTime: verified.startTime || null,
                autoRenewEnabled: verified.autoRenewEnabled ?? null,
                isPrepaid: Boolean(verified.isPrepaid),
                willCancelAtExpiry: Boolean(verified.willCancelAtExpiry),
              },
            }).catch(() => null);

            console.log(
              `[RTDN] 200 OK - Subscription notificationType=${notificationType} synced for user ${targetUserKey} (state=${verified.subscriptionState}, isSubscribed=${Boolean(syncRes?.subUpsert?.savedRow?.isSubscribed)})`
            );
            return jsonResponse(
              {
                ok: true,
                status: "subscription_notification_synced",
                notificationType,
                userKey: targetUserKey,
                subscriptionState: verified.subscriptionState || null,
                isSubscribed: Boolean(syncRes?.subUpsert?.savedRow?.isSubscribed),
                orderId: verified.orderId,
              },
              200
            );
          }

          return jsonResponse({ ok: true, status: "subscription_notification_handled", notificationType }, 200);
        }

        return jsonResponse({ ok: true, status: "notification_received" }, 200);
      } catch (err) {
        console.error("[RTDN] Error processing RTDN notification:", err);
        return jsonResponse(
          {
            ok: false,
            error: "RTDN 알림 처리 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/iap/quota/consume" || url.pathname === "/api/usage/consume") &&
      request.method === "POST"
    ) {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: auth.error || "로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const body = await request.json().catch(() => ({}));
        const safeBody = body && typeof body === "object" && !Array.isArray(body) ? body : {};
        const quotaKey = normalizeQuotaKey(safeBody.quotaKey ?? safeBody.quota_key ?? "default");
        if (!quotaKey) {
          return jsonResponse(
            { ok: false, error: "quotaKey 형식이 올바르지 않습니다. (영문/숫자/._:- 1~64자)" },
            400
          );
        }

        const rawAmount = safeBody.amount ?? safeBody.count ?? 1;
        const amount = Math.floor(Number(rawAmount));
        if (!Number.isFinite(amount) || amount < 1 || amount > 1000) {
          return jsonResponse(
            { ok: false, error: "차감 횟수(amount)는 1~1,000 사이의 정수여야 합니다." },
            400
          );
        }

        const idempotencyKey =
          String(safeBody.idempotencyKey ?? safeBody.idempotency_key ?? "").trim() || null;
        if (idempotencyKey && idempotencyKey.length > 128) {
          return jsonResponse({ ok: false, error: "idempotencyKey는 128자 이하이어야 합니다." }, 400);
        }
        const reason = String(safeBody.reason ?? "feature_usage").trim().slice(0, 200);
        const meta =
          safeBody.meta && typeof safeBody.meta === "object" && !Array.isArray(safeBody.meta)
            ? safeBody.meta
            : {};

        const result = await consumeUserUsageQuotaInDb(env.DB, {
          userKey: auth.sub,
          quotaKey,
          amount,
          idempotencyKey,
          reason,
          meta,
        });

        if (!result.ok) {
          return jsonResponse(
            {
              ok: false,
              code: result.code || "INSUFFICIENT_QUOTA",
              error: "이용 가능 횟수가 부족합니다.",
              quota: result.quota,
            },
            409,
            { "Cache-Control": "no-store" }
          );
        }

        return jsonResponse(
          {
            ok: true,
            alreadyProcessed: result.alreadyProcessed,
            consumed: result.consumed,
            unlimited: result.unlimited,
            quota: result.quota,
            log: result.log,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "이용 횟수 차감 처리 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/app-version" ||
        url.pathname === "/api/version" ||
        url.pathname === "/api/app/version") &&
      request.method === "GET"
    ) {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const includeHistory = url.searchParams.get("history") === "true";
        const historyLimit = Math.min(
          50,
          Math.max(1, parseInt(url.searchParams.get("limit") || "10", 10) || 10)
        );

        const [currentVersion, historyResult] = await Promise.all([
          getLatestAppVersionFromDb(env.DB),
          includeHistory
            ? listAppVersionsFromDb(env.DB, { limit: historyLimit })
            : Promise.resolve(null),
        ]);

        const versionData = currentVersion || {
          id: 1,
          version: "1.0.0",
          title: "365 퀴즈 · 주택 경매 권리분석 웹앱",
          releaseNotes: "365 퀴즈 및 경매 용어 사전 공식 웹앱 릴리스",
          minVersion: "1.0.0",
          forceUpdate: false,
          appUrl: null,
          isCurrent: true,
          createdBy: "system",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        return jsonResponse({
          ok: true,
          apiVersion: API_VERSION,
          ...versionData,
          ...(includeHistory && historyResult
            ? { history: historyResult.versions, totalVersions: historyResult.total }
            : {}),
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "웹앱 버전 조회 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/ad-mode" ||
        url.pathname === "/api/ads/config" ||
        url.pathname === "/api/ad-config") &&
      request.method === "GET"
    ) {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const forceFresh = url.searchParams.get("fresh") === "true";
        const { config, source } = await getAdModeConfigCached(env, { forceFresh });

        const hasAuthHeader = Boolean(request.headers.get("Authorization"));
        const queryUserKey = String(
          url.searchParams.get("userKey") ?? url.searchParams.get("user_key") ?? ""
        ).trim();
        let targetUserKey = "";
        if (hasAuthHeader) {
          const auth = await resolveRequestAuth(request, env);
          if (auth.error) {
            return jsonResponse({ ok: false, error: auth.error }, 401);
          }
          targetUserKey = auth.sub || auth.userKey || "";
        } else if (queryUserKey && queryUserKey.length <= 200) {
          targetUserKey = queryUserKey;
        }

        if (!targetUserKey) {
          return jsonResponse(
            {
              ok: true,
              apiVersion: API_VERSION,
              source,
              globalEnabled: config.enabled,
              effectiveEnabled: config.enabled,
              ...config,
            },
            200,
            { "Cache-Control": forceFresh ? "no-store" : "public, max-age=30" }
          );
        }

        const userState = await getUserAdModeCached(env, targetUserKey, { forceFresh });
        const effectiveEnabled = Boolean(config.enabled && userState.adModeEnabled);
        const effectiveAdTypes = Object.fromEntries(
          Object.entries(config.adTypes).map(([key, val]) => [key, effectiveEnabled && Boolean(val)])
        );

        return jsonResponse(
          {
            ok: true,
            apiVersion: API_VERSION,
            source,
            userSource: userState.source,
            userKey: targetUserKey,
            globalEnabled: config.enabled,
            userAdModeEnabled: Boolean(userState.adModeEnabled),
            effectiveEnabled,
            ...config,
            effectiveAdTypes,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "광고 모드 설정 조회 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if ((url.pathname === "/api/me" || url.pathname === "/api/auth/me") && request.method === "GET") {
      const auth = await resolveRequestAuth(request, env);
      if (auth.error) {
        return jsonResponse(
          {
            ok: false,
            authenticated: false,
            isAnonymous: false,
            isAdmin: false,
            error: auth.error,
          },
          401
        );
      }

      let profileState = null;
      const targetUserKey = auth.sub || auth.userKey;
      const resolvedAuthProvider = auth.isAnonymous
        ? auth.provider || "anonymous"
        : auth.provider ?? null;
      if (auth.authenticated && targetUserKey && env.DB) {
        profileState = await syncUserProfileAndResolveNicknameInDb(env.DB, {
          userKey: targetUserKey,
          email: auth.email ?? null,
          provider: resolvedAuthProvider,
          socialNicknameCandidate: auth.socialNicknameCandidate ?? null,
          isAdmin: auth.isAdmin,
        }).catch(() => null);
        if (profileState) {
          setUserAdModeMemory(env, targetUserKey, {
            userKey: targetUserKey,
            adModeEnabled: Boolean(profileState.adModeEnabled),
            exists: true,
            updatedAt: profileState.updatedAt || null,
          });
        }
      }

      let globalAdModeEnabled = false;
      if (env.DB) {
        const adRes = await getAdModeConfigCached(env).catch(() => null);
        globalAdModeEnabled = Boolean(adRes?.config?.enabled);
      }
      const userAdModeEnabled = Boolean(profileState?.adModeEnabled);

      const finalProvider =
        profileState?.provider ?? resolvedAuthProvider ?? (auth.isAnonymous ? "anonymous" : null);
      return jsonResponse({
        ok: true,
        authenticated: auth.authenticated,
        isAnonymous: Boolean(auth.isAnonymous),
        sub: auth.sub ?? null,
        userKey: auth.userKey ?? null,
        email: auth.email ?? null,
        provider: finalProvider,
        nickname: profileState?.nickname ?? null,
        displayName: profileState?.nickname ?? null,
        needsNickname: auth.authenticated ? (profileState ? profileState.needsNickname : false) : false,
        nicknameStatus: auth.authenticated ? (profileState?.nicknameStatus ?? "REQUIRED") : "GUEST",
        autoAssignedNickname: Boolean(profileState?.autoAssignedNickname),
        suggestedNickname: profileState?.suggestedNickname ?? auth.socialNicknameCandidate ?? null,
        nicknameMessage: profileState?.nicknameMessage ?? null,
        adModeEnabled: userAdModeEnabled,
        globalAdModeEnabled,
        effectiveAdModeEnabled: Boolean(globalAdModeEnabled && userAdModeEnabled),
        isAdmin: auth.isAdmin,
        role: auth.isAdmin ? "admin" : auth.authenticated ? "user" : "guest",
      });
    }

    if ((url.pathname === "/api/me" || url.pathname === "/api/auth/me") && request.method === "DELETE") {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      const auth = await resolveRequestAuth(request, env);
      if (auth.error) {
        return jsonResponse(
          {
            ok: false,
            error: auth.error,
          },
          401
        );
      }
      if (!auth.authenticated || !auth.sub) {
        return jsonResponse(
          {
            ok: false,
            error: "회원 탈퇴를 위해서는 유효한 로그인 인증 토큰(Authorization: Bearer <Supabase JWT>)이 필요합니다.",
          },
          401
        );
      }

      const userKey = String(auth.sub).trim();
      if (auth.isAdmin || isAdminSub(userKey, env)) {
        return jsonResponse(
          {
            ok: false,
            error: "관리자 계정은 탈퇴할 수 없습니다.",
            code: "FORBIDDEN_DELETE_TARGET",
          },
          403
        );
      }

      try {
        const result = await deleteUserInDb(env.DB, userKey);
        cachedUserAdModeMap.delete(userKey);
        if (
          Array.isArray(result?.affectedCommentQuestionIds) &&
          result.affectedCommentQuestionIds.length > 0
        ) {
          invalidateQuestionCommentCache(result.affectedCommentQuestionIds);
        }
        const authCleanup = await deleteSupabaseAuthUser(userKey, env, {
          onlyAnonymous: false,
        });

        return jsonResponse({
          ok: true,
          deleted: true,
          withdrawn: true,
          userKey: result.userKey,
          sub: userKey,
          deletedCount: result.deletedCount,
          deletedByTable: result.deletedByTable,
          supabaseAccountDeleted: authCleanup.deleted,
          ...(authCleanup.reason ? { supabaseDeleteReason: authCleanup.reason } : {}),
          message: authCleanup.deleted
            ? "회원 탈퇴가 완료되었습니다. 모든 서비스 데이터와 계정이 삭제되었습니다."
            : "서비스 데이터가 모두 삭제되었습니다. (Supabase Auth 계정 자체 삭제는 SUPABASE_SERVICE_ROLE_KEY 설정 시 함께 수행됩니다.)",
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error:
              status !== 500
                ? err.message
                : "회원 탈퇴 처리 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/nicknames/check" || url.pathname === "/api/profile/nickname/check") &&
      request.method === "GET"
    ) {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }
        const rawNickname =
          url.searchParams.get("nickname") ??
          url.searchParams.get("value") ??
          "";
        const result = await checkNicknameAvailabilityInDb(env.DB, rawNickname, {
          excludeUserKey: auth.authenticated ? (auth.sub || auth.userKey || "") : "",
          isAdmin: Boolean(auth.isAdmin),
        });
        return jsonResponse({
          ok: true,
          ...result,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "닉네임 중복 검사 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/profile" && request.method === "GET") {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || (!auth.sub && !auth.userKey)) {
          return jsonResponse(
            {
              ok: false,
              error:
                auth.error ||
                "프로필 조회를 위해서는 로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }
        const targetUserKey = auth.sub || auth.userKey;
        const profile = await syncUserProfileAndResolveNicknameInDb(env.DB, {
          userKey: targetUserKey,
          email: auth.email ?? null,
          provider: auth.isAnonymous ? auth.provider || "anonymous" : auth.provider ?? null,
          socialNicknameCandidate: auth.socialNicknameCandidate ?? null,
          isAdmin: auth.isAdmin,
        });
        return jsonResponse({
          ok: true,
          ...profile,
          sub: auth.sub ?? null,
          email: auth.email ?? profile?.email ?? null,
          provider: profile?.provider ?? (auth.isAnonymous ? "anonymous" : auth.provider ?? null),
          isAnonymous: Boolean(auth.isAnonymous),
          isAdmin: auth.isAdmin,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "프로필 조회 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/me" ||
        url.pathname === "/api/auth/me" ||
        url.pathname === "/api/me/study-start-date") &&
      (request.method === "PATCH" || request.method === "PUT")
    ) {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || (!auth.sub && !auth.userKey)) {
          return jsonResponse(
            {
              ok: false,
              error:
                auth.error ||
                "학습 시작일 변경을 위해서는 로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const rawDate =
          body.studyStartDate ??
          body.study_start_date ??
          body.startDate ??
          body.date ??
          "";
        const targetUserKey = auth.sub || auth.userKey;
        const updated = await updateUserStudyStartDateInDb(env.DB, targetUserKey, rawDate);

        return jsonResponse({
          ok: true,
          ...updated,
          message: "학습 시작일이 성공적으로 변경되었습니다.",
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "학습 시작일 변경 중 오류가 발생했습니다.",
            ...(err && typeof err === "object" && err.code ? { code: err.code } : {}),
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/progress/calendar" ||
        url.pathname === "/api/quiz/progress/calendar" ||
        url.pathname === "/api/submissions/calendar") &&
      request.method === "GET"
    ) {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const queryUserKey = (
          url.searchParams.get("userKey") ??
          url.searchParams.get("user_key") ??
          ""
        ).trim();
        const userKey = extractUserKey(request, { userKey: queryUserKey }, "", auth);
        if (!userKey) {
          return jsonResponse(
            {
              ok: false,
              error:
                "userKey 쿼리 파라미터 또는 Authorization: Bearer <Supabase JWT> 헤더가 필요합니다.",
            },
            400
          );
        }

        const yearParam = url.searchParams.get("year");
        const monthParam = url.searchParams.get("month");
        const categoryParam = url.searchParams.get("category") ?? "essential";
        const modeParam = url.searchParams.get("mode") ?? "curriculum";
        const rawLimit =
          url.searchParams.get("limit") ??
          url.searchParams.get("totalPerDay") ??
          url.searchParams.get("perDay");
        let totalPerDay = 5;
        if (rawLimit !== null && rawLimit.trim() !== "") {
          const parsedLimit = Number(rawLimit);
          if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
            return jsonResponse(
              { ok: false, error: "limit 파라미터는 1 이상 50 이하의 정수여야 합니다." },
              400
            );
          }
          totalPerDay = parsedLimit;
        }

        const calendarResult = await getUserProgressCalendarFromDb(env.DB, userKey, {
          year: yearParam,
          month: monthParam,
          category: categoryParam,
          mode: modeParam,
          totalPerDay,
        });

        return jsonResponse(calendarResult);
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error:
              status !== 500
                ? err.message
                : "월간 캘린더 진도 정보를 조회하는 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (
      url.pathname === "/api/profile/nickname" &&
      (request.method === "PUT" || request.method === "POST" || request.method === "PATCH")
    ) {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || (!auth.sub && !auth.userKey)) {
          return jsonResponse(
            {
              ok: false,
              error:
                auth.error ||
                "닉네임 설정을 위해서는 로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const rawNickname = body.nickname ?? body.nickName ?? "";
        const targetUserKey = auth.sub || auth.userKey;
        const updated = await updateUserNicknameInDb(env.DB, {
          userKey: targetUserKey,
          nickname: rawNickname,
          email: auth.email ?? null,
          provider: auth.provider ?? null,
          isAdmin: auth.isAdmin,
        });

        return jsonResponse({
          ok: true,
          ...updated,
          message: "닉네임이 저장되었습니다.",
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "닉네임 저장 중 오류가 발생했습니다.",
            ...(err && typeof err === "object" && err.code ? { code: err.code } : {}),
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/account/merge-guest" && request.method === "POST") {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }

      const auth = await resolveRequestAuth(request, env);
      if (!auth.authenticated || !auth.sub) {
        return jsonResponse(
          {
            ok: false,
            error:
              auth.error ||
              "정식 계정 로그인(Authorization: Bearer <Supabase JWT>)이 필요합니다.",
          },
          401
        );
      }
      if (auth.isAnonymous) {
        return jsonResponse(
          {
            ok: false,
            error: "익명 세션에서는 기록 병합을 실행할 수 없습니다. 정식 계정으로 로그인한 뒤 다시 시도해 주세요.",
            code: "ANONYMOUS_NOT_ALLOWED",
          },
          403
        );
      }

      let body = null;
      try {
        body = await request.json();
      } catch {
        return jsonResponse(
          { ok: false, error: "유효한 JSON 요청 본문이 필요합니다." },
          400
        );
      }
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return jsonResponse(
          { ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." },
          400
        );
      }

      const rawFromUserKey =
        body.fromUserKey ??
        body.from_user_key ??
        body.guestUserKey ??
        body.guest_user_key ??
        body.previousUserKey ??
        body.previous_user_key ??
        "";
      const fromUserKey = String(rawFromUserKey).trim();
      if (!fromUserKey || fromUserKey.length > 200) {
        return jsonResponse(
          {
            ok: false,
            error: "병합할 이전 익명/게스트 사용자 키(fromUserKey)가 필요합니다.",
          },
          400
        );
      }
      if (fromUserKey === auth.sub) {
        return jsonResponse(
          { ok: false, error: "현재 로그인 계정과 동일한 키는 병합할 수 없습니다." },
          400
        );
      }
      if (isAdminSub(fromUserKey, env)) {
        return jsonResponse(
          {
            ok: false,
            error: "관리자 계정은 게스트 기록 병합 대상이 될 수 없습니다.",
            code: "FORBIDDEN_MERGE_TARGET",
          },
          403
        );
      }

      try {
        const merged = await mergeGuestUserDataInDb(env.DB, {
          fromUserKey,
          toUserKey: auth.sub,
          email: auth.email ?? null,
          provider: auth.provider ?? null,
        });
        const authCleanup = await deleteSupabaseAuthUser(fromUserKey, env, {
          onlyAnonymous: true,
        });
        return jsonResponse({
          ok: true,
          ...merged,
          supabaseAccountDeleted: authCleanup.deleted,
          ...(authCleanup.reason ? { supabaseDeleteReason: authCleanup.reason } : {}),
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error:
              status !== 500
                ? err.message
                : "게스트 기록 병합 처리 중 오류가 발생했습니다.",
            ...(err && typeof err === "object" && err.code ? { code: err.code } : {}),
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    let adminAuth = null;
    if (url.pathname.startsWith("/api/admin/")) {
      adminAuth = await resolveRequestAuth(request, env);
      if (!adminAuth.authenticated) {
        return jsonResponse(
          {
            ok: false,
            error:
              adminAuth.error ||
              "관리자 인증이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
          },
          401
        );
      }
      if (!adminAuth.isAdmin) {
        return jsonResponse(
          {
            ok: false,
            error: "관리자 권한이 없는 계정입니다.",
            ...(adminAuth.sub ? { sub: adminAuth.sub } : {}),
          },
          403
        );
      }
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/schema-status" && request.method === "GET") {
      try {
        const status = await getQuestionsSchemaStatus(env.DB);
        return jsonResponse({
          ok: true,
          ...status,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "테이블 스키마 상태 조회 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    const resetActivityMatch = url.pathname.match(/^\/api\/admin\/users\/([^/]+)\/reset-activity$/);
    if (
      (url.pathname === "/api/admin/users/reset-activity" && request.method === "POST") ||
      (resetActivityMatch && request.method === "POST")
    ) {
      try {
        let body = {};
        const rawText = await request.text();
        if (rawText.trim()) {
          body = JSON.parse(rawText);
        }
        const pathUserKey = resetActivityMatch
          ? decodeURIComponent(resetActivityMatch[1]).trim()
          : "";
        const userKey = String(body.userKey ?? body.user_key ?? pathUserKey).trim();
        if (!userKey) {
          return jsonResponse(
            { ok: false, error: "userKey가 필요합니다." },
            400
          );
        }

        const result = await resetUserActivityInDb(env.DB, userKey);
        if (
          Array.isArray(result?.affectedCommentQuestionIds) &&
          result.affectedCommentQuestionIds.length > 0
        ) {
          invalidateQuestionCommentCache(result.affectedCommentQuestionIds);
        }
        return jsonResponse({
          ok: true,
          reset: true,
          userKey: result.userKey,
          deletedCount: result.deletedCount,
          message: "사용자 활동이 초기화되어 회원가입 직후 상태로 전환되었습니다.",
        });
      } catch (err) {
        const status = err instanceof SyntaxError ? 400 : 500;
        return jsonResponse(
          {
            ok: false,
            error: status === 400
              ? "요청 본문이 올바른 JSON 형식이 아닙니다."
              : "사용자 활동 초기화 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          status
        );
      }
    }

    const deleteUserMatch = url.pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
    const isDeleteUserRequest =
      (url.pathname === "/api/admin/users/delete" && request.method === "POST") ||
      (url.pathname === "/api/admin/users" && request.method === "DELETE") ||
      Boolean(
        deleteUserMatch &&
          deleteUserMatch[1] !== "reset-activity" &&
          deleteUserMatch[1] !== "delete" &&
          deleteUserMatch[1] !== "anonymous-cleanup-config" &&
          deleteUserMatch[1] !== "cleanup-anonymous" &&
          request.method === "DELETE"
      );
    if (isDeleteUserRequest) {
      try {
        let body = {};
        const rawText = await request.text();
        if (rawText.trim()) {
          body = JSON.parse(rawText);
          if (!body || typeof body !== "object" || Array.isArray(body)) {
            return jsonResponse(
              { ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." },
              400
            );
          }
        }
        let pathUserKey = "";
        if (deleteUserMatch && deleteUserMatch[1] !== "delete") {
          try {
            pathUserKey = decodeURIComponent(deleteUserMatch[1]).trim();
          } catch {
            return jsonResponse(
              { ok: false, error: "유효하지 않은 userKey 경로 인코딩입니다." },
              400
            );
          }
        }
        const queryUserKey = String(
          url.searchParams.get("userKey") ?? url.searchParams.get("user_key") ?? ""
        ).trim();
        const userKey = String(
          body.userKey || body.user_key || pathUserKey || queryUserKey || ""
        ).trim();
        if (!userKey || userKey.length > 200) {
          return jsonResponse(
            { ok: false, error: "제거할 사용자의 userKey가 필요합니다." },
            400
          );
        }
        if (
          (adminAuth?.sub && userKey === adminAuth.sub) ||
          isAdminSub(userKey, env)
        ) {
          return jsonResponse(
            {
              ok: false,
              error: "관리자 본인 또는 관리자 계정은 제거할 수 없습니다.",
              code: "FORBIDDEN_DELETE_TARGET",
            },
            403
          );
        }

        const deleteAuthUserRaw =
          body.deleteAuthUser ??
          body.delete_auth_user ??
          url.searchParams.get("deleteAuthUser") ??
          url.searchParams.get("delete_auth_user") ??
          false;
        const shouldDeleteAuthUser =
          deleteAuthUserRaw === true ||
          String(deleteAuthUserRaw).trim().toLowerCase() === "true" ||
          String(deleteAuthUserRaw).trim() === "1";

        const result = await deleteUserInDb(env.DB, userKey);
        cachedUserAdModeMap.delete(userKey);
        if (
          Array.isArray(result?.affectedCommentQuestionIds) &&
          result.affectedCommentQuestionIds.length > 0
        ) {
          invalidateQuestionCommentCache(result.affectedCommentQuestionIds);
        }
        const authCleanup = shouldDeleteAuthUser
          ? await deleteSupabaseAuthUser(userKey, env, { onlyAnonymous: false })
          : { deleted: false, reason: "NOT_REQUESTED" };

        return jsonResponse({
          ok: true,
          deleted: true,
          userKey: result.userKey,
          deletedCount: result.deletedCount,
          deletedByTable: result.deletedByTable,
          supabaseAccountDeleted: authCleanup.deleted,
          ...(shouldDeleteAuthUser && authCleanup.reason
            ? { supabaseDeleteReason: authCleanup.reason }
            : {}),
          message: authCleanup.deleted
            ? "사용자의 D1 데이터와 Supabase Auth 계정이 모두 제거되었습니다."
            : "사용자의 프로필·닉네임·랭킹·풀이 이력·알림 정보가 모두 제거되었습니다. (Supabase Auth 계정 자체 삭제는 deleteAuthUser=true 및 SUPABASE_SERVICE_ROLE_KEY 설정 시 함께 수행)",
        });
      } catch (err) {
        const status =
          err instanceof SyntaxError
            ? 400
            : err && typeof err === "object" && typeof err.status === "number"
              ? err.status
              : 500;
        return jsonResponse(
          {
            ok: false,
            error:
              err instanceof SyntaxError
                ? "요청 본문이 올바른 JSON 형식이 아닙니다."
                : status !== 500
                  ? err.message
                  : "사용자 제거 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/init-questions" && request.method === "POST") {
      try {
        let body = {};
        const rawText = await request.text();
        if (rawText.trim()) {
          body = JSON.parse(rawText);
        }
        const seedQuestions = Array.isArray(body.questions) ? body.questions : [];
        const shouldSeed = body.seed === true && seedQuestions.length > 0;

        let seededCount = 0;
        if (shouldSeed) {
          const existingGlossarySet = await getExistingGlossaryNormalizedSetFromKv(env, ctx);
          let newlyRegisteredGlossaryCount = 0;
          seededCount = await seedQuestionsToDb(env.DB, seedQuestions, {
            existingGlossaryNormalizedSet: existingGlossarySet,
            onGlossaryInserted: (reg) => {
              newlyRegisteredGlossaryCount += Number(reg?.insertedCount ?? 0);
            },
          });
          await recordQuestionsMutationInKv(env, ctx, {
            action: "seed",
            fullRefresh: true,
            syncedBy: adminAuth?.sub || "admin",
          });
          if (newlyRegisteredGlossaryCount > 0) {
            await recordGlossaryMutationInKv(env, ctx, {
              action: "seed_glossary_extract",
              fullRefresh: true,
              syncedBy: adminAuth?.sub || "admin",
            });
          }
        } else {
          await ensureQuestionsSchema(env.DB, { force: true });
        }

        const status = await getQuestionsSchemaStatus(env.DB);
        return jsonResponse({
          ok: true,
          seeded: shouldSeed,
          seededCount,
          ...status,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "questions 테이블 초기화 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/questions/stats" && request.method === "GET") {
      const parsed = parseQuestionsQuery(url);
      if (parsed.error) {
        return jsonResponse({ ok: false, error: parsed.error }, 400);
      }
      const statsParsed = parseStatsQuery(url);
      if (statsParsed.error) {
        return jsonResponse({ ok: false, error: statsParsed.error }, 400);
      }
      try {
        let questions = null;
        let summary = null;
        let dataSource = "db";

        const bundleRes = await getKvQuestionsBundleCached(env, ctx);
        if (Array.isArray(bundleRes.questions) && bundleRes.questions.length > 0) {
          const filteredQuestions = filterAndSortQuestionsInMemory(bundleRes.questions, {
            category: parsed.categoryFilter,
            search: parsed.search,
            topic: parsed.topic,
            level: parsed.level,
            authorKey: parsed.authorKey,
            sort: parsed.sort,
          });
          const aggregateRows = await getSubmissionAggregatesFromDb(env.DB, {
            source: statsParsed.source,
          });
          const applied = applyStatsToQuestions(filteredQuestions, aggregateRows);
          questions = applied.questions;
          summary = applied.summary;
          dataSource = bundleRes.source.startsWith("kv") ? "kv" : "db";
        } else {
          const res = await getQuestionsWithStatsFromDb(env.DB, {
            category: parsed.categoryFilter,
            source: statsParsed.source,
            search: parsed.search,
            topic: parsed.topic,
            level: parsed.level,
            authorKey: parsed.authorKey,
            sort: parsed.sort,
          });
          questions = res.questions;
          summary = res.summary;
          primeQuestionCommentFlagsCache(env.DB, questions);
        }

        const responsePayload = buildQuestionsResponse(
          questions,
          dataSource,
          parsed.dayNum,
          parsed.limitNum
        );
        responsePayload.questions = await attachQuestionCommentFlags(env, responsePayload.questions);
        return jsonResponse({
          ok: responsePayload.ok,
          dataSource: responsePayload.dataSource,
          category: parsed.categoryFilter ?? "all",
          ...(parsed.categoryFilter ? { categoryLabel: getCategoryLabel(parsed.categoryFilter) } : {}),
          source: statsParsed.source ?? "all",
          ...(Object.keys(parsed.filters).length > 0 ? { filters: parsed.filters } : {}),
          title: responsePayload.title,
          mode: responsePayload.mode,
          total: responsePayload.total,
          ...(responsePayload.day !== undefined ? { day: responsePayload.day } : {}),
          ...(responsePayload.limit !== undefined ? { limit: responsePayload.limit } : {}),
          summary,
          questions: responsePayload.questions,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "문항별 응답 통계를 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/cache/meta" && request.method === "GET") {
      try {
        const { kv, meta } = await getCacheMetaFast(env);
        const etag = buildMetaEtag(meta);
        const cacheHeaders = {
          "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
          ETag: etag,
        };

        if (matchesIfNoneMatch(request, etag)) {
          return notModifiedResponse(etag, {
            "Cache-Control": cacheHeaders["Cache-Control"],
          });
        }

        if (!kv) {
          return jsonResponse(
            {
              ok: true,
              kvBound: false,
              synced: false,
              version: null,
              serverUpdatedAt: null,
              questionsServerUpdatedAt: null,
              glossaryServerUpdatedAt: null,
              lastDeletedAt: null,
              questionsCount: null,
              glossaryCount: null,
              updatedAt: null,
              etag,
            },
            200,
            cacheHeaders
          );
        }

        return jsonResponse(
          {
            ok: true,
            kvBound: true,
            synced: Boolean(meta),
            version: meta?.version || null,
            serverUpdatedAt: meta?.questionsServerUpdatedAt || meta?.serverUpdatedAt || meta?.updatedAt || null,
            questionsServerUpdatedAt: meta?.questionsServerUpdatedAt || null,
            glossaryServerUpdatedAt: meta?.glossaryServerUpdatedAt || null,
            lastDeletedAt: meta?.lastDeletedAt || null,
            questionsCount: typeof meta?.questionsCount === "number" ? meta.questionsCount : null,
            glossaryCount: typeof meta?.glossaryCount === "number" ? meta.glossaryCount : null,
            updatedAt: meta?.updatedAt || null,
            etag,
          },
          200,
          cacheHeaders
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "캐시 메타 정보를 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/questions/bundle" && request.method === "GET") {
      try {
        const categoryParam = (url.searchParams.get("category") ?? "").trim();
        let categoryFilter = null;
        if (categoryParam) {
          const normalized = normalizeCategoryValue(categoryParam);
          if (normalized === undefined) {
            return jsonResponse(
              {
                ok: false,
                error:
                  "category 파라미터는 essential(일일 문제), practice(연습 문제), anyone(누구나 문제) 또는 all 이어야 합니다.",
              },
              400
            );
          }
          categoryFilter =
            normalized === "essential" || normalized === "practice" || normalized === "anyone"
              ? normalized
              : null;
        }
        const categoryKey = categoryFilter || "all";

        const sinceRaw = (
          url.searchParams.get("sinceUpdatedAt") ??
          url.searchParams.get("since") ??
          url.searchParams.get("modifiedAfter") ??
          ""
        ).trim();
        let sinceUpdatedAt = null;
        let sinceMs = NaN;
        if (sinceRaw) {
          const parsedMs = parseIsoOrSqliteMs(sinceRaw);
          if (!Number.isFinite(parsedMs)) {
            return jsonResponse(
              {
                ok: false,
                error: "sinceUpdatedAt(또는 since) 파라미터는 유효한 ISO-8601 시각(예: 2026-12-24T00:00:00Z)이어야 합니다.",
              },
              400
            );
          }
          sinceUpdatedAt = new Date(parsedMs).toISOString();
          sinceMs = parsedMs;
        }

        const { kv, bindingName, meta } = await getCacheMetaFast(env);
        const metaUpdatedMs = parseIsoOrSqliteMs(
          meta?.questionsServerUpdatedAt || meta?.serverUpdatedAt || meta?.updatedAt
        );
        const metaLastDeletedMs = parseIsoOrSqliteMs(meta?.lastDeletedAt);

        if (!sinceUpdatedAt && meta) {
          const fastEtag = buildBundleEtag(meta, categoryKey);
          if (matchesIfNoneMatch(request, fastEtag)) {
            return notModifiedResponse(fastEtag, {
              "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
            });
          }
        }

        if (
          sinceUpdatedAt &&
          meta &&
          Number.isFinite(metaUpdatedMs) &&
          sinceMs >= metaUpdatedMs &&
          (!Number.isFinite(metaLastDeletedMs) || sinceMs >= metaLastDeletedMs)
        ) {
          const noChangeHeaders = {
            "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
            ETag: buildBundleEtag(meta, categoryKey),
          };
          return jsonResponse(
            {
              ok: true,
              dataSource: "kv",
              version: meta.version || null,
              serverUpdatedAt: meta.questionsServerUpdatedAt || meta.updatedAt || null,
              sinceUpdatedAt,
              category: categoryKey,
              incremental: true,
              noChanges: true,
              total: typeof meta.questionsCount === "number" ? meta.questionsCount : null,
              count: 0,
              deletedIds: [],
              questions: [],
            },
            200,
            noChangeHeaders
          );
        }

        let allPublicQuestions = null;
        let bundleSource = "db";
        let serverUpdatedAt = meta?.questionsServerUpdatedAt || null;
        let version = meta?.version || null;

        const bundleRes = await getKvQuestionsBundleCached(env, ctx);
        if (Array.isArray(bundleRes.questions)) {
          allPublicQuestions = bundleRes.questions;
          bundleSource = bundleRes.source.startsWith("kv") ? "kv" : "db";
          serverUpdatedAt = bundleRes.serverUpdatedAt || serverUpdatedAt;
          version = bundleRes.version || version;
        }

        if (!allPublicQuestions) {
          if (!env.DB) {
            return jsonResponse(
              { ok: false, error: "D1 바인딩(DB) 및 KV 번들을 모두 사용할 수 없습니다." },
              500
            );
          }
          const rawQuestions = await getQuestionsFromDb(env.DB, {});
          allPublicQuestions = rawQuestions.map((q) => stripUserSubmissionFields(q));
          primeQuestionCommentFlagsCache(env.DB, allPublicQuestions);
          serverUpdatedAt = getLatestUpdatedAtIso(allPublicQuestions, null);
        }

        let filtered = allPublicQuestions;
        if (categoryFilter === "essential" || categoryFilter === "practice" || categoryFilter === "anyone") {
          filtered = filtered.filter((q) => normalizeQuestionCategory(q.category) === categoryFilter);
        }

        if (sinceUpdatedAt) {
          const changedRaw = filterQuestionsSince(filtered, sinceMs);
          const changed = await attachQuestionCommentFlags(env, changedRaw);
          let deletedIds = [];
          const shouldReadDeletedLog =
            kv && (!Number.isFinite(metaLastDeletedMs) || metaLastDeletedMs >= sinceMs);
          if (shouldReadDeletedLog) {
            const deletedLog = await readDeletedQuestionsLog(kv);
            deletedIds = filterDeletedIdsSince(deletedLog, sinceMs);
          }
          const deltaEtag = buildStrongEtag(
            `qdelta:${categoryKey}:${version || ""}:${serverUpdatedAt || ""}:${sinceUpdatedAt}:${changed.length}:${deletedIds.length}:ce${commentCacheEpoch}`
          );
          return jsonResponse(
            {
              ok: true,
              dataSource: bundleSource,
              version,
              serverUpdatedAt,
              sinceUpdatedAt,
              category: categoryKey,
              incremental: true,
              noChanges: changed.length === 0 && deletedIds.length === 0,
              total: filtered.length,
              count: changed.length,
              deletedIds,
              questions: changed,
            },
            200,
            {
              "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
              ETag: deltaEtag,
            }
          );
        }

        const bundleEtag = buildBundleEtag(
          {
            version,
            questionsServerUpdatedAt: serverUpdatedAt,
            questionsCount: allPublicQuestions.length,
            lastDeletedAt: meta?.lastDeletedAt || null,
          },
          categoryKey
        );
        const cacheControl = "public, max-age=60, stale-while-revalidate=300";
        if (matchesIfNoneMatch(request, bundleEtag)) {
          return notModifiedResponse(bundleEtag, { "Cache-Control": cacheControl });
        }

        const filteredWithComments = await attachQuestionCommentFlags(env, filtered);

        return jsonResponse(
          {
            ok: true,
            dataSource: bundleSource,
            version,
            serverUpdatedAt,
            category: categoryKey,
            incremental: false,
            total: filteredWithComments.length,
            count: filteredWithComments.length,
            deletedIds: [],
            questions: filteredWithComments,
          },
          200,
          {
            "Cache-Control": cacheControl,
            ETag: bundleEtag,
          }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "공용 문제 번들을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if ((url.pathname === "/api/db/questions" || url.pathname === "/api/questions") && request.method === "GET") {
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }
      const parsed = parseQuestionsQuery(url);
      if (parsed.error) {
        return jsonResponse({ ok: false, error: parsed.error }, 400);
      }
      const statsParsed = parseStatsQuery(url);
      if (statsParsed.error) {
        return jsonResponse({ ok: false, error: statsParsed.error }, 400);
      }
      try {
        const categoryMeta = parsed.categoryFilter
          ? {
              category: parsed.categoryFilter,
              categoryLabel: getCategoryLabel(parsed.categoryFilter),
            }
          : {};
        const filterMeta = Object.keys(parsed.filters).length > 0 ? { filters: parsed.filters } : {};

        const hasAuthHeader = Boolean((request.headers.get("Authorization") || "").trim());
        const selectionQueryUserKey = (
          url.searchParams.get("userKey") ||
          url.searchParams.get("user_key") ||
          ""
        ).trim();
        const headerUserKey = (request.headers.get("X-User-Key") || "").trim();
        const isAnonymousStandardRequest =
          !hasAuthHeader &&
          !selectionQueryUserKey &&
          !headerUserKey &&
          !statsParsed.includeStats &&
          parsed.dayNum === null &&
          parsed.limitNum === null &&
          !parsed.search &&
          !parsed.topic &&
          !parsed.level &&
          !parsed.authorKey &&
          (!parsed.sort || parsed.sort === "no_asc") &&
          !parsed.tierOverride &&
          parsed.matchRank !== true;

        const categoryKey = parsed.categoryFilter || "all";
        let cachedMetaInfo = null;
        if (isAnonymousStandardRequest) {
          cachedMetaInfo = await getCacheMetaFast(env);
          const meta = cachedMetaInfo.meta;
          if (meta && !parsed.sinceUpdatedAt) {
            const fastEtag = buildBundleEtag(meta, categoryKey);
            if (matchesIfNoneMatch(request, fastEtag)) {
              return notModifiedResponse(fastEtag, {
                "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
              });
            }
          }
          if (meta && parsed.sinceUpdatedAt) {
            const metaUpdatedMs = parseIsoOrSqliteMs(
              meta.questionsServerUpdatedAt || meta.serverUpdatedAt || meta.updatedAt
            );
            const metaLastDeletedMs = parseIsoOrSqliteMs(meta.lastDeletedAt);
            if (
              Number.isFinite(metaUpdatedMs) &&
              parsed.sinceMs >= metaUpdatedMs &&
              (!Number.isFinite(metaLastDeletedMs) || parsed.sinceMs >= metaLastDeletedMs)
            ) {
              return jsonResponse(
                {
                  ok: true,
                  dataSource: "kv",
                  title: BANK_TITLE,
                  mode: BANK_MODE,
                  version: meta.version || null,
                  serverUpdatedAt: meta.questionsServerUpdatedAt || meta.updatedAt || null,
                  sinceUpdatedAt: parsed.sinceUpdatedAt,
                  incremental: true,
                  noChanges: true,
                  total: typeof meta.questionsCount === "number" ? meta.questionsCount : 0,
                  count: 0,
                  deletedIds: [],
                  questions: [],
                  ...categoryMeta,
                  ...filterMeta,
                },
                200,
                {
                  "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
                  ETag: buildBundleEtag(meta, categoryKey),
                }
              );
            }
          }
        }

        const selectionAuth = hasAuthHeader
          ? await resolveRequestAuth(request, env)
          : { authenticated: false, isAdmin: false, sub: null, bearerRaw: null, error: null };
        const resolvedSelectionUserKey = selectionAuth.error
          ? selectionQueryUserKey
          : extractUserKey(request, { userKey: selectionQueryUserKey }, "", selectionAuth);
        const latestSelections =
          parsed.dayNum === null && resolvedSelectionUserKey
            ? await getUserLatestSelectionsFromDb(env.DB, resolvedSelectionUserKey)
            : new Map();
        const daySelections =
          parsed.dayNum !== null && resolvedSelectionUserKey
            ? await getUserSelectionsForDayFromDb(
                env.DB,
                resolvedSelectionUserKey,
                parsed.dayNum
              ).catch(() => new Map())
            : new Map();

        const attachLatestSelections = (questions, selections = latestSelections) =>
          questions.map((question) => {
            const selection = selections.get(String(question.id));
            if (!selection) {
              return {
                ...question,
                isSubmitted: false,
                selectedOption: null,
                selectedOptionIndex: null,
                submittedAt: null,
                submissionIsCorrect: null,
              };
            }

            const selectedOptionIndex = Array.isArray(question.options)
              ? question.options.findIndex((option) => option === selection.selectedOption)
              : -1;
            return {
              ...question,
              isSubmitted: true,
              selectedOption: selection.selectedOption,
              selectedOptionIndex: selectedOptionIndex >= 0 ? selectedOptionIndex : null,
              submittedAt: selection.submittedAt || null,
              submissionIsCorrect: selection.isCorrect,
            };
          });

        // Resolve optional auth / userKey for rank-based adaptive difficulty + 365-day circular cycle + solved exclusion
        let rankDifficultyTarget = null;
        let solvedMap = null;
        let effectiveStartDay = parsed.startDay;
        let useCycleProgression = !parsed.tierOverride;
        if (!parsed.level && parsed.matchRank !== false) {
          const auth = await resolveRequestAuth(request, env);
          const queryUserKey = (
            url.searchParams.get("userKey") ||
            url.searchParams.get("user_key") ||
            ""
          ).trim();
          const resolvedUserKey = auth.error
            ? ""
            : extractUserKey(request, { userKey: queryUserKey }, "", auth);

          if (parsed.tierOverride) {
            const matchedTier = RANK_TIERS.find((t) => t.key === parsed.tierOverride) || RANK_TIERS[0];
            rankDifficultyTarget = { tierKey: matchedTier.key, totalPoints: matchedTier.minPoints };
            useCycleProgression = false;
          } else if (resolvedUserKey && (parsed.dayNum !== null || parsed.matchRank === true)) {
            const userRank = await getUserRankFromDb(env.DB, resolvedUserKey).catch(() => null);
            rankDifficultyTarget = userRank
              ? { tierKey: userRank.tier.key, totalPoints: userRank.totalPoints }
              : { tierKey: "lv1", totalPoints: 0 };
            if (effectiveStartDay === null) {
              effectiveStartDay = userRank?.startDay ?? getKstDayOfYear();
            }
          } else if (parsed.matchRank === true) {
            rankDifficultyTarget = { tierKey: "lv1", totalPoints: 0 };
            if (effectiveStartDay === null) {
              effectiveStartDay = getKstDayOfYear();
            }
          }

          if (rankDifficultyTarget && resolvedUserKey) {
            solvedMap = await getUserSolvedMapFromDb(env.DB, resolvedUserKey).catch(() => null);
          }
        }

        const selectionScopeMap = parsed.dayNum !== null ? daySelections : latestSelections;

        const buildAdaptiveOrStandardPayload = (allItems, sourceLabel = "db") => {
          if (daySelections.size > 0) {
            const submittedQuestions = allItems.filter((question) =>
              daySelections.has(String(question.id))
            );
            return {
              ok: true,
              dataSource: sourceLabel,
              title: BANK_TITLE,
              mode: BANK_MODE,
              total: allItems.length,
              ...(parsed.dayNum !== null ? { day: parsed.dayNum } : {}),
              ...(parsed.dayNum !== null || parsed.limitNum !== null
                ? { limit: submittedQuestions.length }
                : {}),
              questions: attachLatestSelections(submittedQuestions, daySelections),
            };
          }
          if (rankDifficultyTarget && allItems.length > 0) {
            const adaptive = selectQuestionsForRankTier(allItems, {
              tierKey: rankDifficultyTarget.tierKey,
              totalPoints: rankDifficultyTarget.totalPoints,
              dayNum: parsed.dayNum,
              limitNum: parsed.limitNum,
              solvedMap,
              startDay: effectiveStartDay,
              useCycleProgression,
            });
            const payload = {
              ok: true,
              dataSource: sourceLabel,
              title: BANK_TITLE,
              mode: BANK_MODE,
              total: allItems.length,
              ...(parsed.dayNum !== null ? { day: parsed.dayNum } : {}),
              ...(parsed.dayNum !== null || parsed.limitNum !== null
                ? { limit: adaptive.questions.length }
                : {}),
              hasNewQuestions: adaptive.hasNewQuestions,
              allSolved: adaptive.allSolved,
              unsolvedCount: adaptive.unsolvedCount,
              ...(adaptive.message ? { message: adaptive.message } : {}),
              rankDifficulty: adaptive.rankDifficulty,
              questions: attachLatestSelections(adaptive.questions, selectionScopeMap),
            };
            return payload;
          }
          const standardPayload = buildQuestionsResponse(
            allItems,
            sourceLabel,
            parsed.dayNum,
            parsed.limitNum
          );
          standardPayload.questions = attachLatestSelections(standardPayload.questions, selectionScopeMap);
          if (allItems.length === 0) {
            standardPayload.hasNewQuestions = false;
            standardPayload.allSolved = false;
            standardPayload.unsolvedCount = 0;
            standardPayload.message = "등록된 문제가 없습니다.";
          }
          return standardPayload;
        };

        const autoStudyInfoParam = (url.searchParams.get("autoStudyInfo") ?? "").trim().toLowerCase();
        const shouldAutoStudyInfo = autoStudyInfoParam !== "false" && autoStudyInfoParam !== "0";
        const freshParam = (
          url.searchParams.get("fresh") ??
          url.searchParams.get("bypassKv") ??
          ""
        )
          .trim()
          .toLowerCase();
        const forceDbRead = freshParam === "true" || freshParam === "1";

        const metaResolved = cachedMetaInfo || (!forceDbRead ? await getCacheMetaFast(env) : { kv: null, bindingName: null, meta: null });
        const { kv, meta: activeMeta } = metaResolved;

        if (statsParsed.includeStats) {
          let statsQuestions = null;
          let statsSummary = null;
          let statsSource = "db";

          if (!forceDbRead) {
            const bundleRes = await getKvQuestionsBundleCached(env, ctx);
            if (Array.isArray(bundleRes.questions)) {
              const filtered = filterAndSortQuestionsInMemory(bundleRes.questions, {
                category: parsed.categoryFilter,
                search: parsed.search,
                topic: parsed.topic,
                level: parsed.level,
                authorKey: parsed.authorKey,
                sort: parsed.sort,
              });
              const aggregateRows = await getSubmissionAggregatesFromDb(env.DB, {
                source: statsParsed.source,
              });
              const applied = applyStatsToQuestions(filtered, aggregateRows);
              statsQuestions = applied.questions;
              statsSummary = applied.summary;
              statsSource = bundleRes.source.startsWith("kv") ? "kv" : "db";
            }
          }

          if (!statsQuestions) {
            const res = await getQuestionsWithStatsFromDb(env.DB, {
              category: parsed.categoryFilter,
              source: statsParsed.source,
              search: parsed.search,
              topic: parsed.topic,
              level: parsed.level,
              authorKey: parsed.authorKey,
              sort: parsed.sort,
            });
            statsQuestions = res.questions;
            statsSummary = res.summary;
            primeQuestionCommentFlagsCache(env.DB, statsQuestions);
          }

          const payload = buildAdaptiveOrStandardPayload(statsQuestions, statsSource);
          payload.questions = await attachQuestionCommentFlags(env, payload.questions);
          if (
            shouldAutoStudyInfo &&
            Array.isArray(payload.questions) &&
            payload.questions.length > 0 &&
            (parsed.dayNum !== null || parsed.limitNum !== null || payload.questions.length <= 10)
          ) {
            payload.questions = await enrichQuestionsWithStudyInfo(env.DB, env, payload.questions);
          }
          return jsonResponse({
            ...payload,
            ...categoryMeta,
            ...filterMeta,
            source: statsParsed.source ?? "all",
            summary: statsSummary,
          });
        }

        let dbQuestions = null;
        let cachedFromKv = false;
        let serverUpdatedAt = null;
        let bundleVersion = null;

        if (!forceDbRead) {
          const bundleRes = await getKvQuestionsBundleCached(env, ctx);
          if (Array.isArray(bundleRes.questions)) {
            dbQuestions = filterAndSortQuestionsInMemory(bundleRes.questions, {
              category: parsed.categoryFilter,
              search: parsed.search,
              topic: parsed.topic,
              level: parsed.level,
              authorKey: parsed.authorKey,
              sort: parsed.sort,
            });
            cachedFromKv = bundleRes.source.startsWith("kv");
            serverUpdatedAt = bundleRes.serverUpdatedAt || activeMeta?.questionsServerUpdatedAt || null;
            bundleVersion = bundleRes.version || activeMeta?.version || null;
          }
        }

        if (!dbQuestions) {
          dbQuestions = await getQuestionsFromDb(env.DB, {
            category: parsed.categoryFilter,
            search: parsed.search,
            topic: parsed.topic,
            level: parsed.level,
            authorKey: parsed.authorKey,
            sort: parsed.sort,
            ...(parsed.sinceUpdatedAt && !kv ? { sinceUpdatedAt: parsed.sinceUpdatedAt } : {}),
          });
          primeQuestionCommentFlagsCache(env.DB, dbQuestions);
        }

        if (!serverUpdatedAt) {
          serverUpdatedAt = getLatestUpdatedAtIso(dbQuestions, null);
        }

        const totalBeforeSince = dbQuestions.length;
        let deletedIds = [];
        if (parsed.sinceUpdatedAt) {
          dbQuestions = filterQuestionsSince(dbQuestions, parsed.sinceMs);
          if (kv) {
            const metaLastDeletedMs = parseIsoOrSqliteMs(activeMeta?.lastDeletedAt);
            if (!Number.isFinite(metaLastDeletedMs) || metaLastDeletedMs >= parsed.sinceMs) {
              const deletedLog = await readDeletedQuestionsLog(kv);
              deletedIds = filterDeletedIdsSince(deletedLog, parsed.sinceMs);
            }
          }
        }

        const payload = buildAdaptiveOrStandardPayload(dbQuestions, cachedFromKv ? "kv" : "db");
        payload.questions = await attachQuestionCommentFlags(env, payload.questions);
        if (
          shouldAutoStudyInfo &&
          Array.isArray(payload.questions) &&
          payload.questions.length > 0 &&
          (parsed.dayNum !== null || parsed.limitNum !== null || payload.questions.length <= 10)
        ) {
          payload.questions = await enrichQuestionsWithStudyInfo(env.DB, env, payload.questions);
        }

        const responseEtag = isAnonymousStandardRequest
          ? parsed.sinceUpdatedAt
            ? buildStrongEtag(
                `qdb-delta:${categoryKey}:${bundleVersion || ""}:${serverUpdatedAt || ""}:${parsed.sinceUpdatedAt}:${dbQuestions.length}:${deletedIds.length}:ce${commentCacheEpoch}`
              )
            : buildBundleEtag(
                {
                  version: bundleVersion,
                  questionsServerUpdatedAt: serverUpdatedAt,
                  questionsCount: totalBeforeSince,
                  lastDeletedAt: activeMeta?.lastDeletedAt || null,
                },
                categoryKey
              )
          : null;

        const extraHeaders = isAnonymousStandardRequest
          ? {
              "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
              ...(responseEtag ? { ETag: responseEtag } : {}),
            }
          : {
              "Cache-Control": "private, no-cache",
            };

        if (isAnonymousStandardRequest && !parsed.sinceUpdatedAt && responseEtag && matchesIfNoneMatch(request, responseEtag)) {
          return notModifiedResponse(responseEtag, {
            "Cache-Control": extraHeaders["Cache-Control"],
          });
        }

        return jsonResponse(
          {
            ...payload,
            ...categoryMeta,
            ...filterMeta,
            ...(bundleVersion ? { version: bundleVersion } : {}),
            serverUpdatedAt,
            ...(parsed.sinceUpdatedAt
              ? {
                  sinceUpdatedAt: parsed.sinceUpdatedAt,
                  incremental: true,
                  noChanges: dbQuestions.length === 0 && deletedIds.length === 0,
                  total: totalBeforeSince,
                  count: dbQuestions.length,
                  deletedIds,
                }
              : {}),
            dataSource: cachedFromKv ? "kv" : "db",
          },
          200,
          extraHeaders
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "DB에서 문제를 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/questions" && request.method === "POST") {
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const body = await request.json();
        const validated = validateCreateQuestionBody(
          body,
          {
            forceCategory: "anyone",
            defaultAuthorKey: "anonymous",
            allowCustomIdNo: false,
          },
          request,
          auth
        );
        if (validated.error) {
          return jsonResponse({ ok: false, error: validated.error }, 400);
        }

        const existingGlossarySet = await getExistingGlossaryNormalizedSetFromKv(env, ctx);
        const created = await insertQuestionToDb(env.DB, validated.data, {
          existingGlossaryNormalizedSet: existingGlossarySet,
        });
        if (created?.question?.id) {
          setQuestionCommentFlagCacheEntry(env.DB, created.question.id, false);
        }
        await recordQuestionsMutationInKv(env, ctx, {
          action: "create",
          upsertedQuestions: [created.question],
          totalCount: created.total,
          syncedBy: auth?.sub || validated.data?.authorKey || "user",
        });
        if (Number(created.newlyRegisteredTermsCount ?? 0) > 0) {
          await recordGlossaryMutationInKv(env, ctx, {
            action: "question_glossary_extract",
            fullRefresh: true,
            syncedBy: auth?.sub || validated.data?.authorKey || "user",
          });
        }
        return jsonResponse(
          {
            ok: true,
            dataSource: "db",
            category: created.question.category,
            categoryLabel: created.question.categoryLabel,
            total: created.total,
            registeredGlossaryTerms: created.registeredTerms || [],
            newlyRegisteredGlossaryCount: created.newlyRegisteredTermsCount || 0,
            question: created.question,
          },
          201
        );
      } catch (err) {
        const status = err && typeof err === "object" && err.status === 409 ? 409 : 500;
        return jsonResponse(
          {
            ok: false,
            error:
              status === 409
                ? err.message
                : "누구나 문제를 DB에 등록하는 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    const singleQuestionMatch = url.pathname.match(/^\/api\/(?:db\/)?questions\/([^/]+)$/);
    if (singleQuestionMatch && request.method === "GET") {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      let questionId;
      try {
        questionId = decodeURIComponent(singleQuestionMatch[1]).trim();
      } catch {
        return jsonResponse({ ok: false, error: "잘못된 문항 ID 인코딩입니다." }, 400);
      }
      if (!questionId) {
        return jsonResponse({ ok: false, error: "문항 ID가 필요합니다." }, 400);
      }
      try {
        const freshParam = (
          url.searchParams.get("fresh") ??
          url.searchParams.get("bypassKv") ??
          ""
        )
          .trim()
          .toLowerCase();
        const forceFresh = freshParam === "true" || freshParam === "1";

        let question = null;
        let questionSource = "db";
        let fetchedDirectlyFromDb = false;
        if (!forceFresh) {
          const bundleRes = await getKvQuestionsBundleCached(env, ctx);
          if (Array.isArray(bundleRes.questions)) {
            question = bundleRes.questions.find((q) => String(q.id) === questionId) || null;
            if (question) {
              questionSource = bundleRes.source.startsWith("kv") ? "kv" : "db";
            }
          }
        }
        if (!question && env.DB) {
          question = await getQuestionByIdFromDb(env.DB, questionId);
          questionSource = "db";
          fetchedDirectlyFromDb = Boolean(question);
          if (question) {
            primeQuestionCommentFlagsCache(env.DB, [question]);
          }
        }
        if (!question) {
          return jsonResponse({ ok: false, error: "해당 ID의 문제를 찾을 수 없습니다." }, 404);
        }

        const auth = await resolveRequestAuth(request, env).catch(() => ({ authenticated: false, error: null }));
        const queryUserKey = (
          url.searchParams.get("userKey") ??
          url.searchParams.get("user_key") ??
          ""
        ).trim();
        const userKey = auth?.error
          ? queryUserKey
          : extractUserKey(request, { userKey: queryUserKey }, "", auth);

        let enrichedQuestion = question;
        if (userKey) {
          const selections = await getUserLatestSelectionsFromDb(env.DB, userKey).catch(() => new Map());
          const selection = selections.get(String(question.id));
          if (selection) {
            const selectedOptionIndex = Array.isArray(question.options)
              ? question.options.findIndex((opt) => opt === selection.selectedOption)
              : -1;
            enrichedQuestion = {
              ...question,
              isSubmitted: true,
              selectedOption: selection.selectedOption,
              selectedOptionIndex: selectedOptionIndex >= 0 ? selectedOptionIndex : null,
              submittedAt: selection.submittedAt || null,
              submissionIsCorrect: selection.isCorrect,
            };
          } else {
            enrichedQuestion = {
              ...question,
              isSubmitted: false,
              selectedOption: null,
              selectedOptionIndex: null,
              submittedAt: null,
              submissionIsCorrect: null,
            };
          }
        }

        const [questionWithCommentFlag] = await attachQuestionCommentFlags(env, [enrichedQuestion], {
          forceFresh: forceFresh && !fetchedDirectlyFromDb,
        });

        return jsonResponse({
          ok: true,
          dataSource: questionSource,
          question: questionWithCommentFlag,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "단건 문제를 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/feedback" ||
        url.pathname.match(/^\/api\/questions\/([^/]+)\/feedback$/)) &&
      request.method === "POST"
    ) {
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const match = url.pathname.match(/^\/api\/questions\/([^/]+)\/feedback$/);
        const pathQuestionId = match ? decodeURIComponent(match[1]).trim() : null;

        const body = await request.json().catch(() => ({}));
        const questionId = pathQuestionId || String(body.questionId ?? body.question_id ?? "").trim();
        const userKey = extractUserKey(request, body, "", auth);
        const reaction = String(body.reaction ?? body.type ?? "").trim();

        if (!questionId || !userKey || !reaction) {
          return jsonResponse(
            {
              ok: false,
              error: "questionId(또는 URL 경로 ID), userKey(또는 로그인 토큰), reaction 값이 필요합니다.",
            },
            400
          );
        }

        const result = await saveQuestionFeedbackToDb(env.DB, questionId, userKey, reaction);
        return jsonResponse({
          ok: true,
          userKey,
          ...result,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "문제 피드백 처리 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/favorites" && request.method === "GET") {
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error:
                auth.error ||
                "로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const favoriteIds = await getUserFavoritesFromDb(env.DB, auth.sub);
        return jsonResponse({
          ok: true,
          favoriteIds,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "관심 문제 목록을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    const favoriteMatch = url.pathname.match(/^\/api\/questions\/([^/]+)\/favorite$/);
    if (favoriteMatch && request.method === "POST") {
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error:
                auth.error ||
                "로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const questionId = decodeURIComponent(favoriteMatch[1]).trim();
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.favorite !== "boolean") {
          return jsonResponse(
            {
              ok: false,
              error: "요청 본문에 boolean 형식의 favorite(true 또는 false) 값이 필요합니다.",
            },
            400
          );
        }

        const result = await setQuestionFavoriteInDb(env.DB, questionId, auth.sub, body.favorite);
        return jsonResponse({
          ok: true,
          ...result,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "관심 문제 상태 변경 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/fcm/topics" && request.method === "GET") {
      const activeOnlyParam = (url.searchParams.get("activeOnly") ?? "").trim().toLowerCase();
      const activeOnly = activeOnlyParam !== "false" && activeOnlyParam !== "0";
      const categoryFilter = (url.searchParams.get("category") ?? "").trim().toLowerCase();

      const topics = FCM_TOPICS.filter((topic) => {
        if (activeOnly && !topic.active) return false;
        if (categoryFilter && topic.category.toLowerCase() !== categoryFilter) return false;
        return true;
      }).sort((a, b) => a.sortOrder - b.sortOrder);

      return jsonResponse({
        ok: true,
        topicRule: "FCM 토픽명은 공백 없이 영문·숫자·밑줄(_)·하이픈(-) 등([a-zA-Z0-9-_.~%]+)만 사용합니다.",
        total: topics.length,
        topics,
      });
    }

    const fcmTopicMatch = url.pathname.match(/^\/api\/fcm\/topics\/([^/]+)$/);
    if (fcmTopicMatch && request.method === "GET") {
      let code;
      try {
        code = decodeURIComponent(fcmTopicMatch[1]).trim();
      } catch {
        return jsonResponse({ ok: false, error: "유효하지 않은 토픽 코드입니다." }, 400);
      }
      const topic = getFcmTopicByCode(code);
      if (!topic) {
        return jsonResponse({ ok: false, error: "존재하지 않는 FCM 토픽 코드입니다." }, 404);
      }
      return jsonResponse({
        ok: true,
        topic,
      });
    }

    if (
      (url.pathname === "/api/fcm/settings" || url.pathname === "/api/notifications/settings") &&
      request.method === "GET"
    ) {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || (!auth.sub && !auth.userKey)) {
          return jsonResponse(
            {
              ok: false,
              error:
                auth.error ||
                "알림 설정 조회를 위해서는 로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }
        const targetUserKey = auth.sub || auth.userKey;
        const settings = await getUserNotificationSettingsFromDb(env.DB, targetUserKey);
        return jsonResponse({
          ok: true,
          ...settings,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "알림 설정 조회 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/fcm/settings" || url.pathname === "/api/notifications/settings") &&
      (request.method === "PUT" || request.method === "POST" || request.method === "PATCH")
    ) {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || (!auth.sub && !auth.userKey)) {
          return jsonResponse(
            {
              ok: false,
              error:
                auth.error ||
                "알림 설정 및 FCM 토큰 저장을 위해서는 로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const targetUserKey = auth.sub || auth.userKey;
        const rawTokenValue = body.fcmToken ?? body.fcm_token ?? body.token;
        const hasFcmToken =
          rawTokenValue !== undefined &&
          rawTokenValue !== null &&
          rawTokenValue !== "";

        const rawEnabled =
          body.enabled ??
          body.notificationsEnabled ??
          body.notifications_enabled ??
          body.allowNotifications ??
          body.allowed;
        const hasEnabled = rawEnabled !== undefined && rawEnabled !== null;

        let resolvedTopics = body.topics ?? body.enabledTopics ?? body.enabled_topics;
        if (
          resolvedTopics === undefined &&
          body.topic !== undefined &&
          body.topic !== null &&
          String(body.topic).trim() !== ""
        ) {
          const singleTopicEnabled =
            body.topicEnabled ?? body.topic_enabled ?? (hasEnabled ? rawEnabled : true);
          resolvedTopics = { [String(body.topic).trim()]: singleTopicEnabled };
        }
        const hasTopics = resolvedTopics !== undefined && resolvedTopics !== null;

        const permissionStatus =
          body.permissionStatus ?? body.permission_status ?? body.permission;
        const platform = body.platform ?? "web";
        const deviceLabel =
          body.deviceLabel ??
          body.device_label ??
          body.deviceName ??
          request.headers.get("User-Agent") ??
          null;
        const deactivateTokenOnDisable = body.deactivateTokenOnDisable !== false;
        const revokeAllTokens = body.revokeAllTokens === true;

        const result = await upsertUserNotificationSettingsAndTokenInDb(env.DB, {
          userKey: targetUserKey,
          fcmToken: rawTokenValue,
          hasFcmToken,
          platform,
          deviceLabel,
          enabled: rawEnabled,
          hasEnabled,
          permissionStatus,
          topics: resolvedTopics,
          hasTopics,
          deactivateTokenOnDisable,
          revokeAllTokens,
        });

        return jsonResponse({
          ok: true,
          ...result,
          message: result.tokenSaved
            ? "알림 설정과 FCM 토큰이 저장되었습니다."
            : "알림 설정이 업데이트되었습니다.",
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "알림 설정 저장 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/fcm/tokens" || url.pathname === "/api/notifications/tokens") &&
      request.method === "POST"
    ) {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || (!auth.sub && !auth.userKey)) {
          return jsonResponse(
            {
              ok: false,
              error:
                auth.error ||
                "FCM 토큰 등록을 위해서는 로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const targetUserKey = auth.sub || auth.userKey;
        const rawTokenValue = body.fcmToken ?? body.fcm_token ?? body.token ?? "";
        const rawEnabled =
          body.enabled ??
          body.notificationsEnabled ??
          body.notifications_enabled ??
          body.allowNotifications ??
          body.allowed;
        const hasEnabled = rawEnabled !== undefined && rawEnabled !== null;
        const resolvedTopics = body.topics ?? body.enabledTopics ?? body.enabled_topics;
        const hasTopics = resolvedTopics !== undefined && resolvedTopics !== null;
        const permissionStatus =
          body.permissionStatus ?? body.permission_status ?? body.permission ?? "granted";
        const platform = body.platform ?? "web";
        const deviceLabel =
          body.deviceLabel ??
          body.device_label ??
          body.deviceName ??
          request.headers.get("User-Agent") ??
          null;

        const result = await upsertUserNotificationSettingsAndTokenInDb(env.DB, {
          userKey: targetUserKey,
          fcmToken: rawTokenValue,
          hasFcmToken: true,
          platform,
          deviceLabel,
          enabled: rawEnabled,
          hasEnabled,
          permissionStatus,
          topics: resolvedTopics,
          hasTopics,
        });

        return jsonResponse({
          ok: true,
          ...result,
          message: "FCM 토큰과 알림 설정이 저장되었습니다.",
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "FCM 토큰 저장 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/fcm/tokens" || url.pathname === "/api/notifications/tokens") &&
      request.method === "DELETE"
    ) {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (!auth.authenticated || (!auth.sub && !auth.userKey)) {
          return jsonResponse(
            {
              ok: false,
              error:
                auth.error ||
                "FCM 토큰 삭제를 위해서는 로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
            },
            401
          );
        }

        let body = {};
        const rawText = await request.text();
        if (rawText.trim()) {
          try {
            const parsed = JSON.parse(rawText);
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
              return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
            }
            body = parsed;
          } catch {
            return jsonResponse({ ok: false, error: "요청 본문이 올바른 JSON 형식이 아닙니다." }, 400);
          }
        }

        const queryToken = (
          url.searchParams.get("fcmToken") ??
          url.searchParams.get("fcm_token") ??
          url.searchParams.get("token") ??
          ""
        ).trim();
        const queryAll = (url.searchParams.get("all") ?? "").trim().toLowerCase();
        const deleteAll = body.all === true || queryAll === "true" || queryAll === "1";
        const fcmToken = body.fcmToken ?? body.fcm_token ?? body.token ?? queryToken;
        const disableNotifications =
          body.disableNotifications === true ||
          (url.searchParams.get("disableNotifications") ?? "").trim().toLowerCase() === "true";

        const targetUserKey = auth.sub || auth.userKey;
        const result = await deleteUserFcmTokensFromDb(env.DB, targetUserKey, {
          fcmToken,
          deleteAll,
          disableNotifications,
        });

        return jsonResponse({
          ok: true,
          ...result,
          message: "FCM 토큰이 삭제되었습니다.",
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "FCM 토큰 삭제 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/rank/tiers" && request.method === "GET") {
      return jsonResponse({
        ok: true,
        tiers: RANK_TIERS,
        rules: RANK_RULES,
      });
    }

    if ((url.pathname === "/api/rank/me" || url.pathname === "/api/rank") && request.method === "GET") {
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const queryUserKey = (url.searchParams.get("userKey") || url.searchParams.get("user_key") || "").trim();
        const userKey = extractUserKey(request, { userKey: queryUserKey }, "", auth);
        if (!userKey) {
          return jsonResponse(
            {
              ok: false,
              error: "userKey 쿼리 파라미터 또는 Authorization: Bearer <Supabase JWT> 헤더가 필요합니다.",
            },
            400
          );
        }

        const rank = await getUserRankFromDb(env.DB, userKey);
        return jsonResponse({
          ok: true,
          userKey,
          rank,
          rules: RANK_RULES,
          tiers: RANK_TIERS,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "랭크 정보를 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/stats/hit-miss" ||
        url.pathname === "/api/me/hit-miss" ||
        url.pathname === "/api/progress/hit-miss") &&
      request.method === "GET"
    ) {
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const queryUserKey = (url.searchParams.get("userKey") || url.searchParams.get("user_key") || "").trim();
        const userKey = extractUserKey(request, { userKey: queryUserKey }, "", auth);
        if (!userKey) {
          return jsonResponse(
            {
              ok: false,
              error: "userKey 쿼리 파라미터 또는 Authorization: Bearer <Supabase JWT> 헤더가 필요합니다.",
            },
            400
          );
        }

        const rawByTopic =
          url.searchParams.get("byTopic") ?? url.searchParams.get("includeTopics");
        const includeTopics =
          String(rawByTopic ?? "").trim().toLowerCase() === "true" ||
          String(rawByTopic ?? "").trim() === "1";

        const hitMiss = await getUserCategoryHitMissFromDb(env.DB, userKey);
        if (includeTopics) {
          let questionsMetaMap = null;
          const bundleRes = await getKvQuestionsBundleCached(env, ctx).catch(() => null);
          if (Array.isArray(bundleRes?.questions) && bundleRes.questions.length > 0) {
            questionsMetaMap = new Map();
            for (const q of bundleRes.questions) {
              const qId = String(q?.id ?? "").trim();
              if (qId) {
                questionsMetaMap.set(qId, {
                  category: normalizeQuestionCategory(q.category),
                  topic: String(q.topic ?? "").trim() || "기타",
                });
              }
            }
          }
          const topicStats = await getUserTopicHitMissFromDb(env.DB, userKey, {
            questionsMetaMap,
          });
          return jsonResponse({
            ok: true,
            ...hitMiss,
            topics: topicStats.topics,
          });
        }
        return jsonResponse({
          ok: true,
          ...hitMiss,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "HIT/MISS 통계를 조회하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/stats/diagnosis" ||
        url.pathname === "/api/me/diagnosis" ||
        url.pathname === "/api/stats/hit-miss/topics") &&
      request.method === "GET"
    ) {
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const queryUserKey = (url.searchParams.get("userKey") || url.searchParams.get("user_key") || "").trim();
        const userKey = extractUserKey(request, { userKey: queryUserKey }, "", auth);
        if (!userKey) {
          return jsonResponse(
            {
              ok: false,
              error: "userKey 쿼리 파라미터 또는 Authorization: Bearer <Supabase JWT> 헤더가 필요합니다.",
            },
            400
          );
        }

        let questionsMetaMap = null;
        const bundleRes = await getKvQuestionsBundleCached(env, ctx).catch(() => null);
        if (Array.isArray(bundleRes?.questions) && bundleRes.questions.length > 0) {
          questionsMetaMap = new Map();
          for (const q of bundleRes.questions) {
            const qId = String(q?.id ?? "").trim();
            if (qId) {
              questionsMetaMap.set(qId, {
                category: normalizeQuestionCategory(q.category),
                topic: String(q.topic ?? "").trim() || "기타",
              });
            }
          }
        }

        const diagnosis = await getUserTopicHitMissFromDb(env.DB, userKey, {
          questionsMetaMap,
        });
        return jsonResponse({
          ok: true,
          ...diagnosis,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "학습 진단 통계를 조회하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if ((url.pathname === "/api/rank/leaderboard" || url.pathname === "/api/leaderboard") && request.method === "GET") {
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const limit = Number(url.searchParams.get("limit") || 20);
        const queryUserKey = (url.searchParams.get("userKey") || url.searchParams.get("user_key") || "").trim();
        const includeInactiveRaw = (url.searchParams.get("includeInactive") || "").trim().toLowerCase();
        const includeInactive =
          includeInactiveRaw === "true" || includeInactiveRaw === "1" || includeInactiveRaw === "yes";
        const currentUserKey = extractUserKey(request, { userKey: queryUserKey }, "", auth);
        const data = await getRankLeaderboardFromDb(env.DB, {
          limit,
          currentUserKey,
          includeInactive,
        });

        return jsonResponse({
          ok: true,
          ...data,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "랭킹 보드를 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    const commentMatch = url.pathname.match(/^\/api\/questions\/([^/]+)\/comments$/);
    if (commentMatch) {
      const questionId = decodeURIComponent(commentMatch[1]).trim();
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }

      if (request.method === "GET") {
        try {
          const comments = await getCommentsForQuestionFromDb(env.DB, questionId);
          return jsonResponse({
            ok: true,
            questionId,
            comments,
          });
        } catch (err) {
          return jsonResponse(
            {
              ok: false,
              error: "문항 질문·의견 목록을 조회하는 중 오류가 발생했습니다.",
              detail: err instanceof Error ? err.message : String(err),
            },
            500
          );
        }
      }

      if (request.method === "POST") {
        try {
          const auth = await resolveRequestAuth(request, env);
          if (!auth.authenticated || (!auth.sub && !auth.userKey)) {
            return jsonResponse(
              {
                ok: false,
                error:
                  auth.error ||
                  "질문·의견 및 답변 등록을 위해서는 로그인이 필요합니다. Authorization: Bearer <Supabase JWT> 헤더를 전달해 주세요.",
              },
              401
            );
          }

          const body = await request.json().catch(() => null);
          if (!body || typeof body !== "object" || Array.isArray(body)) {
            return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
          }

          const userKey = auth.sub || auth.userKey;
          const content = String(body.content ?? "").trim();
          if (!content) {
            return jsonResponse(
              { ok: false, error: "content 값이 필요합니다." },
              400
            );
          }

          const authorName =
            String(body.authorName ?? body.author_name ?? auth.email ?? auth.sub ?? "").trim() || null;
          const parentId =
            body.parentId ??
            body.parent_id ??
            body.parentCommentId ??
            body.parent_comment_id ??
            body.replyToId ??
            body.reply_to_id ??
            url.searchParams.get("parentId") ??
            url.searchParams.get("parent_id") ??
            null;

          const created = await addCommentToDb(env.DB, questionId, userKey, content, {
            parentId,
            authorName,
          });
          invalidateQuestionCommentCache(created.questionId || questionId);

          const rank = await recordCommentRankPointsInDb(env.DB, {
            userKey,
            displayName: created.nickname || authorName || auth.email || null,
          }).catch(() => null);

          if (created.parentId !== null && created._pushContext) {
            console.log("[FCM_DEBUG] reply detected, triggering push:", {
              commentId: created.id,
              parentId: created.parentId,
              replyUserKey: created.userKey,
              parentUserKey: created._pushContext.parentUserKey,
            });
            const pushPromise = dispatchCommentReplyPushNotification(
              env,
              created,
              created._pushContext
            );
            if (ctx && typeof ctx.waitUntil === "function") {
              ctx.waitUntil(pushPromise);
            } else {
              await pushPromise;
            }
          } else {
            console.log("[FCM_DEBUG] isSend: false (원글 댓글 등록 - parentId 없음)");
          }

          return jsonResponse(
            {
              ok: true,
              isComment: true,
              comment: created,
              ...(rank ? { rank } : {}),
            },
            201
          );
        } catch (err) {
          const status =
            err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
          return jsonResponse(
            {
              ok: false,
              error: status !== 500 ? err.message : "질문·의견 등록 중 오류가 발생했습니다.",
              ...(status === 500
                ? { detail: err instanceof Error ? err.message : String(err) }
                : {}),
            },
            status
          );
        }
      }
    }

    const deleteCommentMatch = url.pathname.match(/^\/api\/comments\/([^/]+)$/);
    if (deleteCommentMatch && request.method === "DELETE") {
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const commentId = decodeURIComponent(deleteCommentMatch[1]).trim();
        const userKey = auth.sub || auth.userKey || (auth.authenticated ? "" : "guest");
        if (!auth.authenticated) {
          return jsonResponse(
            { ok: false, error: "댓글 삭제를 위해서는 로그인 인증이 필요합니다." },
            401
          );
        }

        const result = await deleteCommentFromDb(env.DB, commentId, userKey, auth.isAdmin);
        if (result?.questionId) {
          invalidateQuestionCommentCache(result.questionId);
        }
        return jsonResponse({
          ok: true,
          ...result,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "댓글 삭제 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    const studyInfoMatch = url.pathname.match(/^\/api\/questions\/([^/]+)\/study-info$/);
    if (studyInfoMatch && request.method === "POST") {
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const questionId = decodeURIComponent(studyInfoMatch[1]).trim();
        if (!questionId) {
          return jsonResponse({ ok: false, error: "문항 ID가 필요합니다." }, 400);
        }

        const body = await request.json().catch(() => ({}));
        const forceRegenerate = Boolean(
          body && typeof body === "object" && body.force === true && auth.isAdmin
        );
        const fresh = Boolean(
          (body && typeof body === "object" && body.fresh === true) ||
            url.searchParams.get("fresh") === "true"
        );

        let question = null;
        if (!fresh) {
          const bundleRes = await getKvQuestionsBundleCached(env, ctx);
          if (Array.isArray(bundleRes?.questions)) {
            question = bundleRes.questions.find((q) => String(q.id) === questionId) || null;
          }
        }
        if (!question) {
          question = await getQuestionByIdFromDb(env.DB, questionId);
        }
        if (!question) {
          return jsonResponse({ ok: false, error: "해당 ID의 문제를 찾을 수 없습니다." }, 404);
        }

        if (question.studyInfo && question.studyInfo.trim() && !forceRegenerate) {
          return jsonResponse({
            ok: true,
            id: question.id,
            studyInfo: question.studyInfo,
            generated: false,
            cached: true,
          });
        }

        const requestedModel =
          body && typeof body === "object" && body.model ? String(body.model).trim() : null;
        const result = await generateStudyInfoWithGemini(env.DB, env, [question], requestedModel, {
          ctx,
        });
        const generatedEntry = result.entries?.[0];
        if (!generatedEntry || !generatedEntry.studyInfo) {
          return jsonResponse(
            {
              ok: false,
              error: "AI가 학습 정보를 생성하지 못했습니다.",
            },
            500
          );
        }

        return jsonResponse({
          ok: true,
          id: question.id,
          studyInfo: generatedEntry.studyInfo,
          generated: true,
          cached: false,
          model: result.model,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "AI 학습 정보 생성 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/glossary" && request.method === "GET") {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const freshParam = (
          url.searchParams.get("fresh") ??
          url.searchParams.get("bypassKv") ??
          ""
        )
          .trim()
          .toLowerCase();
        const fresh = freshParam === "true" || freshParam === "1";

        const directTerm = (
          url.searchParams.get("term") ??
          url.searchParams.get("word") ??
          ""
        ).trim();

        if (directTerm) {
          const autoGenParam = (url.searchParams.get("autoGenerate") ?? "").trim().toLowerCase();
          const autoGenerate = autoGenParam !== "false" && autoGenParam !== "0";
          const forceRefresh = (url.searchParams.get("force") ?? "").trim().toLowerCase() === "true";
          const context = (url.searchParams.get("context") ?? "").trim();
          const requestedModel = (url.searchParams.get("model") ?? "").trim() || null;

          const result = await lookupOrGenerateGlossaryTerm(env.DB, env, {
            term: directTerm,
            context,
            model: requestedModel,
            autoGenerate,
            forceRefresh,
            isAdmin: Boolean(auth.isAdmin),
            fresh,
            ctx,
          });

          if (!result.found) {
            return jsonResponse(
              {
                ok: false,
                found: false,
                term: result.term,
                error: "용어 사전에 등록되지 않은 용어입니다.",
              },
              404
            );
          }

          return jsonResponse({
            ok: true,
            dataSource: result.dataSource || "db",
            cached: result.cached,
            generated: result.generated,
            ...(result.model ? { model: result.model } : {}),
            glossary: result.glossary,
          });
        }

        const search = (
          url.searchParams.get("search") ??
          url.searchParams.get("q") ??
          url.searchParams.get("keyword") ??
          ""
        ).trim();
        const category = (url.searchParams.get("category") ?? "").trim();
        const source = (url.searchParams.get("source") ?? "").trim();
        const status = (url.searchParams.get("status") ?? "").trim();
        const hasDescParam = (url.searchParams.get("hasDescription") ?? "").trim().toLowerCase();
        const hasDescription =
          hasDescParam === "true" || hasDescParam === "1"
            ? true
            : hasDescParam === "false" || hasDescParam === "0"
              ? false
              : null;
        const limit = Number(url.searchParams.get("limit") || 50);
        const offset = Number(url.searchParams.get("offset") || 0);
        const sinceParam =
          url.searchParams.get("sinceUpdatedAt") ||
          url.searchParams.get("since") ||
          url.searchParams.get("modifiedAfter") ||
          null;

        if (!fresh) {
          const bundleRes = await getKvGlossaryBundleCached(env, ctx);
          if (Array.isArray(bundleRes.items)) {
            const list = filterAndPaginateGlossaryInMemory(bundleRes.items, {
              search,
              category,
              source,
              status,
              hasDescription,
              limit,
              offset,
              sinceUpdatedAt: sinceParam,
            });
            return jsonResponse({
              ok: true,
              dataSource: bundleRes.source.startsWith("kv") ? "kv" : "db",
              ...list,
            });
          }
        }

        const list = await listGlossaryTermsFromDb(env.DB, {
          search,
          category,
          source,
          status,
          hasDescription,
          limit,
          offset,
          sinceUpdatedAt: sinceParam,
        });

        return jsonResponse({
          ok: true,
          dataSource: "db",
          ...list,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "용어 사전 조회 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/glossary/lookup" && request.method === "POST") {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const rawTerm = body.term ?? body.word ?? body.keyword ?? "";
        const context = body.context ?? "";
        const requestedModel = body.model ? String(body.model).trim() : null;
        const autoGenerate = body.autoGenerate !== false;
        const forceRefresh = body.force === true;
        const fresh = body.fresh === true || body.bypassKv === true;

        const result = await lookupOrGenerateGlossaryTerm(env.DB, env, {
          term: rawTerm,
          context,
          model: requestedModel,
          autoGenerate,
          forceRefresh,
          isAdmin: Boolean(auth.isAdmin),
          fresh,
          ctx,
        });

        if (!result.found) {
          return jsonResponse(
            {
              ok: false,
              found: false,
              term: result.term,
              error: "용어 사전에 등록되지 않은 용어입니다.",
            },
            404
          );
        }

        return jsonResponse({
          ok: true,
          dataSource: result.dataSource || "db",
          cached: result.cached,
          generated: result.generated,
          ...(result.model ? { model: result.model } : {}),
          glossary: result.glossary,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "용어 사전 조회·생성 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    const glossaryTermMatch = url.pathname.match(/^\/api\/glossary\/([^/]+)$/);
    if (glossaryTermMatch && request.method === "GET") {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        let decodedTerm;
        try {
          decodedTerm = decodeURIComponent(glossaryTermMatch[1]).trim();
        } catch {
          return jsonResponse({ ok: false, error: "잘못된 용어 인코딩입니다." }, 400);
        }

        const autoGenParam = (url.searchParams.get("autoGenerate") ?? "").trim().toLowerCase();
        const autoGenerate = autoGenParam !== "false" && autoGenParam !== "0";
        const forceRefresh = (url.searchParams.get("force") ?? "").trim().toLowerCase() === "true";
        const freshParam = (
          url.searchParams.get("fresh") ??
          url.searchParams.get("bypassKv") ??
          ""
        )
          .trim()
          .toLowerCase();
        const fresh = freshParam === "true" || freshParam === "1";
        const context = (url.searchParams.get("context") ?? "").trim();
        const requestedModel = (url.searchParams.get("model") ?? "").trim() || null;

        const result = await lookupOrGenerateGlossaryTerm(env.DB, env, {
          term: decodedTerm,
          context,
          model: requestedModel,
          autoGenerate,
          forceRefresh,
          isAdmin: Boolean(auth.isAdmin),
          fresh,
          ctx,
        });

        if (!result.found) {
          return jsonResponse(
            {
              ok: false,
              found: false,
              term: result.term,
              error: "용어 사전에 등록되지 않은 용어입니다.",
            },
            404
          );
        }

        return jsonResponse({
          ok: true,
          dataSource: result.dataSource || "db",
          cached: result.cached,
          generated: result.generated,
          ...(result.model ? { model: result.model } : {}),
          glossary: result.glossary,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "용어 사전 조회·생성 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/glossary" && request.method === "GET") {
      try {
        const freshParam = (
          url.searchParams.get("fresh") ??
          url.searchParams.get("bypassKv") ??
          ""
        )
          .trim()
          .toLowerCase();
        const fresh = freshParam === "true" || freshParam === "1";

        const search = (
          url.searchParams.get("search") ??
          url.searchParams.get("q") ??
          url.searchParams.get("keyword") ??
          ""
        ).trim();
        const category = (url.searchParams.get("category") ?? "").trim();
        const source = (url.searchParams.get("source") ?? "").trim();
        const status = (url.searchParams.get("status") ?? "").trim();
        const hasDescParam = (url.searchParams.get("hasDescription") ?? "").trim().toLowerCase();
        const hasDescription =
          hasDescParam === "true" || hasDescParam === "1"
            ? true
            : hasDescParam === "false" || hasDescParam === "0"
              ? false
              : null;
        const limit = Number(url.searchParams.get("limit") || 50);
        const offset = Number(url.searchParams.get("offset") || 0);
        const sinceParam =
          url.searchParams.get("sinceUpdatedAt") ||
          url.searchParams.get("since") ||
          url.searchParams.get("modifiedAfter") ||
          null;

        if (!fresh) {
          const bundleRes = await getKvGlossaryBundleCached(env, ctx);
          if (Array.isArray(bundleRes.items)) {
            const list = filterAndPaginateGlossaryInMemory(bundleRes.items, {
              search,
              category,
              source,
              status,
              hasDescription,
              limit,
              offset,
              sinceUpdatedAt: sinceParam,
            });
            return jsonResponse({
              ok: true,
              dataSource: bundleRes.source.startsWith("kv") ? "kv" : "db",
              ...list,
            });
          }
        }

        const list = await listGlossaryTermsFromDb(env.DB, {
          search,
          category,
          source,
          status,
          hasDescription,
          limit,
          offset,
          sinceUpdatedAt: sinceParam,
        });
        return jsonResponse({ ok: true, dataSource: "db", ...list });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "관리자 용어 사전 목록 조회 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/glossary/extract-from-questions" && request.method === "POST") {
      try {
        const body = await request.json().catch(() => ({}));
        const rawLimit =
          body?.limit ??
          body?.batchSize ??
          body?.count ??
          url.searchParams.get("limit") ??
          5;
        const parsedLimit = Number(rawLimit);
        if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 500) {
          return jsonResponse(
            { ok: false, error: "limit(또는 batchSize)는 1 이상 500 이하의 정수여야 합니다." },
            400
          );
        }

        const rawOffset = body?.offset ?? url.searchParams.get("offset") ?? 0;
        const parsedOffset = Number(rawOffset);
        if (!Number.isInteger(parsedOffset) || parsedOffset < 0) {
          return jsonResponse(
            { ok: false, error: "offset은 0 이상의 정수여야 합니다." },
            400
          );
        }

        const isDryRun = body?.dryRun === true || url.searchParams.get("dryRun") === "true";
        const fresh =
          body?.fresh === true ||
          url.searchParams.get("fresh") === "true" ||
          url.searchParams.get("bypassKv") === "true";
        const [questionsRes, existingGlossarySet] = !fresh
          ? await Promise.all([
              getQuestionsKvWithUnsyncedDelta(env, ctx),
              getExistingGlossaryNormalizedSetFromKv(env, ctx),
            ])
          : [null, null];
        const preloadedQuestions =
          !fresh && Array.isArray(questionsRes?.questions) ? questionsRes.questions : null;

        const result = await extractAndRegisterGlossaryTermsFromAllQuestionsInDb(env.DB, {
          questionId: body?.questionId ?? body?.id ?? url.searchParams.get("questionId") ?? null,
          questionIds: Array.isArray(body?.questionIds) ? body.questionIds : [],
          no: body?.no ?? body?.questionNo ?? url.searchParams.get("no") ?? null,
          fromNo: body?.fromNo ?? body?.startNo ?? url.searchParams.get("fromNo") ?? null,
          toNo: body?.toNo ?? body?.endNo ?? url.searchParams.get("toNo") ?? null,
          category: body?.category ?? url.searchParams.get("category") ?? null,
          sinceUpdatedAt: body?.sinceUpdatedAt ?? url.searchParams.get("sinceUpdatedAt") ?? null,
          limit: parsedLimit,
          offset: parsedOffset,
          dryRun: isDryRun,
          preloadedQuestions,
          existingNormalizedSet: !fresh ? existingGlossarySet : null,
        });
        if (!isDryRun && Number(result?.newlyRegisteredCount ?? 0) > 0) {
          await recordGlossaryMutationInKv(env, ctx, {
            action: "glossary_extract_from_questions",
            fullRefresh: true,
            syncedBy: adminAuth?.sub || "admin",
          });
        }
        return jsonResponse({
          ok: true,
          dataSource:
            !fresh &&
            Array.isArray(preloadedQuestions) &&
            questionsRes?.source?.startsWith("kv") &&
            existingGlossarySet instanceof Set
              ? "kv"
              : "db",
          ...result,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error:
              status !== 500
                ? err.message
                : "문제·학습설명 용어 일괄 추출 및 등록 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/glossary" && request.method === "POST") {
      try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        if (Array.isArray(body.terms)) {
          const existingGlossarySet = await getExistingGlossaryNormalizedSetFromKv(env, ctx);
          const result = await registerGlossaryTermNamesInDb(env.DB, body.terms, {
            defaultCategory: body.category || "부동산 경매",
            source: body.source || "admin",
            existingNormalizedSet: existingGlossarySet,
          });
          if (Number(result?.insertedCount ?? 0) > 0) {
            await recordGlossaryMutationInKv(env, ctx, {
              action: "glossary_bulk_register",
              fullRefresh: true,
              syncedBy: adminAuth?.sub || "admin",
            });
          }
          return jsonResponse(
            {
              ok: true,
              termOnly: true,
              ...result,
              message: "용어명만 사전 인덱스에 선등록되었습니다.",
            },
            201
          );
        }

        const isTermOnly = Boolean(
          body.termOnly === true || (!body.summary && !body.meaning && body.term)
        );

        const saved = await upsertGlossaryTermToDb(env.DB, {
          term: body.term,
          category: body.category || "부동산 경매",
          summary: body.summary ?? "",
          meaning: body.meaning ?? "",
          easyExplanation: body.easyExplanation ?? body.easy_explanation ?? "",
          auctionPoint: body.auctionPoint ?? body.auction_point ?? "",
          example: body.example ?? "",
          relatedTerms: body.relatedTerms ?? body.related_terms ?? [],
          termOnly: isTermOnly,
          source: body.source || (isTermOnly ? "extracted" : "admin"),
          model: null,
          incrementLookup: false,
        });

        if (saved) {
          await recordGlossaryMutationInKv(env, ctx, {
            action: "glossary_upsert",
            upsertedItems: [saved],
            syncedBy: adminAuth?.sub || "admin",
          });
        }

        return jsonResponse(
          {
            ok: true,
            termOnly: !saved?.hasDescription,
            glossary: saved,
            message: saved?.hasDescription
              ? "용어 사전 항목이 저장되었습니다."
              : "용어명만 선등록되었습니다. (조회 시 AI 설명 자동 생성 가능)",
          },
          201
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "용어 사전 항목 저장 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    const adminGlossaryMatch = url.pathname.match(/^\/api\/admin\/glossary\/([^/]+)$/);
    if (
      adminGlossaryMatch &&
      adminGlossaryMatch[1] !== "auto-config" &&
      adminGlossaryMatch[1] !== "extract-from-questions" &&
      (request.method === "PUT" || request.method === "PATCH" || request.method === "DELETE")
    ) {
      let decodedTerm;
      try {
        decodedTerm = decodeURIComponent(adminGlossaryMatch[1]).trim();
      } catch {
        return jsonResponse({ ok: false, error: "잘못된 용어 인코딩입니다." }, 400);
      }

      try {
        if (request.method === "DELETE") {
          const deleted = await deleteGlossaryTermFromDb(env.DB, decodedTerm);
          if (deleted?.deleted) {
            await recordGlossaryMutationInKv(env, ctx, {
              action: "glossary_delete",
              deletedNormalizedTerms: [deleted.normalizedTerm || decodedTerm],
              syncedBy: adminAuth?.sub || "admin",
            });
          }
          return jsonResponse({ ok: true, ...deleted });
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const existing = await getGlossaryTermFromDb(env.DB, decodedTerm, { incrementLookup: false });
        const saved = await upsertGlossaryTermToDb(env.DB, {
          term: body.term ?? decodedTerm,
          category: body.category ?? existing?.category ?? "부동산 경매",
          summary: body.summary ?? existing?.summary ?? "",
          meaning: body.meaning ?? existing?.meaning ?? "",
          easyExplanation:
            body.easyExplanation ?? body.easy_explanation ?? existing?.easyExplanation ?? "",
          auctionPoint: body.auctionPoint ?? body.auction_point ?? existing?.auctionPoint ?? "",
          example: body.example ?? existing?.example ?? "",
          relatedTerms: body.relatedTerms ?? body.related_terms ?? existing?.relatedTerms ?? [],
          source: "admin",
          model: null,
          incrementLookup: false,
        });

        if (saved) {
          const prevNorm = normalizeGlossaryTermKey(decodedTerm);
          const deletedTerms =
            saved.normalizedTerm && prevNorm && saved.normalizedTerm !== prevNorm ? [prevNorm] : [];
          await recordGlossaryMutationInKv(env, ctx, {
            action: "glossary_update",
            upsertedItems: [saved],
            deletedNormalizedTerms: deletedTerms,
            syncedBy: adminAuth?.sub || "admin",
          });
        }

        return jsonResponse({
          ok: true,
          glossary: saved,
          message: "용어 사전 항목이 수정되었습니다.",
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "용어 사전 항목 처리 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/fcm/status" && request.method === "GET") {
      try {
        const preview = await executeDailyQuizReminderPushTask(env, {
          force: true,
          dryRun: true,
        });
        return jsonResponse({
          ok: true,
          ...preview,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "FCM 상태 조회 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/fcm/run-reminders" && request.method === "POST") {
      try {
        const body = await request.json().catch(() => ({}));
        const dryRun = Boolean(body?.dryRun ?? (url.searchParams.get("dryRun") === "true"));
        const limit = body?.limit ?? url.searchParams.get("limit") ?? 300;
        const result = await executeDailyQuizReminderPushTask(env, {
          force: true,
          dryRun,
          limit,
        });
        return jsonResponse(result);
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "일일 리마인더 FCM 발송 실행 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/questions/ai-models" && request.method === "GET") {
      return jsonResponse({
        ok: true,
        defaultModel: DEFAULT_AI_MODEL,
        models: SUPPORTED_AI_MODELS,
      });
    }

    if (url.pathname === "/api/admin/questions/ai-auto-config" && request.method === "GET") {
      try {
        const freshParam = (
          url.searchParams.get("fresh") ??
          url.searchParams.get("bypassKv") ??
          ""
        )
          .trim()
          .toLowerCase();
        const fresh = freshParam === "true" || freshParam === "1";

        if (!fresh) {
          const cfgRes = await getAutoConfigsBundleCached(env, ctx);
          if (cfgRes?.configs?.ai) {
            return jsonResponse({
              ok: true,
              dataSource: cfgRes.source === "memory" ? "memory" : "db",
              cronSchedule: "* * * * *",
              config: cfgRes.configs.ai,
              availableModels: SUPPORTED_AI_MODELS,
            });
          }
        }

        const config = await getAiAutoConfigFromDb(env.DB);
        await updateAutoConfigsBundleInKv(env, ctx, { ai: config }).catch(() => {});
        return jsonResponse({
          ok: true,
          dataSource: "db",
          cronSchedule: "* * * * *",
          config,
          availableModels: SUPPORTED_AI_MODELS,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "AI 자동 등록 설정을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      url.pathname === "/api/admin/questions/ai-auto-config" &&
      (request.method === "PUT" || request.method === "PATCH" || request.method === "POST")
    ) {
      try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const updatedBy = adminAuth?.sub || adminAuth?.userKey || "admin";
        let config = await updateAiAutoConfigInDb(env.DB, body, updatedBy);
        await updateAutoConfigsBundleInKv(env, ctx, { ai: config }).catch(() => {});

        let immediateResult = null;
        if (body.runImmediately === true || body.runNow === true) {
          const nowMs = Date.now();
          const nowIso = new Date(nowMs).toISOString();
          const nextRunAt = config.enabled
            ? new Date(nowMs + config.intervalMinutes * 60 * 1000).toISOString()
            : null;

          try {
            immediateResult = await generateAndInsertAiQuestions(env.DB, env, {
              count: config.count,
              optionalTopic: config.topic,
              optionalLevel: config.level,
              category: config.category,
              model: config.model,
              defaultAuthorKey: adminAuth?.sub ? `ai-auto-${adminAuth.sub}` : "ai-auto",
              request,
              auth: adminAuth,
              ctx,
            });
            config = await recordAiAutoRunResultInDb(env.DB, {
              lastRunAt: nowIso,
              nextRunAt,
              lastStatus: "success",
              lastGeneratedCount: immediateResult.generatedCount,
              lastError: null,
            });
            await updateAutoConfigsBundleInKv(env, ctx, { ai: config }).catch(() => {});
          } catch (runErr) {
            config = await recordAiAutoRunResultInDb(env.DB, {
              lastRunAt: nowIso,
              nextRunAt,
              lastStatus: "error",
              lastGeneratedCount: 0,
              lastError: runErr instanceof Error ? runErr.message : String(runErr),
            });
            await updateAutoConfigsBundleInKv(env, ctx, { ai: config }).catch(() => {});
            throw runErr;
          }
        }

        return jsonResponse({
          ok: true,
          dataSource: "db",
          cronSchedule: "* * * * *",
          config,
          availableModels: SUPPORTED_AI_MODELS,
          ...(immediateResult ? { execution: immediateResult } : {}),
        });
      } catch (err) {
        const status = err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "AI 자동 등록 설정을 저장하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/questions/ai-auto-config/run-now" && request.method === "POST") {
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const cfgRes = await getAutoConfigsBundleCached(env, ctx).catch(() => null);
      let config = cfgRes?.configs?.ai || (await getAiAutoConfigFromDb(env.DB));
      const nextRunAt = config.enabled
        ? new Date(nowMs + config.intervalMinutes * 60 * 1000).toISOString()
        : null;

      const body = await request.json().catch(() => ({}));
      const runModel =
        body && typeof body === "object" && body.model
          ? normalizeAiModel(body.model, config.model)
          : normalizeAiModel(config.model, DEFAULT_AI_MODEL);

      try {
        const result = await generateAndInsertAiQuestions(env.DB, env, {
          count: config.count,
          optionalTopic: config.topic,
          optionalLevel: config.level,
          category: config.category,
          model: runModel || config.model,
          defaultAuthorKey: adminAuth?.sub ? `ai-auto-${adminAuth.sub}` : "ai-auto",
          request,
          auth: adminAuth,
          ctx,
        });

        config = await recordAiAutoRunResultInDb(env.DB, {
          lastRunAt: nowIso,
          nextRunAt,
          lastStatus: "success",
          lastGeneratedCount: result.generatedCount,
          lastError: null,
        });
        await updateAutoConfigsBundleInKv(env, ctx, { ai: config }).catch(() => {});

        return jsonResponse(
          {
            ok: true,
            dataSource: "db",
            config,
            ...result,
          },
          201
        );
      } catch (err) {
        const errCfg = await recordAiAutoRunResultInDb(env.DB, {
          lastRunAt: nowIso,
          nextRunAt,
          lastStatus: "error",
          lastGeneratedCount: 0,
          lastError: err instanceof Error ? err.message : String(err),
        }).catch(() => null);
        if (errCfg) {
          await updateAutoConfigsBundleInKv(env, ctx, { ai: errCfg }).catch(() => {});
        }

        const status = err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "AI 자동 등록 즉시 실행 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/questions/study-info-auto-config" && request.method === "GET") {
      try {
        const freshParam = (
          url.searchParams.get("fresh") ??
          url.searchParams.get("bypassKv") ??
          ""
        )
          .trim()
          .toLowerCase();
        const fresh = freshParam === "true" || freshParam === "1";

        if (!fresh) {
          const [cfgRes, questionsRes] = await Promise.all([
            getAutoConfigsBundleCached(env, ctx),
            getQuestionsKvWithUnsyncedDelta(env, ctx),
          ]);
          if (cfgRes?.configs?.studyInfo && Array.isArray(questionsRes?.questions)) {
            const stats = computeStudyInfoStatsFromQuestions(questionsRes.questions);
            const dataSource =
              cfgRes.source === "memory" && questionsRes.source.startsWith("kv") ? "kv" : "db";
            return jsonResponse({
              ok: true,
              dataSource,
              cronSchedule: "* * * * *",
              config: cfgRes.configs.studyInfo,
              stats,
              availableModels: SUPPORTED_AI_MODELS,
            });
          }
        }

        const [config, stats] = await Promise.all([
          getStudyInfoAutoConfigFromDb(env.DB),
          getStudyInfoStatsFromDb(env.DB),
        ]);
        await updateAutoConfigsBundleInKv(env, ctx, { studyInfo: config }).catch(() => {});
        return jsonResponse({
          ok: true,
          dataSource: "db",
          cronSchedule: "* * * * *",
          config,
          stats,
          availableModels: SUPPORTED_AI_MODELS,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "학습 정보 자동 업데이트 설정을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      url.pathname === "/api/admin/questions/study-info-auto-config" &&
      (request.method === "PUT" || request.method === "PATCH" || request.method === "POST")
    ) {
      try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const updatedBy = adminAuth?.sub || adminAuth?.userKey || "admin";
        let config = await updateStudyInfoAutoConfigInDb(env.DB, body, updatedBy);
        await updateAutoConfigsBundleInKv(env, ctx, { studyInfo: config }).catch(() => {});

        let immediateResult = null;
        if (body.runImmediately === true || body.runNow === true) {
          const nowMs = Date.now();
          const nowIso = new Date(nowMs).toISOString();
          const nextRunAt = config.enabled
            ? new Date(nowMs + config.intervalMinutes * 60 * 1000).toISOString()
            : null;

          try {
            const targets = await getQuestionsMissingStudyInfoFromKvOrDb(env, config.batchSize, ctx);
            if (targets.length === 0) {
              immediateResult = {
                generatedCount: 0,
                items: [],
                model: config.model,
                message: "학습 정보가 비어 있는 문제가 없습니다.",
              };
            } else {
              const genRes = await generateStudyInfoWithGemini(env.DB, env, targets, config.model, {
                ctx,
              });
              immediateResult = {
                generatedCount: genRes.generatedCount,
                items: genRes.entries,
                model: genRes.model,
              };
            }
            config = await recordStudyInfoAutoRunResultInDb(env.DB, {
              lastRunAt: nowIso,
              nextRunAt,
              lastStatus: "success",
              lastUpdatedCount: immediateResult.generatedCount,
              lastError: null,
            });
            await updateAutoConfigsBundleInKv(env, ctx, { studyInfo: config }).catch(() => {});
          } catch (runErr) {
            config = await recordStudyInfoAutoRunResultInDb(env.DB, {
              lastRunAt: nowIso,
              nextRunAt,
              lastStatus: "error",
              lastUpdatedCount: 0,
              lastError: runErr instanceof Error ? runErr.message : String(runErr),
            });
            await updateAutoConfigsBundleInKv(env, ctx, { studyInfo: config }).catch(() => {});
            throw runErr;
          }
        }

        const qRes = await getQuestionsKvWithUnsyncedDelta(env, ctx).catch(() => null);
        const stats = Array.isArray(qRes?.questions)
          ? computeStudyInfoStatsFromQuestions(qRes.questions)
          : await getStudyInfoStatsFromDb(env.DB);
        return jsonResponse({
          ok: true,
          dataSource: "db",
          cronSchedule: "* * * * *",
          config,
          stats,
          availableModels: SUPPORTED_AI_MODELS,
          ...(immediateResult ? { execution: immediateResult } : {}),
        });
      } catch (err) {
        const status = err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "학습 정보 자동 업데이트 설정을 저장하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/questions/study-info-auto-config/run-now" && request.method === "POST") {
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const cfgRes = await getAutoConfigsBundleCached(env, ctx).catch(() => null);
      let config = cfgRes?.configs?.studyInfo || (await getStudyInfoAutoConfigFromDb(env.DB));
      const nextRunAt = config.enabled
        ? new Date(nowMs + config.intervalMinutes * 60 * 1000).toISOString()
        : null;

      const body = await request.json().catch(() => ({}));
      const runModel =
        body && typeof body === "object" && body.model
          ? normalizeAiModel(body.model, config.model)
          : normalizeAiModel(config.model, DEFAULT_AI_MODEL);
      const rawBatch =
        body && typeof body === "object"
          ? (body.batchSize !== undefined ? body.batchSize : body.count)
          : undefined;
      const runBatchSize =
        rawBatch !== undefined
          ? Math.min(Math.max(Number(rawBatch) || config.batchSize, 1), 20)
          : config.batchSize;

      try {
        const targets = await getQuestionsMissingStudyInfoFromKvOrDb(env, runBatchSize, ctx);
        let result;
        if (targets.length === 0) {
          result = {
            generatedCount: 0,
            items: [],
            model: runModel || config.model,
            message: "학습 정보가 비어 있는 문제가 없습니다.",
          };
        } else {
          const genRes = await generateStudyInfoWithGemini(
            env.DB,
            env,
            targets,
            runModel || config.model,
            { ctx }
          );
          result = {
            generatedCount: genRes.generatedCount,
            items: genRes.entries,
            model: genRes.model,
          };
        }

        const savedConfig = await recordStudyInfoAutoRunResultInDb(env.DB, {
          lastRunAt: nowIso,
          nextRunAt,
          lastStatus: "success",
          lastUpdatedCount: result.generatedCount,
          lastError: null,
        });
        await updateAutoConfigsBundleInKv(env, ctx, { studyInfo: savedConfig }).catch(() => {});
        const qRes = await getQuestionsKvWithUnsyncedDelta(env, ctx).catch(() => null);
        const stats = Array.isArray(qRes?.questions)
          ? computeStudyInfoStatsFromQuestions(qRes.questions)
          : await getStudyInfoStatsFromDb(env.DB);
        config = savedConfig;

        return jsonResponse({
          ok: true,
          dataSource: targets.length === 0 ? "kv" : "db",
          config,
          stats,
          ...result,
        });
      } catch (err) {
        try {
          const errCfg = await recordStudyInfoAutoRunResultInDb(env.DB, {
            lastRunAt: nowIso,
            nextRunAt,
            lastStatus: "error",
            lastUpdatedCount: 0,
            lastError: err instanceof Error ? err.message : String(err),
          });
          await updateAutoConfigsBundleInKv(env, ctx, { studyInfo: errCfg }).catch(() => {});
        } catch {
          // ignore secondary error recording failure
        }

        const status = err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "학습 정보 자동 업데이트 즉시 실행 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/admin/glossary/auto-config" ||
        url.pathname === "/api/admin/questions/glossary-auto-config") &&
      request.method === "GET"
    ) {
      try {
        const freshParam = (
          url.searchParams.get("fresh") ??
          url.searchParams.get("bypassKv") ??
          ""
        )
          .trim()
          .toLowerCase();
        const fresh = freshParam === "true" || freshParam === "1";

        if (!fresh) {
          const [cfgRes, glossaryRes, questionsRes] = await Promise.all([
            getAutoConfigsBundleCached(env, ctx),
            getGlossaryKvWithUnsyncedDelta(env, ctx),
            getQuestionsKvWithUnsyncedDelta(env, ctx),
          ]);
          if (
            cfgRes?.configs?.glossary &&
            Array.isArray(glossaryRes.items) &&
            Array.isArray(questionsRes.questions)
          ) {
            const gStats = computeGlossaryStatsFromItems(glossaryRes.items);
            const stats = {
              totalTerms: gStats.total,
              missingCount: gStats.termOnlyCount,
              filledCount: gStats.readyCount,
              readyCount: gStats.readyCount,
              termOnlyCount: gStats.termOnlyCount,
              totalQuestions: questionsRes.questions.length,
            };
            const dataSource =
              cfgRes.source === "memory" &&
              glossaryRes.source.startsWith("kv") &&
              questionsRes.source.startsWith("kv")
                ? "kv"
                : "db";
            return jsonResponse({
              ok: true,
              dataSource,
              cronSchedule: "* * * * *",
              config: cfgRes.configs.glossary,
              stats,
              availableModels: SUPPORTED_AI_MODELS,
            });
          }
        }

        const [config, stats] = await Promise.all([
          getGlossaryAutoConfigFromDb(env.DB),
          getGlossaryAutoStatsFromDb(env.DB),
        ]);
        await updateAutoConfigsBundleInKv(env, ctx, { glossary: config }).catch(() => {});
        return jsonResponse({
          ok: true,
          dataSource: "db",
          cronSchedule: "* * * * *",
          config,
          stats,
          availableModels: SUPPORTED_AI_MODELS,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "용어 수집 자동화 설정을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/admin/glossary/auto-config" ||
        url.pathname === "/api/admin/questions/glossary-auto-config") &&
      (request.method === "PUT" || request.method === "PATCH" || request.method === "POST")
    ) {
      try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const updatedBy = adminAuth?.sub || adminAuth?.userKey || "admin";
        let config = await updateGlossaryAutoConfigInDb(env.DB, body, updatedBy);
        await updateAutoConfigsBundleInKv(env, ctx, { glossary: config }).catch(() => {});

        let immediateResult = null;
        if (body.runImmediately === true || body.runNow === true) {
          const nowMs = Date.now();
          const nowIso = new Date(nowMs).toISOString();
          const nextRunAt = config.enabled
            ? new Date(nowMs + config.intervalMinutes * 60 * 1000).toISOString()
            : null;

          try {
            immediateResult = await executeGlossaryAutoCollectionTask(env.DB, env, {
              batchSize: config.batchSize,
              model: config.model,
              extractFromQuestions: config.extractFromQuestions,
              ctx,
            });
            config = await recordGlossaryAutoRunResultInDb(env.DB, {
              lastRunAt: nowIso,
              nextRunAt,
              lastStatus: "success",
              lastExtractedCount: immediateResult.extractedCount,
              lastUpdatedCount: immediateResult.generatedCount,
              lastError: null,
            });
            await updateAutoConfigsBundleInKv(env, ctx, { glossary: config }).catch(() => {});
            if (
              Number(immediateResult.extractedCount ?? 0) > 0 ||
              Number(immediateResult.generatedCount ?? 0) > 0
            ) {
              await recordGlossaryMutationInKv(env, ctx, {
                action: "glossary_auto_collect",
                fullRefresh: true,
                syncedBy: updatedBy,
              });
            }
          } catch (runErr) {
            config = await recordGlossaryAutoRunResultInDb(env.DB, {
              lastRunAt: nowIso,
              nextRunAt,
              lastStatus: "error",
              lastExtractedCount: 0,
              lastUpdatedCount: 0,
              lastError: runErr instanceof Error ? runErr.message : String(runErr),
            });
            await updateAutoConfigsBundleInKv(env, ctx, { glossary: config }).catch(() => {});
            throw runErr;
          }
        }

        const [glossaryRes, questionsRes] = await Promise.all([
          getGlossaryKvWithUnsyncedDelta(env, ctx),
          getQuestionsKvWithUnsyncedDelta(env, ctx),
        ]);
        let stats;
        if (Array.isArray(glossaryRes?.items) && Array.isArray(questionsRes?.questions)) {
          const gStats = computeGlossaryStatsFromItems(glossaryRes.items);
          stats = {
            totalTerms: gStats.total,
            missingCount: gStats.termOnlyCount,
            filledCount: gStats.readyCount,
            readyCount: gStats.readyCount,
            termOnlyCount: gStats.termOnlyCount,
            totalQuestions: questionsRes.questions.length,
          };
        } else {
          stats = await getGlossaryAutoStatsFromDb(env.DB);
        }

        return jsonResponse({
          ok: true,
          dataSource: "db",
          cronSchedule: "* * * * *",
          config,
          stats,
          availableModels: SUPPORTED_AI_MODELS,
          ...(immediateResult ? { execution: immediateResult } : {}),
        });
      } catch (err) {
        const status = err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "용어 수집 자동화 설정을 저장하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/cache/status" && request.method === "GET") {
      try {
        const startSyncToKvEnabled = isStartSyncToKvEnabled(env);
        const { kv: availableKv, bindingName, meta } = await getCacheMetaFast(env, { forceFresh: true });
        if (!availableKv) {
          return jsonResponse({
            ok: true,
            kvBound: false,
            bindingName: null,
            synced: false,
            startSyncToKvEnabled,
            meta: null,
            keys: [
              "questions_bundle",
              "glossary_bundle",
              "cache_meta",
              "questions_deleted_log",
            ],
          });
        }

        return jsonResponse({
          ok: true,
          kvBound: true,
          bindingName,
          synced: Boolean(meta),
          startSyncToKvEnabled,
          meta,
          keys: [
            "questions_bundle",
            "glossary_bundle",
            "cache_meta",
            "questions_deleted_log",
          ],
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "KV 캐시 상태를 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/cache/sync-kv" && request.method === "POST") {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      try {
        const result = await syncAllBundlesToKv(env, {
          syncedBy: adminAuth?.sub || "admin",
          trigger: "admin_manual",
        });

        if (!result.kvBound) {
          return jsonResponse(
            {
              ok: false,
              error:
                "KV 바인딩(CACHE_KV 등)을 찾지 못해 적재되지 않았습니다. Cloudflare Worker 설정에서 KV 네임스페이스 바인딩을 확인해 주세요.",
              kvBound: false,
              bindingName: null,
              kvPutCount: 0,
            },
            503
          );
        }

        return jsonResponse({
          ...result,
          message: "KV 캐시 적재가 성공적으로 완료되었습니다.",
        });
      } catch (err) {
        console.error("[KV_CACHE] admin sync-kv failed:", err);
        return jsonResponse(
          {
            ok: false,
            error: "KV 캐시 수동 동기화 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/admin/glossary/auto-config/run-now" ||
        url.pathname === "/api/admin/questions/glossary-auto-config/run-now") &&
      request.method === "POST"
    ) {
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const cfgRes = await getAutoConfigsBundleCached(env, ctx).catch(() => null);
      let config = cfgRes?.configs?.glossary || (await getGlossaryAutoConfigFromDb(env.DB));
      const nextRunAt = config.enabled
        ? new Date(nowMs + config.intervalMinutes * 60 * 1000).toISOString()
        : null;

      const body = await request.json().catch(() => ({}));
      const runModel =
        body && typeof body === "object" && body.model
          ? normalizeAiModel(body.model, config.model)
          : normalizeAiModel(config.model, DEFAULT_AI_MODEL);
      const rawBatch =
        body && typeof body === "object"
          ? (body.batchSize !== undefined ? body.batchSize : body.count)
          : undefined;
      const runBatchSize =
        rawBatch !== undefined
          ? Math.min(Math.max(Number(rawBatch) || config.batchSize, 1), 50)
          : config.batchSize;
      const runExtractFromQuestions =
        body && typeof body === "object" && body.extractFromQuestions !== undefined
          ? body.extractFromQuestions !== false
          : config.extractFromQuestions;

      try {
        const result = await executeGlossaryAutoCollectionTask(env.DB, env, {
          batchSize: runBatchSize,
          model: runModel || config.model,
          extractFromQuestions: runExtractFromQuestions,
          ctx,
        });

        if (
          Number(result.extractedCount ?? 0) > 0 ||
          Number(result.generatedCount ?? 0) > 0
        ) {
          await recordGlossaryMutationInKv(env, ctx, {
            action: "glossary_auto_run_now",
            fullRefresh: true,
            syncedBy: adminAuth?.sub || "admin",
          });
        }

        const savedConfig = await recordGlossaryAutoRunResultInDb(env.DB, {
          lastRunAt: nowIso,
          nextRunAt,
          lastStatus: "success",
          lastExtractedCount: result.extractedCount,
          lastUpdatedCount: result.generatedCount,
          lastError: null,
        });
        await updateAutoConfigsBundleInKv(env, ctx, { glossary: savedConfig }).catch(() => {});

        const [glossaryRes, questionsRes] = await Promise.all([
          getGlossaryKvWithUnsyncedDelta(env, ctx),
          getQuestionsKvWithUnsyncedDelta(env, ctx),
        ]);
        let stats;
        if (Array.isArray(glossaryRes?.items) && Array.isArray(questionsRes?.questions)) {
          const gStats = computeGlossaryStatsFromItems(glossaryRes.items);
          stats = {
            totalTerms: gStats.total,
            missingCount: gStats.termOnlyCount,
            filledCount: gStats.readyCount,
            readyCount: gStats.readyCount,
            termOnlyCount: gStats.termOnlyCount,
            totalQuestions: questionsRes.questions.length,
          };
        } else {
          stats = await getGlossaryAutoStatsFromDb(env.DB);
        }
        config = savedConfig;

        return jsonResponse({
          ok: true,
          dataSource: "db",
          config,
          stats,
          ...result,
        });
      } catch (err) {
        try {
          const errCfg = await recordGlossaryAutoRunResultInDb(env.DB, {
            lastRunAt: nowIso,
            nextRunAt,
            lastStatus: "error",
            lastExtractedCount: 0,
            lastUpdatedCount: 0,
            lastError: err instanceof Error ? err.message : String(err),
          });
          await updateAutoConfigsBundleInKv(env, ctx, { glossary: errCfg }).catch(() => {});
        } catch {
          // ignore secondary error recording failure
        }

        const status = err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "용어 수집 자동화 즉시 실행 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          status
        );
      }
    }

    const isAnonymousCleanupConfigPath =
      url.pathname === "/api/admin/users/anonymous-cleanup-config" ||
      url.pathname === "/api/admin/anonymous-cleanup/config" ||
      url.pathname === "/api/admin/users/cleanup-anonymous/config";

    if (isAnonymousCleanupConfigPath && request.method === "GET") {
      try {
        const freshParam = (
          url.searchParams.get("fresh") ??
          url.searchParams.get("bypassKv") ??
          ""
        )
          .trim()
          .toLowerCase();
        const fresh = freshParam === "true" || freshParam === "1";

        const envEnabled = isAnonymousCleanupBatchEnabled(env);
        const serviceRoleKeyConfigured = Boolean(
          String(env?.SUPABASE_SERVICE_ROLE_KEY ?? "").trim()
        );

        if (!fresh) {
          const cfgRes = await getAutoConfigsBundleCached(env, ctx);
          if (cfgRes?.configs?.anonymousCleanup) {
            const config = cfgRes.configs.anonymousCleanup;
            return jsonResponse({
              ok: true,
              dataSource: cfgRes.source === "memory" ? "memory" : "db",
              cronSchedule: "* * * * *",
              envVarName: "IS_ANONYMOUS_CLEANUP_ENABLED",
              envEnabled,
              effectiveEnabled: Boolean(envEnabled && config.enabled),
              serviceRoleKeyConfigured,
              config,
            });
          }
        }

        const config = await getAnonymousCleanupAutoConfigFromDb(env.DB);
        await updateAutoConfigsBundleInKv(env, ctx, { anonymousCleanup: config }).catch(() => {});
        return jsonResponse({
          ok: true,
          dataSource: "db",
          cronSchedule: "* * * * *",
          envVarName: "IS_ANONYMOUS_CLEANUP_ENABLED",
          envEnabled,
          effectiveEnabled: Boolean(envEnabled && config.enabled),
          serviceRoleKeyConfigured,
          config,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "익명 사용자 정리 배치 설정을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      isAnonymousCleanupConfigPath &&
      (request.method === "PUT" || request.method === "PATCH" || request.method === "POST")
    ) {
      try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const updatedBy = adminAuth?.sub || adminAuth?.userKey || "admin";
        let config = await updateAnonymousCleanupAutoConfigInDb(env.DB, body, updatedBy);
        await updateAutoConfigsBundleInKv(env, ctx, { anonymousCleanup: config }).catch(() => {});

        let immediateResult = null;
        if (body.runImmediately === true || body.runNow === true) {
          const dryRun =
            body.dryRun === true ||
            String(body.dryRun ?? "").trim().toLowerCase() === "true";
          const nowMs = Date.now();
          const nowIso = new Date(nowMs).toISOString();
          const nextRunAt = config.enabled
            ? new Date(nowMs + config.intervalMinutes * 60 * 1000).toISOString()
            : null;

          try {
            immediateResult = await executeAnonymousUserCleanupBatch(env.DB, env, {
              inactiveDays: config.inactiveDays,
              batchSize: config.batchSize,
              dryRun,
              nowMs,
            });
            if (!dryRun) {
              config = await recordAnonymousCleanupAutoRunResultInDb(env.DB, {
                lastRunAt: nowIso,
                nextRunAt,
                lastStatus: immediateResult.failedCount > 0 && immediateResult.deletedCount === 0 ? "error" : "success",
                lastScannedCount: immediateResult.scannedUsers,
                lastDeletedCount: immediateResult.deletedCount,
                lastError:
                  immediateResult.failedCount > 0
                    ? `${immediateResult.failedCount}건 삭제 실패`
                    : null,
              });
              await updateAutoConfigsBundleInKv(env, ctx, { anonymousCleanup: config }).catch(() => {});
            }
          } catch (runErr) {
            if (!dryRun) {
              config = await recordAnonymousCleanupAutoRunResultInDb(env.DB, {
                lastRunAt: nowIso,
                nextRunAt,
                lastStatus: "error",
                lastScannedCount: 0,
                lastDeletedCount: 0,
                lastError: runErr instanceof Error ? runErr.message : String(runErr),
              });
              await updateAutoConfigsBundleInKv(env, ctx, { anonymousCleanup: config }).catch(() => {});
            }
            throw runErr;
          }
        }

        const envEnabled = isAnonymousCleanupBatchEnabled(env);
        return jsonResponse({
          ok: true,
          dataSource: "db",
          cronSchedule: "* * * * *",
          envVarName: "IS_ANONYMOUS_CLEANUP_ENABLED",
          envEnabled,
          effectiveEnabled: Boolean(envEnabled && config.enabled),
          serviceRoleKeyConfigured: Boolean(String(env?.SUPABASE_SERVICE_ROLE_KEY ?? "").trim()),
          config,
          ...(immediateResult ? { execution: immediateResult } : {}),
        });
      } catch (err) {
        const status = err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error:
              status !== 500
                ? err.message
                : "익명 사용자 정리 배치 설정을 저장하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    const isAnonymousCleanupRunPath =
      url.pathname === "/api/admin/users/anonymous-cleanup/run-now" ||
      url.pathname === "/api/admin/users/anonymous-cleanup-config/run-now" ||
      url.pathname === "/api/admin/anonymous-cleanup/run-now" ||
      url.pathname === "/api/admin/users/cleanup-anonymous";

    if (isAnonymousCleanupRunPath && request.method === "POST") {
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const cfgRes = await getAutoConfigsBundleCached(env, ctx).catch(() => null);
      let config =
        cfgRes?.configs?.anonymousCleanup || (await getAnonymousCleanupAutoConfigFromDb(env.DB));
      const nextRunAt = config.enabled
        ? new Date(nowMs + config.intervalMinutes * 60 * 1000).toISOString()
        : null;

      let body = {};
      const rawText = await request.text();
      if (rawText.trim()) {
        try {
          body = JSON.parse(rawText);
          if (!body || typeof body !== "object" || Array.isArray(body)) {
            return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
          }
        } catch {
          return jsonResponse({ ok: false, error: "유효한 JSON 본문이 아닙니다." }, 400);
        }
      }

      const rawInactiveDays =
        body.inactiveDays ??
        body.inactive_days ??
        url.searchParams.get("inactiveDays") ??
        config.inactiveDays;
      const runInactiveDays = Number(rawInactiveDays);
      if (!Number.isInteger(runInactiveDays) || runInactiveDays < 1 || runInactiveDays > 365) {
        return jsonResponse(
          { ok: false, error: "inactiveDays는 1 이상 365 이하의 정수(일 단위)여야 합니다." },
          400
        );
      }

      const rawBatchSize =
        body.batchSize ??
        body.batch_size ??
        url.searchParams.get("batchSize") ??
        config.batchSize;
      const runBatchSize = Number(rawBatchSize);
      if (!Number.isInteger(runBatchSize) || runBatchSize < 1 || runBatchSize > 200) {
        return jsonResponse(
          { ok: false, error: "batchSize는 1 이상 200 이하의 정수여야 합니다." },
          400
        );
      }

      const rawMaxPages =
        body.maxPages ?? body.max_pages ?? url.searchParams.get("maxPages") ?? 10;
      const runMaxPages = Number(rawMaxPages);
      if (!Number.isInteger(runMaxPages) || runMaxPages < 1 || runMaxPages > 50) {
        return jsonResponse(
          { ok: false, error: "maxPages는 1 이상 50 이하의 정수여야 합니다." },
          400
        );
      }

      const dryRunRaw =
        body.dryRun ?? body.dry_run ?? url.searchParams.get("dryRun") ?? false;
      const dryRun =
        dryRunRaw === true ||
        String(dryRunRaw).trim().toLowerCase() === "true" ||
        String(dryRunRaw).trim() === "1";

      try {
        const result = await executeAnonymousUserCleanupBatch(env.DB, env, {
          inactiveDays: runInactiveDays,
          batchSize: runBatchSize,
          maxPages: runMaxPages,
          dryRun,
          nowMs,
        });

        if (!dryRun) {
          config = await recordAnonymousCleanupAutoRunResultInDb(env.DB, {
            lastRunAt: nowIso,
            nextRunAt,
            lastStatus:
              result.failedCount > 0 && result.deletedCount === 0 ? "error" : "success",
            lastScannedCount: result.scannedUsers,
            lastDeletedCount: result.deletedCount,
            lastError:
              result.failedCount > 0 ? `${result.failedCount}건 삭제 실패` : null,
          });
          await updateAutoConfigsBundleInKv(env, ctx, { anonymousCleanup: config }).catch(() => {});
        }

        const envEnabled = isAnonymousCleanupBatchEnabled(env);
        return jsonResponse({
          ...result,
          dataSource: "db",
          envVarName: "IS_ANONYMOUS_CLEANUP_ENABLED",
          envEnabled,
          effectiveEnabled: Boolean(envEnabled && config.enabled),
          config,
          message: dryRun
            ? `정리 대상 익명 사용자 ${result.targetCount}명을 사전 조회했습니다. (dryRun=true, 실제 삭제 없음)`
            : `최근 이용시간 ${runInactiveDays}일 이상 지난 익명 사용자 ${result.deletedCount}명을 정리했습니다.`,
        });
      } catch (err) {
        if (!dryRun) {
          const errCfg = await recordAnonymousCleanupAutoRunResultInDb(env.DB, {
            lastRunAt: nowIso,
            nextRunAt,
            lastStatus: "error",
            lastScannedCount: 0,
            lastDeletedCount: 0,
            lastError: err instanceof Error ? err.message : String(err),
          }).catch(() => null);
          if (errCfg) {
            await updateAutoConfigsBundleInKv(env, ctx, { anonymousCleanup: errCfg }).catch(() => {});
          }
        }

        const status = err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error:
              status !== 500
                ? err.message
                : "익명 사용자 정리 수동 실행 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/questions/ai-generate" && request.method === "POST") {
      try {
        let body = {};
        const rawText = await request.text();
        if (rawText.trim()) {
          body = JSON.parse(rawText);
        }

        const count = Math.min(Math.max(Number(body.count ?? 5) || 5, 1), 10);
        const optionalTopic = String(body.topic ?? "").trim();
        const optionalLevel = String(body.level ?? "").trim();
        const requestedCategoryRaw = body.category;
        let category = "essential";
        if (
          requestedCategoryRaw !== undefined &&
          requestedCategoryRaw !== null &&
          String(requestedCategoryRaw).trim() !== ""
        ) {
          const normalized = normalizeCategoryValue(requestedCategoryRaw);
          if (normalized !== "essential" && normalized !== "practice" && normalized !== "anyone") {
            return jsonResponse(
              {
                ok: false,
                error:
                  "category는 essential(일일 문제), practice(연습 문제) 또는 anyone(누구나 문제) 이어야 합니다.",
              },
              400
            );
          }
          category = normalized;
        }

        const requestedModel = normalizeAiModel(body?.model, DEFAULT_AI_MODEL);

        const result = await generateAndInsertAiQuestions(env.DB, env, {
          count,
          optionalTopic,
          optionalLevel,
          category,
          model: requestedModel,
          defaultAuthorKey: adminAuth?.sub ? `ai-admin-${adminAuth.sub}` : "ai-admin",
          request,
          auth: adminAuth,
          ctx,
        });

        return jsonResponse(
          {
            ok: true,
            dataSource: "db",
            ...result,
          },
          201
        );
      } catch (err) {
        const status = err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "AI 문제 자동 생성 및 등록 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
            ...(err && typeof err === "object" && err.raw ? { raw: err.raw } : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/questions/generate-study-info" && request.method === "POST") {
      try {
        const body = await request.json().catch(() => ({}));
        const limit = Math.min(Math.max(Number(body?.limit ?? 10) || 10, 1), 20);
        const force = Boolean(body?.force === true);
        const fresh = Boolean(
          body?.fresh === true ||
            url.searchParams.get("fresh") === "true" ||
            url.searchParams.get("bypassKv") === "true"
        );
        const requestedModel = body?.model ? normalizeAiModel(body.model, DEFAULT_AI_MODEL) : null;

        let targets = [];
        let targetSource = "db";
        if (Array.isArray(body?.questionIds) && body.questionIds.length > 0) {
          const uniqueIds = [...new Set(body.questionIds.map((id) => String(id ?? "").trim()).filter(Boolean))].slice(0, 20);
          let bundleMap = null;
          if (!fresh) {
            const bundleRes = await getQuestionsKvWithUnsyncedDelta(env, ctx);
            if (Array.isArray(bundleRes?.questions)) {
              bundleMap = new Map(bundleRes.questions.map((q) => [String(q.id), q]));
              if (bundleRes.source?.startsWith("kv")) targetSource = "kv";
            }
          }
          const fetched = await Promise.all(
            uniqueIds.map((id) => {
              const kvHit = bundleMap?.get(id);
              return kvHit ? Promise.resolve(kvHit) : getQuestionByIdFromDb(env.DB, id);
            })
          );
          targets = fetched.filter((q) => q && (force || !String(q.studyInfo ?? "").trim()));
        } else {
          if (!fresh) {
            targetSource = "kv";
          }
          targets = await getQuestionsMissingStudyInfoFromKvOrDb(env, limit, ctx, { fresh });
        }

        if (targets.length === 0) {
          return jsonResponse({
            ok: true,
            dataSource: targetSource,
            generatedCount: 0,
            items: [],
            message: "학습 정보가 비어 있는 문제가 없습니다.",
          });
        }

        const result = await generateStudyInfoWithGemini(env.DB, env, targets, requestedModel, {
          ctx,
        });
        return jsonResponse({
          ok: true,
          dataSource: "db",
          model: result.model,
          generatedCount: result.generatedCount,
          items: result.entries,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "학습 정보 일괄 생성 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/questions" && request.method === "GET") {
      const parsed = parseQuestionsQuery(url);
      if (parsed.error) {
        return jsonResponse({ ok: false, error: parsed.error }, 400);
      }
      const statsParsed = parseStatsQuery(url);
      if (statsParsed.error) {
        return jsonResponse({ ok: false, error: statsParsed.error }, 400);
      }
      try {
        const categoryMeta = parsed.categoryFilter
          ? {
              category: parsed.categoryFilter,
              categoryLabel: getCategoryLabel(parsed.categoryFilter),
            }
          : {};
        const filterMeta = Object.keys(parsed.filters).length > 0 ? { filters: parsed.filters } : {};
        const freshParam = (
          url.searchParams.get("fresh") ??
          url.searchParams.get("bypassKv") ??
          ""
        )
          .trim()
          .toLowerCase();
        const forceDbRead = freshParam === "true" || freshParam === "1";

        if (statsParsed.includeStats) {
          let questions = null;
          let summary = null;
          let dataSource = "db";

          if (!forceDbRead) {
            const bundleRes = await getKvQuestionsBundleCached(env, ctx);
            if (Array.isArray(bundleRes.questions)) {
              const filtered = filterAndSortQuestionsInMemory(bundleRes.questions, {
                category: parsed.categoryFilter,
                search: parsed.search,
                topic: parsed.topic,
                level: parsed.level,
                authorKey: parsed.authorKey,
                sort: parsed.sort,
              });
              const aggregateRows = await getSubmissionAggregatesFromDb(env.DB, {
                source: statsParsed.source,
              });
              const applied = applyStatsToQuestions(filtered, aggregateRows);
              questions = applied.questions;
              summary = applied.summary;
              dataSource = bundleRes.source.startsWith("kv") ? "kv" : "db";
            }
          }

          if (!questions) {
            const res = await getQuestionsWithStatsFromDb(env.DB, {
              category: parsed.categoryFilter,
              source: statsParsed.source,
              search: parsed.search,
              topic: parsed.topic,
              level: parsed.level,
              authorKey: parsed.authorKey,
              sort: parsed.sort,
            });
            questions = res.questions;
            summary = res.summary;
            primeQuestionCommentFlagsCache(env.DB, questions);
          }

          const payload = buildQuestionsResponse(
            questions,
            dataSource,
            parsed.dayNum,
            parsed.limitNum
          );
          payload.questions = await attachQuestionCommentFlags(env, payload.questions);
          return jsonResponse({
            ...payload,
            ...categoryMeta,
            ...filterMeta,
            source: statsParsed.source ?? "all",
            summary,
          });
        }

        let dbQuestions = null;
        let dataSource = "db";
        if (!forceDbRead) {
          const bundleRes = await getKvQuestionsBundleCached(env, ctx);
          if (Array.isArray(bundleRes.questions)) {
            dbQuestions = filterAndSortQuestionsInMemory(bundleRes.questions, {
              category: parsed.categoryFilter,
              search: parsed.search,
              topic: parsed.topic,
              level: parsed.level,
              authorKey: parsed.authorKey,
              sort: parsed.sort,
            });
            dataSource = bundleRes.source.startsWith("kv") ? "kv" : "db";
          }
        }
        if (!dbQuestions) {
          dbQuestions = await getQuestionsFromDb(env.DB, {
            category: parsed.categoryFilter,
            search: parsed.search,
            topic: parsed.topic,
            level: parsed.level,
            authorKey: parsed.authorKey,
            sort: parsed.sort,
          });
          primeQuestionCommentFlagsCache(env.DB, dbQuestions);
        }
        const payload = buildQuestionsResponse(
          dbQuestions,
          dataSource,
          parsed.dayNum,
          parsed.limitNum
        );
        payload.questions = await attachQuestionCommentFlags(env, payload.questions);
        return jsonResponse({
          ...payload,
          ...categoryMeta,
          ...filterMeta,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "관리자 문항 목록을 검색하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/questions" && request.method === "POST") {
      try {
        const body = await request.json();
        const validated = validateCreateQuestionBody(
          body,
          { defaultAuthorKey: adminAuth?.sub || "admin" },
          request,
          adminAuth
        );
        if (validated.error) {
          return jsonResponse({ ok: false, error: validated.error }, 400);
        }

        const existingGlossarySet = await getExistingGlossaryNormalizedSetFromKv(env, ctx);
        const created = await insertQuestionToDb(env.DB, validated.data, {
          existingGlossaryNormalizedSet: existingGlossarySet,
        });
        if (created?.question?.id) {
          setQuestionCommentFlagCacheEntry(env.DB, created.question.id, false);
        }
        await recordQuestionsMutationInKv(env, ctx, {
          action: "create",
          upsertedQuestions: [created.question],
          totalCount: created.total,
          syncedBy: adminAuth?.sub || "admin",
        });
        if (Number(created.newlyRegisteredTermsCount ?? 0) > 0) {
          await recordGlossaryMutationInKv(env, ctx, {
            action: "question_glossary_extract",
            fullRefresh: true,
            syncedBy: adminAuth?.sub || "admin",
          });
        }
        return jsonResponse(
          {
            ok: true,
            dataSource: "db",
            total: created.total,
            registeredGlossaryTerms: created.registeredTerms || [],
            newlyRegisteredGlossaryCount: created.newlyRegisteredTermsCount || 0,
            question: created.question,
          },
          201
        );
      } catch (err) {
        const status = err && typeof err === "object" && err.status === 409 ? 409 : 500;
        return jsonResponse(
          {
            ok: false,
            error:
              status === 409
                ? err.message
                : "문제를 DB에 저장하는 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/questions/reset" && request.method === "POST") {
      try {
        let body = {};
        const rawText = await request.text();
        if (rawText.trim()) {
          body = JSON.parse(rawText);
          if (!body || typeof body !== "object" || Array.isArray(body)) {
            return jsonResponse(
              { ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." },
              400
            );
          }
        }
        const seedQuestions = Array.isArray(body.questions) ? body.questions : [];
        const reseed = body.reseed === true && seedQuestions.length > 0;
        const result = await resetQuestionsInDb(env.DB, seedQuestions, { reseed });
        invalidateQuestionCommentCache();
        await recordQuestionsMutationInKv(env, ctx, {
          action: "reset",
          fullRefresh: true,
          syncedBy: adminAuth?.sub || "admin",
        });

        return jsonResponse({
          ok: true,
          dataSource: "db",
          ...result,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "DB 문항 전체 초기화 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/questions/shuffle-answers" && request.method === "POST") {
      try {
        let body = {};
        const rawText = await request.text();
        if (rawText.trim()) {
          body = JSON.parse(rawText);
          if (!body || typeof body !== "object" || Array.isArray(body)) {
            return jsonResponse(
              { ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." },
              400
            );
          }
        }

        const onlyAnswerZero = body.onlyAnswerZero !== false;
        const excludeZero = body.excludeZero !== false;
        let maxNo = null;
        if (body.maxNo !== undefined && body.maxNo !== null && String(body.maxNo).trim() !== "") {
          const parsedMaxNo = Number(body.maxNo);
          if (!Number.isInteger(parsedMaxNo) || parsedMaxNo < 1) {
            return jsonResponse({ ok: false, error: "maxNo는 1 이상의 정수여야 합니다." }, 400);
          }
          maxNo = parsedMaxNo;
        }

        const result = await shuffleQuestionsAnswersInDb(env.DB, {
          onlyAnswerZero,
          excludeZero,
          maxNo,
        });
        await recordQuestionsMutationInKv(env, ctx, {
          action: "shuffle_answers",
          fullRefresh: true,
          syncedBy: adminAuth?.sub || "admin",
        });

        return jsonResponse({
          ok: true,
          dataSource: "db",
          onlyAnswerZero,
          excludeZero,
          ...(maxNo !== null ? { maxNo } : {}),
          ...result,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "문항 보기·정답 재배치 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    const adminQuestionMatch = url.pathname.match(/^\/api\/admin\/questions\/([^/]+)$/);
    if (adminQuestionMatch && (request.method === "PATCH" || request.method === "PUT" || request.method === "DELETE")) {
      const targetId = decodeURIComponent(adminQuestionMatch[1]).trim();
      if (!targetId) {
        return jsonResponse({ ok: false, error: "문항 ID가 필요합니다." }, 400);
      }
      try {
        if (request.method === "DELETE") {
          const deleted = await deleteQuestionFromDb(env.DB, targetId);
          invalidateQuestionCommentCache(targetId);
          await recordQuestionsMutationInKv(env, ctx, {
            action: "delete",
            deletedIds: [targetId],
            totalCount: deleted.total,
            syncedBy: adminAuth?.sub || "admin",
          });
          return jsonResponse({
            ok: true,
            dataSource: "db",
            ...deleted,
          });
        }

        const body = await request.json();
        const validated = validateUpdateQuestionBody(body);
        if (validated.error) {
          return jsonResponse({ ok: false, error: validated.error }, 400);
        }

        const existingGlossarySet = await getExistingGlossaryNormalizedSetFromKv(env, ctx);
        let newlyRegisteredGlossaryCount = 0;
        const updated = await updateQuestionInDb(env.DB, targetId, validated.data, {
          existingGlossaryNormalizedSet: existingGlossarySet,
          onGlossaryInserted: (reg) => {
            newlyRegisteredGlossaryCount += Number(reg?.insertedCount ?? 0);
          },
        });
        if (updated?.id) {
          setQuestionCommentFlagCacheEntry(env.DB, updated.id, Boolean(updated.isComment));
        }
        await recordQuestionsMutationInKv(env, ctx, {
          action: "update",
          upsertedQuestions: [updated],
          syncedBy: adminAuth?.sub || "admin",
        });
        if (newlyRegisteredGlossaryCount > 0) {
          await recordGlossaryMutationInKv(env, ctx, {
            action: "question_glossary_extract",
            fullRefresh: true,
            syncedBy: adminAuth?.sub || "admin",
          });
        }
        const extractedTerms = extractGlossaryTermsFromQuestion({
          ...updated,
          terms: validated.data.terms,
        }).map((t) => t.term);
        return jsonResponse({
          ok: true,
          dataSource: "db",
          registeredGlossaryTerms: extractedTerms,
          question: updated,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error:
              status !== 500
                ? err.message
                : "문항을 처리하는 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    const adminAppVersionMatch = url.pathname.match(/^\/api\/admin\/(?:app-version|version)\/(\d+)$/);
    if (
      adminAppVersionMatch &&
      (request.method === "DELETE" || request.method === "PUT" || request.method === "PATCH")
    ) {
      const versionId = parseInt(adminAppVersionMatch[1], 10);
      try {
        if (request.method === "DELETE") {
          const result = await deleteAppVersionFromDb(env.DB, versionId);
          const current = await getLatestAppVersionFromDb(env.DB);
          return jsonResponse({
            ok: true,
            message: "버전이 성공적으로 삭제되었습니다.",
            ...result,
            current,
          });
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }
        const updatedBy = adminAuth?.sub || adminAuth?.userKey || "admin";
        const updated = await updateAppVersionInDb(env.DB, versionId, body, updatedBy);
        const current = await getLatestAppVersionFromDb(env.DB);

        return jsonResponse({
          ok: true,
          message: "웹앱 버전이 성공적으로 수정되었습니다.",
          version: updated,
          current,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "웹앱 버전을 처리하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/admin/app-version" ||
        url.pathname === "/api/admin/version" ||
        url.pathname === "/api/admin/app/version") &&
      request.method === "GET"
    ) {
      try {
        const limit = Math.min(
          100,
          Math.max(1, parseInt(url.searchParams.get("limit") || "20", 10) || 20)
        );
        const offset = Math.max(0, parseInt(url.searchParams.get("offset") || "0", 10) || 0);

        const [current, listResult] = await Promise.all([
          getLatestAppVersionFromDb(env.DB),
          listAppVersionsFromDb(env.DB, { limit, offset }),
        ]);

        return jsonResponse({
          ok: true,
          apiVersion: API_VERSION,
          current,
          total: listResult.total,
          versions: listResult.versions,
          limit: listResult.limit,
          offset: listResult.offset,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "버전 목록을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/admin/app-version" ||
        url.pathname === "/api/admin/version" ||
        url.pathname === "/api/admin/app/version") &&
      request.method === "POST"
    ) {
      try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const createdBy = adminAuth?.sub || adminAuth?.userKey || "admin";
        const registered = await registerAppVersionInDb(env.DB, body, createdBy);
        const current = await getLatestAppVersionFromDb(env.DB);

        return jsonResponse({
          ok: true,
          message: "웹앱 버전이 성공적으로 등록되었습니다.",
          version: registered,
          current,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "웹앱 버전을 등록하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/admin/app-version" ||
        url.pathname === "/api/admin/version" ||
        url.pathname === "/api/admin/app/version") &&
      (request.method === "PUT" || request.method === "PATCH")
    ) {
      try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const updatedBy = adminAuth?.sub || adminAuth?.userKey || "admin";
        const targetId = body.id || body.versionId || null;
        const updated = await updateAppVersionInDb(env.DB, targetId, body, updatedBy);
        const current = await getLatestAppVersionFromDb(env.DB);

        return jsonResponse({
          ok: true,
          message: "웹앱 버전이 성공적으로 수정되었습니다.",
          version: updated,
          current,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "웹앱 버전을 수정하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/play-testers/status" && request.method === "GET") {
      try {
        const status = getPlayTestersConfigStatus(env);
        return jsonResponse({
          ok: true,
          ...status,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "Play 테스터 연동 상태를 확인하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/play-testers" && request.method === "GET") {
      try {
        const groupEmailRaw = url.searchParams.get("groupEmail") || url.searchParams.get("group_email") || "";
        const targetGroup = groupEmailRaw ? normalizeTesterEmail(groupEmailRaw) : null;
        if (groupEmailRaw && !targetGroup) {
          return jsonResponse({ ok: false, error: "유효한 groupEmail 형식이 아닙니다." }, 400);
        }
        const statusFilter = (url.searchParams.get("status") ?? "").trim() || null;
        const limit = Math.min(200, Math.max(1, parseInt(url.searchParams.get("limit") || "100", 10) || 100));
        const offset = Math.max(0, parseInt(url.searchParams.get("offset") || "0", 10) || 0);
        const includeLive = ["true", "1", "yes"].includes(
          String(url.searchParams.get("live") ?? "").trim().toLowerCase()
        );

        const dbResult = await listPlayTesterRegistrationsFromDb(env.DB, {
          groupEmail: targetGroup,
          status: statusFilter,
          limit,
          offset,
        });

        let liveGroup = null;
        let liveError = null;
        if (includeLive) {
          try {
            liveGroup = await listGoogleGroupMembers(env, {
              groupEmail: targetGroup || undefined,
            });
          } catch (err) {
            liveError = err instanceof Error ? err.message : String(err);
          }
        }

        return jsonResponse({
          ok: true,
          config: getPlayTestersConfigStatus(env),
          ...dbResult,
          ...(includeLive ? { liveGroup, ...(liveError ? { liveError } : {}) } : {}),
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "Play 테스터 목록을 조회하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/play-testers" && request.method === "POST") {
      try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const rawList = Array.isArray(body.emails)
          ? body.emails
          : body.email
            ? [body.email]
            : [];
        if (rawList.length === 0) {
          return jsonResponse(
            { ok: false, error: "등록할 테스터 이메일(email 또는 emails 배열)을 입력해 주세요." },
            400
          );
        }
        if (rawList.length > 50) {
          return jsonResponse(
            { ok: false, error: "한 번에 최대 50개의 이메일만 등록할 수 있습니다." },
            400
          );
        }

        const normalizedEmails = [];
        for (const item of rawList) {
          const email = normalizeTesterEmail(item);
          if (!email) {
            return jsonResponse(
              { ok: false, error: `유효하지 않은 이메일 형식입니다: ${String(item ?? "")}` },
              400
            );
          }
          if (!normalizedEmails.includes(email)) {
            normalizedEmails.push(email);
          }
        }

        const rawGroup = body.groupEmail ?? body.group_email ?? null;
        if (rawGroup !== null && rawGroup !== undefined && String(rawGroup).trim() !== "" && !normalizeTesterEmail(rawGroup)) {
          return jsonResponse({ ok: false, error: "유효한 groupEmail 형식이 아닙니다." }, 400);
        }

        const requestedBy = adminAuth?.sub || adminAuth?.userKey || "admin";
        const role = String(body.role ?? "MEMBER").trim().toUpperCase();
        const adminEmail = body.adminEmail ?? body.admin_email ?? null;

        const results = [];
        for (const email of normalizedEmails) {
          const addRes = await addMemberToGoogleGroup(env, {
            email,
            groupEmail: rawGroup ? String(rawGroup).trim() : null,
            role,
            adminEmail,
          });
          await upsertPlayTesterRegistrationInDb(env.DB, {
            email: addRes.email,
            groupEmail: addRes.groupEmail,
            role: addRes.role || role,
            status: addRes.ok ? addRes.status : "failed",
            provider: addRes.provider || "admin_sdk",
            errorMessage: addRes.ok ? null : addRes.error,
            requestedBy,
          }).catch(() => null);
          results.push(addRes);
        }

        const successCount = results.filter((r) => r.ok).length;
        const failedResults = results.filter((r) => !r.ok);
        const failedCount = failedResults.length;

        const httpStatus =
          failedCount === 0
            ? 200
            : successCount > 0
              ? 207
              : failedResults[0]?.httpStatus >= 400 && failedResults[0]?.httpStatus < 500
                ? failedResults[0].httpStatus
                : 502;

        return jsonResponse(
          {
            ok: failedCount === 0,
            totalCount: results.length,
            successCount,
            failedCount,
            ...(failedCount > 0 ? { error: failedResults[0]?.error } : {}),
            results,
          },
          httpStatus
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "Play 테스터 이메일 추가 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/play-testers" && request.method === "DELETE") {
      try {
        const body = await request.json().catch(() => null);
        const rawEmail = body?.email ?? url.searchParams.get("email") ?? "";
        const cleanEmail = normalizeTesterEmail(rawEmail);
        if (!cleanEmail) {
          return jsonResponse({ ok: false, error: "삭제할 유효한 테스터 이메일(email)이 필요합니다." }, 400);
        }

        const rawGroup = body?.groupEmail ?? body?.group_email ?? url.searchParams.get("groupEmail") ?? null;
        if (rawGroup !== null && rawGroup !== undefined && String(rawGroup).trim() !== "" && !normalizeTesterEmail(rawGroup)) {
          return jsonResponse({ ok: false, error: "유효한 groupEmail 형식이 아닙니다." }, 400);
        }

        const requestedBy = adminAuth?.sub || adminAuth?.userKey || "admin";
        const removeRes = await removeMemberFromGoogleGroup(env, {
          email: cleanEmail,
          groupEmail: rawGroup ? String(rawGroup).trim() : null,
          adminEmail: body?.adminEmail ?? body?.admin_email ?? null,
        });

        await upsertPlayTesterRegistrationInDb(env.DB, {
          email: removeRes.email,
          groupEmail: removeRes.groupEmail,
          status: removeRes.ok ? "removed" : "remove_failed",
          errorMessage: removeRes.ok ? null : removeRes.error,
          requestedBy,
        }).catch(() => null);

        if (!removeRes.ok) {
          const status =
            removeRes.httpStatus >= 400 && removeRes.httpStatus < 500 ? removeRes.httpStatus : 502;
          return jsonResponse(removeRes, status);
        }

        return jsonResponse(removeRes);
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "Play 테스터 제거 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/play-testers/track-groups" && request.method === "GET") {
      try {
        const packageName = url.searchParams.get("packageName") || url.searchParams.get("package_name") || null;
        const track = url.searchParams.get("track") || null;
        const result = await getPlayTrackTesterGroups(env, { packageName, track });
        return jsonResponse({ ok: true, ...result });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "Play Console 트랙 그룹을 조회하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (
      url.pathname === "/api/admin/play-testers/track-groups" &&
      (request.method === "PUT" || request.method === "PATCH")
    ) {
      try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }
        const result = await updatePlayTrackTesterGroups(env, {
          packageName: body.packageName ?? body.package_name ?? null,
          track: body.track ?? null,
          googleGroups: body.googleGroups ?? body.google_groups ?? body.groupEmail ?? body.group_email,
          mode: body.mode === "replace" ? "replace" : "merge",
        });
        return jsonResponse({ ok: true, ...result });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "Play Console 트랙 그룹을 업데이트하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/iap/status" && request.method === "GET") {
      try {
        const status = await getIapConfigStatus(env);
        return jsonResponse({
          ok: true,
          ...status,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "인앱결제 연동 상태를 확인하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/iap/products" && request.method === "GET") {
      try {
        const sourceParam = String(url.searchParams.get("source") || "memory").trim().toLowerCase();
        const includeInactive = url.searchParams.get("includeInactive") !== "false";
        const includeRaw = url.searchParams.get("includeRaw") === "true";
        const rawType = String(url.searchParams.get("type") || "").trim().toLowerCase();
        const productType = rawType === "inapp" || rawType === "subscription" ? rawType : null;

        let items = [];
        let actualSource = sourceParam === "db" ? "db" : "memory";
        if (actualSource === "db") {
          items = await listIapProductsFromDb(env.DB, {
            activeOnly: !includeInactive,
            productType,
          });
        } else {
          if (!isIapMemoryCacheLoaded()) {
            await initializeIapProductsCache(env);
          }
          items = getIapMemoryCache({ activeOnly: !includeInactive, productType }) || [];
        }

        const products = items
          .map((item) => formatAdminIapProduct(item, { includeRaw }))
          .filter(Boolean);

        return jsonResponse(
          {
            ok: true,
            source: actualSource,
            syncedAt: getIapLastSyncedAt(),
            count: products.length,
            products,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "인앱결제 상품 목록(관리자)을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/iap/sync" && request.method === "POST") {
      try {
        const body = await request.json().catch(() => ({}));
        const safeBody = body && typeof body === "object" && !Array.isArray(body) ? body : {};
        const packageName = safeBody.packageName ?? safeBody.package_name ?? null;
        const markMissingInactive = safeBody.markMissingInactive !== false;
        const overwriteExistingRules = safeBody.overwriteExistingRules === true;
        const includeRaw = safeBody.includeRaw === true;

        const result = await syncIapProductsFromGoogle(env, {
          packageName,
          syncedBy: adminAuth?.sub || "admin",
          markMissingInactive,
          overwriteExistingRules,
        });

        return jsonResponse(
          {
            ok: true,
            packageName: result.packageName,
            syncedCount: result.syncedCount,
            savedToDbCount: result.savedToDbCount,
            inactivatedCount: result.inactivatedCount,
            autoRegisteredRulesCount: result.autoRegisteredRulesCount,
            autoUpdatedRulesCount: result.autoUpdatedRulesCount,
            autoRules: result.autoRules,
            sources: result.sources,
            warnings: result.warnings,
            syncedAt: result.syncedAt,
            products: result.products
              .map((item) => formatAdminIapProduct(item, { includeRaw }))
              .filter(Boolean),
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "Google Play 인앱결제 상품 동기화 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/admin/iap/cache/reload" && request.method === "POST") {
      try {
        const result = await reloadIapMemoryCacheFromDb(env);
        return jsonResponse(
          {
            ok: true,
            source: "db",
            reloadedCount: result.count,
            syncedAt: result.syncedAt,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "DB에서 인앱결제 메모리 캐시를 재로드하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/iap/rules" && request.method === "GET") {
      try {
        const [rules, products] = await Promise.all([
          listIapProductRulesFromDb(env.DB),
          listIapProductsFromDb(env.DB, { activeOnly: false }).catch(() => []),
        ]);
        const catalogIndex = buildIapCatalogKeyIndex(products);
        const hasCatalog = products.length > 0;
        const enrichedRules = rules.map((rule) => {
          const match = hasCatalog
            ? catalogIndex.get(rule.sku) ||
              catalogIndex.get(rule.sku.replace(/-/g, "_")) ||
              catalogIndex.get(rule.sku.replace(/_/g, "-")) ||
              null
            : null;
          return {
            ...rule,
            existsInCatalog: hasCatalog ? Boolean(match) : null,
            catalogStatus: hasCatalog ? (match ? match.catalogStatus : "missing") : "unknown",
            matchedProductSku: match ? match.matchedProductSku : null,
            matchedBy: match ? match.matchedBy : null,
          };
        });
        const unknownSkus = hasCatalog
          ? enrichedRules.filter((r) => !r.existsInCatalog).map((r) => r.sku)
          : [];
        return jsonResponse(
          {
            ok: true,
            count: enrichedRules.length,
            catalogSynced: hasCatalog,
            unknownCount: unknownSkus.length,
            unknownSkus,
            rules: enrichedRules,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "상품 지급 규칙 목록을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/iap/purchases/unconsumed" && request.method === "GET") {
      try {
        const userKey = String(url.searchParams.get("userKey") ?? url.searchParams.get("user_key") ?? "").trim() || null;
        const rawQuotaKey = url.searchParams.get("quotaKey") ?? url.searchParams.get("quota_key") ?? "";
        const quotaKey = rawQuotaKey ? normalizeQuotaKey(rawQuotaKey) : null;
        if (rawQuotaKey && !quotaKey) {
          return jsonResponse(
            { ok: false, error: "quotaKey 형식이 올바르지 않습니다. (영문/숫자/._:- 1~64자)" },
            400
          );
        }
        const rawProductType = String(
          url.searchParams.get("productType") ?? url.searchParams.get("product_type") ?? "inapp"
        )
          .trim()
          .toLowerCase();
        const productType =
          rawProductType === "subscription" || rawProductType === "all" ? rawProductType : "inapp";
        const includeConsumed = url.searchParams.get("includeConsumed") === "true";
        const includePendingGrant = url.searchParams.get("includePendingGrant") !== "false";
        const includeToken = url.searchParams.get("includeToken") === "true";
        const refreshPlay = url.searchParams.get("refreshPlay") === "true";
        const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "50", 10) || 50));

        const initialList = await listUnconsumedPurchasesFromDb(env.DB, {
          userKey,
          quotaKey,
          productType,
          includeConsumed,
          includePendingGrant,
          includePurchaseToken: true,
          limit,
        });

        let refreshedPlayCount = 0;
        const playWarnings = [];
        let finalList = initialList;

        if (refreshPlay && initialList.rawRows.length > 0) {
          const targets = initialList.rawRows.slice(0, 20);
          for (const row of targets) {
            const tok = row?.purchase_token ? String(row.purchase_token).trim() : "";
            if (!tok) continue;
            try {
              const verified = await verifyGooglePlayPurchase(env, {
                sku: row.sku || null,
                productType: row.product_type === "subscription" ? "subscription" : "inapp",
                purchaseToken: tok,
                requireCompleted: false,
              });
              const consumption = normalizeConsumptionState(verified.consumptionState);
              const acknowledgement = normalizeAcknowledgementState(verified.acknowledgementState);
              const nowIso = new Date().toISOString();
              const isCanceledRefresh = isPurchaseCanceled(verified.purchaseState);
              const isPendingRefresh = isPurchasePending(verified.purchaseState);
              const grantLogId =
                row.__grantLogId ?? (row.__recordType === "quota_log" ? Number(row.id) : null);

              if (grantLogId) {
                await updatePurchaseLogMetaInDb(env.DB, grantLogId, {
                  purchaseState: verified.purchaseState ?? null,
                  consumptionState: verified.consumptionState ?? null,
                  acknowledgementState: verified.acknowledgementState ?? null,
                  testPurchase: Boolean(verified.testPurchase),
                  playCheckedAt: nowIso,
                  ...(consumption.isConsumed ? { consumedAt: nowIso } : {}),
                  ...(acknowledgement.isAcknowledged ? { acknowledgedAt: nowIso } : {}),
                  ...(consumption.isConsumed && acknowledgement.isAcknowledged
                    ? { playFinalizeStatus: "already_done", playFinalizeError: null }
                    : {}),
                }).catch(() => null);
              }
              await upsertIapPurchaseInDb(env.DB, {
                userKey: row.user_key,
                purchaseToken: tok,
                sku: verified.sku || row.sku || null,
                productType: verified.productType || row.product_type || "inapp",
                orderId: verified.orderId || row.order_id || null,
                purchaseOptionId: verified.purchaseOptionId || row.purchase_option_id || null,
                basePlanId: verified.basePlanId || row.base_plan_id || null,
                offerId: verified.offerId || row.offer_id || null,
                quantity: verified.quantity || row.quantity || 1,
                purchaseState: verified.purchaseState ?? "PURCHASED",
                consumptionState: verified.consumptionState ?? null,
                acknowledgementState: verified.acknowledgementState ?? null,
                isCompleted: Boolean(verified.isCompleted),
                status: isCanceledRefresh
                  ? "canceled"
                  : isPendingRefresh
                    ? "pending_payment"
                    : grantLogId || (consumption.isConsumed && acknowledgement.isAcknowledged)
                      ? "completed"
                      : "pending_grant",
                source: row.source || "admin_unconsumed_refresh",
                meta: {
                  testPurchase: Boolean(verified.testPurchase),
                },
              }).catch(() => null);
              refreshedPlayCount += 1;
            } catch (err) {
              playWarnings.push({
                logId: row.__recordType === "pending_grant" ? -Number(row.id ?? 0) : Number(row.id ?? 0),
                sku: row.sku || null,
                purchaseTokenMasked: maskPurchaseToken(tok),
                error: err instanceof Error ? err.message : String(err),
              });
            }
          }

          finalList = await listUnconsumedPurchasesFromDb(env.DB, {
            userKey,
            quotaKey,
            productType,
            includeConsumed,
            includePendingGrant,
            includePurchaseToken: true,
            limit,
          });
        }

        const sanitizedPurchases = finalList.purchases.map((item) => {
          if (includeToken) return item;
          const { purchaseToken: _omitted, ...rest } = item;
          return rest;
        });

        return jsonResponse(
          {
            ok: true,
            filter: { userKey, quotaKey, productType, includeConsumed, includePendingGrant, includeToken, refreshPlay, limit },
            refreshedPlayCount,
            ...(refreshPlay && playWarnings.length > 0 ? { playWarnings } : {}),
            hasMore: finalList.hasMore,
            summary: finalList.summary,
            purchases: sanitizedPurchases,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "미소비 결제 내역을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/iap/purchases/consume" && request.method === "POST") {
      try {
        const body = await request.json().catch(() => ({}));
        const safeBody = body && typeof body === "object" && !Array.isArray(body) ? body : {};
        const rawMode = String(safeBody.mode || "consume").trim().toLowerCase();
        const mode =
          rawMode === "acknowledge" || rawMode === "both" ? rawMode : "consume";
        const dryRun = safeBody.dryRun === true;
        const userKey = String(safeBody.userKey ?? safeBody.user_key ?? "").trim() || null;
        const limit = Math.min(50, Math.max(1, Math.floor(Number(safeBody.limit) || 20)));
        const grantPending = safeBody.grantPending === true || safeBody.grant_pending === true;
        const consumeOnly = safeBody.consumeOnly === true || safeBody.consume_only === true;
        const consumeCanceled =
          safeBody.consumeCanceled === true ||
          safeBody.consume_canceled === true ||
          safeBody.attemptCanceledConsume === true ||
          safeBody.attempt_canceled_consume === true ||
          safeBody.includeCanceled === true;

        if (grantPending && consumeOnly) {
          return jsonResponse(
            {
              ok: false,
              code: "INVALID_OPTIONS",
              error: "grantPending과 consumeOnly는 동시에 true로 지정할 수 없습니다.",
            },
            400
          );
        }

        const rawIds = Array.isArray(safeBody.logIds)
          ? safeBody.logIds.map((id) => Math.floor(Number(id))).filter((n) => Number.isFinite(n) && n !== 0)
          : [];
        const logIds = Array.from(new Set(rawIds.filter((n) => n > 0))).slice(0, 50);
        const pendingIds = Array.from(
          new Set([
            ...rawIds.filter((n) => n < 0).map((n) => Math.abs(n)),
            ...(Array.isArray(safeBody.pendingIds)
              ? safeBody.pendingIds.map((id) => Math.abs(Math.floor(Number(id)))).filter((n) => Number.isFinite(n) && n > 0)
              : []),
          ])
        ).slice(0, 50);
        const purchaseIds = Array.isArray(safeBody.purchaseIds)
          ? Array.from(
              new Set(
                safeBody.purchaseIds
                  .map((id) => Math.abs(Math.floor(Number(id))))
                  .filter((n) => Number.isFinite(n) && n > 0)
              )
            ).slice(0, 50)
          : [];
        const purchaseTokens = Array.isArray(safeBody.purchaseTokens)
          ? Array.from(
              new Set(
                safeBody.purchaseTokens
                  .map((t) => String(t ?? "").trim())
                  .filter((t) => t.length > 0 && t.length <= 2048)
              )
            ).slice(0, 50)
          : [];

        let targetRows = [];
        if (logIds.length > 0 || pendingIds.length > 0 || purchaseIds.length > 0 || purchaseTokens.length > 0) {
          targetRows = await resolveAdminPurchaseTargetsFromDb(env.DB, {
            logIds,
            pendingIds,
            purchaseIds,
            purchaseTokens,
            userKey,
            limit,
          });
        } else if (consumeCanceled) {
          const listed = await listAdminPurchaseHistoryFromDb(env.DB, {
            userKey,
            productType: "inapp",
            status: "canceled",
            includePendingGrant: true,
            includePurchaseToken: true,
            limit,
          });
          targetRows = listed.rawRows;
        } else {
          const listed = await listUnconsumedPurchasesFromDb(env.DB, {
            userKey,
            productType: "inapp",
            includeConsumed: mode === "acknowledge" || mode === "both",
            includePendingGrant: grantPending || consumeOnly,
            includePurchaseToken: true,
            limit,
          });
          targetRows = listed.rawRows;
        }

        const results = [];
        let processedCount = 0;
        let alreadyDoneCount = 0;
        let skippedCount = 0;
        let failedCount = 0;

        for (const rawRow of targetRows) {
          let row = rawRow;
          let grantLogId =
            row?.__grantLogId ?? (row?.__recordType === "quota_log" ? Number(row.id) : null);
          const isPending = row?.__recordType === "pending_grant" || !grantLogId;
          const purchaseId = row?.__purchaseId ? Number(row.__purchaseId) : isPending ? Number(row?.id ?? 0) : null;
          const tok = row?.purchase_token ? String(row.purchase_token).trim() : "";
          const sku = row?.sku ? String(row.sku).trim() : "";
          let logId = grantLogId || -Number(purchaseId || row?.id || 0);
          if (!tok || tok.startsWith("order:") || !sku) {
            skippedCount += 1;
            results.push({
              logId,
              purchaseId,
              sku: sku || null,
              orderId: row?.order_id || null,
              purchaseTokenMasked: maskPurchaseToken(tok),
              status: "skipped",
              reason: !tok || tok.startsWith("order:") ? "missing_purchase_token" : "missing_sku",
            });
            continue;
          }

          if (isPending && !consumeOnly) {
            if (!grantPending) {
              skippedCount += 1;
              results.push({
                logId,
                purchaseId,
                pendingId: purchaseId || Number(row.id),
                recordType: "pending_grant",
                sku,
                orderId: row?.order_id || null,
                purchaseTokenMasked: maskPurchaseToken(tok),
                status: "skipped",
                reason: "not_granted_yet_use_grantPending_or_consumeOnly",
              });
              continue;
            }
            if (dryRun) {
              results.push({
                logId,
                purchaseId,
                pendingId: purchaseId || Number(row.id),
                recordType: "pending_grant",
                sku,
                orderId: row?.order_id || null,
                purchaseTokenMasked: maskPurchaseToken(tok),
                status: "would_grant_and_process",
                mode,
              });
              continue;
            }
            try {
              const verifiedForGrant = await verifyGooglePlayPurchase(env, {
                sku,
                productType: row.product_type === "subscription" ? "subscription" : "inapp",
                purchaseToken: tok,
                requireCompleted: true,
              });
              const resolvedSku = verifiedForGrant.sku || sku;
              const resolvedOpt = verifiedForGrant.purchaseOptionId || verifiedForGrant.basePlanId || null;
              const rule = await resolveEffectiveIapProductRuleFromDb(env.DB, resolvedSku, {
                optionId: resolvedOpt,
                offerId: verifiedForGrant.offerId || null,
                productType: verifiedForGrant.productType,
              });
              if (!rule || rule.blockedByInactiveRule || !rule.isActive) {
                throw Object.assign(new Error(`상품(${resolvedSku}) 규칙이 등록되어 있지 않습니다.`), {
                  code: "RULE_NOT_CONFIGURED",
                });
              }
              const granted = await grantUserUsageQuotaInDb(env.DB, {
                userKey: row.user_key,
                quotaKey: rule.quotaKey,
                grantType: rule.grantType,
                grantCount: rule.grantCount,
                unlimitedDays: rule.unlimitedDays,
                sku: resolvedSku,
                productType: verifiedForGrant.productType,
                purchaseToken: tok,
                orderId: verifiedForGrant.orderId || row.order_id || null,
                verificationStatus: "verified",
                reason: `admin_pending_grant:${rule.matchedKey || resolvedSku}`,
                expiresAtOverride: verifiedForGrant.expiryTime || null,
                meta: {
                  grantType: rule.grantType,
                  grantCount: rule.grantCount,
                  unlimitedDays: rule.unlimitedDays,
                  ruleSource: rule.ruleSource,
                  matchedKey: rule.matchedKey || resolvedSku,
                  matchedBy: rule.matchedBy || "productId",
                  testPurchase: Boolean(verifiedForGrant.testPurchase),
                  purchaseState: verifiedForGrant.purchaseState ?? null,
                  consumptionState: verifiedForGrant.consumptionState ?? null,
                  acknowledgementState: verifiedForGrant.acknowledgementState ?? null,
                },
              });
              if (granted?.log?.id) {
                grantLogId = Number(granted.log.id);
                logId = grantLogId;
                row = {
                  ...row,
                  id: logId,
                  product_type: verifiedForGrant.productType,
                  __recordType: "quota_log",
                  __grantLogId: grantLogId,
                };
              }
            } catch (grantErr) {
              failedCount += 1;
              const gMsg = grantErr instanceof Error ? grantErr.message : String(grantErr);
              await updatePendingIapPurchaseInDb(env.DB, purchaseId || row.id, {
                lastErrorCode: grantErr?.code || "ADMIN_GRANT_FAILED",
                lastError: gMsg,
              }).catch(() => null);
              results.push({
                logId,
                purchaseId,
                pendingId: purchaseId || Number(row.id),
                recordType: "pending_grant",
                sku,
                orderId: row?.order_id || null,
                purchaseTokenMasked: maskPurchaseToken(tok),
                status: "failed",
                code: grantErr?.code || "ADMIN_GRANT_FAILED",
                error: gMsg,
              });
              continue;
            }
          }

          try {
            const verified = await verifyGooglePlayPurchase(env, {
              sku,
              productType: row.product_type === "subscription" ? "subscription" : "inapp",
              purchaseToken: tok,
              requireCompleted: false,
            });
            const consumption = normalizeConsumptionState(verified.consumptionState);
            const acknowledgement = normalizeAcknowledgementState(verified.acknowledgementState);
            const nowIso = new Date().toISOString();
            const resolvedSku = verified.sku || sku;
            const resolvedOrderId = row.order_id || verified.orderId || null;

            const syncLedgerRow = async ({
              status: nextStatus = "completed",
              consumptionState: nextCons = verified.consumptionState ?? null,
              acknowledgementState: nextAck = verified.acknowledgementState ?? null,
              purchaseState: nextPState = verified.purchaseState ?? "PURCHASED",
              isCompleted: nextCompleted = Boolean(verified.isCompleted),
              lastErrorCode = null,
              lastError = null,
              extraMeta = {},
            } = {}) => {
              if (!row?.user_key) return;
              await upsertIapPurchaseInDb(env.DB, {
                userKey: row.user_key,
                purchaseToken: tok,
                sku: resolvedSku,
                productType: verified.productType || row.product_type || "inapp",
                orderId: resolvedOrderId,
                purchaseOptionId: verified.purchaseOptionId || row.purchase_option_id || null,
                basePlanId: verified.basePlanId || row.base_plan_id || null,
                offerId: verified.offerId || row.offer_id || null,
                quantity: verified.quantity || row.quantity || 1,
                purchaseState: nextPState,
                consumptionState: nextCons,
                acknowledgementState: nextAck,
                isCompleted: nextCompleted,
                status: nextStatus,
                source: consumeOnly && !grantLogId ? "admin_consume_only" : "admin_consume",
                lastErrorCode,
                lastError,
                meta: {
                  testPurchase: Boolean(verified.testPurchase),
                  ...(consumeOnly && !grantLogId ? { consumedWithoutGrant: true } : {}),
                  ...extraMeta,
                },
              }).catch(() => null);
            };

            if (isPurchasePending(verified.purchaseState)) {
              skippedCount += 1;
              results.push({
                logId,
                purchaseId,
                sku: resolvedSku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                status: "skipped",
                reason: "purchase_still_pending:PENDING",
                userMessage: "결제 승인 대기 중입니다. 완료되면 자동 반영됩니다.",
              });
              continue;
            }

            if (mode === "consume" && row.product_type === "subscription") {
              skippedCount += 1;
              results.push({
                logId,
                purchaseId,
                sku: resolvedSku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                status: "skipped",
                reason: "subscription_not_consumable",
              });
              continue;
            }

            if (mode === "consume" && consumption.isConsumed) {
              if (grantLogId && grantLogId > 0) {
                await updatePurchaseLogMetaInDb(env.DB, grantLogId, {
                  purchaseState: verified.purchaseState ?? null,
                  consumptionState: verified.consumptionState ?? null,
                  acknowledgementState: verified.acknowledgementState ?? null,
                  playCheckedAt: nowIso,
                  consumedAt: nowIso,
                }).catch(() => null);
              }
              await syncLedgerRow({
                status: isPurchaseCanceled(verified.purchaseState) ? "canceled" : "completed",
                extraMeta: { consumedAt: nowIso },
              });
              alreadyDoneCount += 1;
              results.push({
                logId,
                purchaseId,
                sku: resolvedSku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                quotaGranted: Boolean(grantLogId) && !consumeOnly,
                status: "already_consumed",
                consumptionState: verified.consumptionState,
                acknowledgementState: verified.acknowledgementState,
                isAcknowledged: acknowledgement.isAcknowledged,
              });
              continue;
            }

            if (mode === "acknowledge" && acknowledgement.isAcknowledged) {
              if (grantLogId && grantLogId > 0) {
                await updatePurchaseLogMetaInDb(env.DB, grantLogId, {
                  purchaseState: verified.purchaseState ?? null,
                  consumptionState: verified.consumptionState ?? null,
                  acknowledgementState: verified.acknowledgementState ?? null,
                  playCheckedAt: nowIso,
                  acknowledgedAt: nowIso,
                }).catch(() => null);
              }
              await syncLedgerRow({
                status: isPurchaseCanceled(verified.purchaseState) ? "canceled" : "completed",
                extraMeta: { acknowledgedAt: nowIso },
              });
              alreadyDoneCount += 1;
              results.push({
                logId,
                purchaseId,
                sku: resolvedSku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                quotaGranted: Boolean(grantLogId) && !consumeOnly,
                status: "already_acknowledged",
                consumptionState: verified.consumptionState,
                acknowledgementState: verified.acknowledgementState,
              });
              continue;
            }

            if (mode === "both" && consumption.isConsumed && acknowledgement.isAcknowledged) {
              if (grantLogId && grantLogId > 0) {
                await updatePurchaseLogMetaInDb(env.DB, grantLogId, {
                  purchaseState: verified.purchaseState ?? null,
                  consumptionState: verified.consumptionState ?? null,
                  acknowledgementState: verified.acknowledgementState ?? null,
                  playCheckedAt: nowIso,
                  consumedAt: nowIso,
                  acknowledgedAt: nowIso,
                }).catch(() => null);
              }
              await syncLedgerRow({
                status: isPurchaseCanceled(verified.purchaseState) ? "canceled" : "completed",
                extraMeta: { consumedAt: nowIso, acknowledgedAt: nowIso },
              });
              alreadyDoneCount += 1;
              results.push({
                logId,
                purchaseId,
                sku: resolvedSku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                quotaGranted: Boolean(grantLogId) && !consumeOnly,
                status: "already_processed",
                consumptionState: verified.consumptionState,
                acknowledgementState: verified.acknowledgementState,
              });
              continue;
            }

            if (!verified.isCompleted) {
              if (
                consumeCanceled &&
                isPurchaseCanceled(verified.purchaseState) &&
                verified.productType !== "subscription" &&
                mode !== "acknowledge"
              ) {
                if (dryRun) {
                  results.push({
                    logId,
                    purchaseId,
                    sku: resolvedSku,
                    orderId: resolvedOrderId,
                    purchaseTokenMasked: maskPurchaseToken(tok),
                    status: "would_attempt_canceled_consume",
                    purchaseState: verified.purchaseState,
                  });
                  continue;
                }
                try {
                  const consCanceled = await consumeGooglePlayProductPurchase(env, {
                    sku: resolvedSku,
                    purchaseToken: tok,
                  });
                  await syncLedgerRow({
                    status: "canceled",
                    purchaseState: "CANCELED",
                    consumptionState: consCanceled.consumptionState,
                    acknowledgementState: consCanceled.acknowledgementState,
                    isCompleted: false,
                    extraMeta: { consumedAt: nowIso, playConsumeAttemptedOnCanceled: true },
                  });
                  processedCount += 1;
                  results.push({
                    logId,
                    purchaseId,
                    sku: consCanceled.sku || resolvedSku,
                    orderId: resolvedOrderId,
                    purchaseTokenMasked: maskPurchaseToken(tok),
                    playConsumeAttempted: true,
                    playConsumeSucceeded: true,
                    quotaGranted: false,
                    status: "consumed_canceled",
                    consumptionState: consCanceled.consumptionState,
                    acknowledgementState: consCanceled.acknowledgementState,
                  });
                  continue;
                } catch (canceledConsumeErr) {
                  const cMsg =
                    canceledConsumeErr instanceof Error
                      ? canceledConsumeErr.message
                      : String(canceledConsumeErr);
                  await syncLedgerRow({
                    status: "canceled",
                    purchaseState: "CANCELED",
                    isCompleted: false,
                    lastErrorCode: "PURCHASE_CANCELED",
                    lastError: cMsg,
                    extraMeta: { playConsumeAttemptedOnCanceled: true, playConsumeError: cMsg },
                  });
                  failedCount += 1;
                  results.push({
                    logId,
                    purchaseId,
                    sku: resolvedSku,
                    orderId: resolvedOrderId,
                    purchaseTokenMasked: maskPurchaseToken(tok),
                    playConsumeAttempted: true,
                    playConsumeSucceeded: false,
                    quotaGranted: false,
                    status: "canceled_consume_failed",
                    code: canceledConsumeErr?.code || "PURCHASE_CANCELED",
                    error: cMsg,
                  });
                  continue;
                }
              }

              if (grantLogId && grantLogId > 0) {
                await updatePurchaseLogMetaInDb(env.DB, grantLogId, {
                  purchaseState: verified.purchaseState ?? null,
                  consumptionState: verified.consumptionState ?? null,
                  acknowledgementState: verified.acknowledgementState ?? null,
                  playCheckedAt: nowIso,
                }).catch(() => null);
              }
              if (isPurchaseCanceled(verified.purchaseState)) {
                await syncLedgerRow({
                  status: "canceled",
                  purchaseState: "CANCELED",
                  isCompleted: false,
                  lastErrorCode: "PURCHASE_CANCELED",
                  lastError: "취소 또는 환불된 결제 건입니다.",
                });
              }
              skippedCount += 1;
              results.push({
                logId,
                purchaseId,
                sku: resolvedSku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                status: "skipped",
                reason: `purchase_not_completed:${verified.purchaseState}`,
              });
              continue;
            }

            if (dryRun) {
              results.push({
                logId,
                purchaseId,
                sku: resolvedSku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                status: "would_process",
                mode,
                consumeOnly,
                purchaseState: verified.purchaseState,
                consumptionState: verified.consumptionState,
                isConsumed: consumption.isConsumed,
                acknowledgementState: verified.acknowledgementState,
                isAcknowledged: acknowledgement.isAcknowledged,
              });
              continue;
            }

            if (mode === "acknowledge") {
              const ack = await acknowledgeGooglePlayPurchase(env, {
                sku: resolvedSku,
                productType: verified.productType,
                purchaseToken: tok,
              });
              if (grantLogId && grantLogId > 0) {
                await updatePurchaseLogMetaInDb(env.DB, grantLogId, {
                  purchaseState: verified.purchaseState ?? null,
                  consumptionState: verified.consumptionState ?? null,
                  acknowledgementState: ack.acknowledgementState,
                  acknowledgedAt: nowIso,
                  playCheckedAt: nowIso,
                }).catch(() => null);
              }
              await syncLedgerRow({
                acknowledgementState: ack.acknowledgementState,
                status: "completed",
                extraMeta: { acknowledgedAt: nowIso },
              });
              if (ack.alreadyAcknowledged) alreadyDoneCount += 1;
              else processedCount += 1;
              results.push({
                logId,
                purchaseId,
                sku: ack.sku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                quotaGranted: Boolean(grantLogId) && !consumeOnly,
                status: ack.alreadyAcknowledged ? "already_acknowledged" : "acknowledged",
                acknowledgementState: ack.acknowledgementState,
              });
            } else if (mode === "both") {
              let nextAckState = verified.acknowledgementState;
              let nextConsState = verified.consumptionState;
              const didActions = [];

              if (!acknowledgement.isAcknowledged) {
                const ack = await acknowledgeGooglePlayPurchase(env, {
                  sku: resolvedSku,
                  productType: verified.productType,
                  purchaseToken: tok,
                });
                nextAckState = ack.acknowledgementState;
                if (!ack.alreadyAcknowledged) didActions.push("acknowledged");
              }

              if (!consumption.isConsumed && row.product_type !== "subscription") {
                const cons = await consumeGooglePlayProductPurchase(env, {
                  sku: resolvedSku,
                  purchaseToken: tok,
                });
                nextConsState = cons.consumptionState;
                nextAckState = cons.acknowledgementState || nextAckState;
                if (!cons.alreadyConsumed) didActions.push("consumed");
              }

              if (grantLogId && grantLogId > 0) {
                await updatePurchaseLogMetaInDb(env.DB, grantLogId, {
                  purchaseState: verified.purchaseState ?? null,
                  consumptionState: nextConsState ?? null,
                  acknowledgementState: nextAckState ?? null,
                  playCheckedAt: nowIso,
                  ...(normalizeConsumptionState(nextConsState).isConsumed ? { consumedAt: nowIso } : {}),
                  ...(normalizeAcknowledgementState(nextAckState).isAcknowledged ? { acknowledgedAt: nowIso } : {}),
                  playFinalizeStatus: didActions.length > 0 ? "succeeded" : "already_done",
                  playFinalizeError: null,
                }).catch(() => null);
              }
              await syncLedgerRow({
                consumptionState: nextConsState ?? null,
                acknowledgementState: nextAckState ?? null,
                status: "completed",
                extraMeta: {
                  ...(normalizeConsumptionState(nextConsState).isConsumed ? { consumedAt: nowIso } : {}),
                  ...(normalizeAcknowledgementState(nextAckState).isAcknowledged ? { acknowledgedAt: nowIso } : {}),
                },
              });

              if (didActions.length > 0) processedCount += 1;
              else alreadyDoneCount += 1;

              results.push({
                logId,
                purchaseId,
                sku: resolvedSku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                quotaGranted: Boolean(grantLogId) && !consumeOnly,
                status: didActions.length > 0 ? didActions.join("+") : "already_processed",
                consumptionState: nextConsState,
                acknowledgementState: nextAckState,
              });
            } else {
              const cons = await consumeGooglePlayProductPurchase(env, {
                sku: resolvedSku,
                purchaseToken: tok,
              });
              if (grantLogId && grantLogId > 0) {
                await updatePurchaseLogMetaInDb(env.DB, grantLogId, {
                  purchaseState: verified.purchaseState ?? null,
                  consumptionState: cons.consumptionState,
                  acknowledgementState: cons.acknowledgementState,
                  consumedAt: nowIso,
                  acknowledgedAt: nowIso,
                  playFinalizeStatus: cons.alreadyConsumed ? "already_done" : "succeeded",
                  playFinalizeError: null,
                  playCheckedAt: nowIso,
                }).catch(() => null);
              }
              await syncLedgerRow({
                consumptionState: cons.consumptionState,
                acknowledgementState: cons.acknowledgementState,
                status: "completed",
                extraMeta: { consumedAt: nowIso, acknowledgedAt: nowIso },
              });
              if (cons.alreadyConsumed) alreadyDoneCount += 1;
              else processedCount += 1;
              results.push({
                logId,
                purchaseId,
                sku: cons.sku || resolvedSku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                quotaGranted: Boolean(grantLogId) && !consumeOnly,
                status: cons.alreadyConsumed ? "already_consumed" : "consumed",
                consumptionState: cons.consumptionState,
                acknowledgementState: cons.acknowledgementState,
              });
            }
          } catch (err) {
            failedCount += 1;
            const errCode = err && typeof err === "object" && err.code ? String(err.code) : "ACTION_FAILED";
            const errMsg = err instanceof Error ? err.message : String(err);
            if (row?.user_key) {
              await upsertIapPurchaseInDb(env.DB, {
                userKey: row.user_key,
                purchaseToken: tok,
                sku,
                productType: row.product_type || "inapp",
                orderId: row.order_id || null,
                purchaseState: row.purchase_state || "PURCHASED",
                isCompleted: row.status !== "canceled",
                status: row.status === "canceled" ? "canceled" : "grant_failed",
                source: consumeOnly ? "admin_consume_only" : "admin_consume",
                lastErrorCode: errCode,
                lastError: errMsg,
              }).catch(() => null);
            }
            results.push({
              logId,
              purchaseId,
              sku,
              orderId: row?.order_id || null,
              purchaseTokenMasked: maskPurchaseToken(tok),
              status: "failed",
              code: errCode,
              error: errMsg,
            });
          }
        }

        return jsonResponse(
          {
            ok: true,
            mode,
            dryRun,
            consumeOnly,
            consumeCanceled,
            summary: {
              targetCount: targetRows.length,
              processedCount,
              alreadyDoneCount,
              skippedCount,
              failedCount,
            },
            results,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "미소비 결제 일괄 처리 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/iap/purchases/cleanup" && request.method === "POST") {
      try {
        const body = await request.json().catch(() => ({}));
        const safeBody = body && typeof body === "object" && !Array.isArray(body) ? body : {};
        const dryRun = safeBody.dryRun === true;
        const userKey = String(safeBody.userKey ?? safeBody.user_key ?? "").trim() || null;
        const limit = Math.min(50, Math.max(1, Math.floor(Number(safeBody.limit) || 20)));
        const consumeOnly = safeBody.consumeOnly !== false && safeBody.consume_only !== false;
        const consumeCanceled =
          safeBody.consumeCanceled !== false &&
          safeBody.consume_canceled !== false &&
          safeBody.attemptPlayConsumeOnCanceled !== false &&
          safeBody.attemptCanceledConsume !== false;
        const deleteOnPlaySuccess =
          safeBody.deleteOnPlaySuccess === true || safeBody.delete_on_play_success === true;
        const rawDbAction = String(
          safeBody.dbActionOnCanceledFail ?? safeBody.db_action_on_canceled_fail ?? "delete"
        )
          .trim()
          .toLowerCase();
        const dbActionOnCanceledFail = rawDbAction === "mark_canceled" ? "mark_canceled" : "delete";
        const adjustQuota = safeBody.adjustQuota === true || safeBody.adjust_quota === true;

        const rawIds = [
          ...(Array.isArray(safeBody.logIds) ? safeBody.logIds : []),
          ...(Array.isArray(safeBody.ids) ? safeBody.ids : []),
          ...(safeBody.logId !== undefined ? [safeBody.logId] : []),
          ...(safeBody.id !== undefined ? [safeBody.id] : []),
        ]
          .map((id) => Math.floor(Number(id)))
          .filter((n) => Number.isFinite(n) && n !== 0);
        const logIds = Array.from(new Set(rawIds.filter((n) => n > 0))).slice(0, 50);
        const pendingIds = Array.from(
          new Set([
            ...rawIds.filter((n) => n < 0).map((n) => Math.abs(n)),
            ...(Array.isArray(safeBody.pendingIds) ? safeBody.pendingIds : [])
              .map((id) => Math.abs(Math.floor(Number(id))))
              .filter((n) => Number.isFinite(n) && n > 0),
          ])
        ).slice(0, 50);
        const purchaseIds = Array.from(
          new Set(
            [
              ...(Array.isArray(safeBody.purchaseIds) ? safeBody.purchaseIds : []),
              ...(safeBody.purchaseId !== undefined ? [safeBody.purchaseId] : []),
            ]
              .map((id) => Math.abs(Math.floor(Number(id))))
              .filter((n) => Number.isFinite(n) && n > 0)
          )
        ).slice(0, 50);
        const purchaseTokens = Array.from(
          new Set(
            [
              ...(Array.isArray(safeBody.purchaseTokens) ? safeBody.purchaseTokens : []),
              ...(safeBody.purchaseToken ? [safeBody.purchaseToken] : []),
              ...(safeBody.purchase_token ? [safeBody.purchase_token] : []),
            ]
              .map((t) => String(t ?? "").trim())
              .filter((t) => t.length > 0 && t.length <= 2048)
          )
        ).slice(0, 50);
        const orderId = String(safeBody.orderId ?? safeBody.order_id ?? "").trim() || null;

        const hasExplicitTargets =
          logIds.length > 0 ||
          pendingIds.length > 0 ||
          purchaseIds.length > 0 ||
          purchaseTokens.length > 0 ||
          Boolean(orderId);

        const rawStatusFilter = String(safeBody.statusFilter ?? safeBody.status ?? "").trim().toLowerCase();
        const statusFilter = ["canceled", "pending_grant", "unconsumed", "grant_failed", "all"].includes(
          rawStatusFilter
        )
          ? rawStatusFilter
          : null;

        if (!hasExplicitTargets && !userKey && !statusFilter) {
          return jsonResponse(
            {
              ok: false,
              code: "CLEANUP_TARGET_REQUIRED",
              error:
                "정리할 대상을 선택해 주세요. (logIds, pendingIds, purchaseIds, purchaseTokens, orderId, userKey 또는 statusFilter 필요)",
            },
            400
          );
        }

        let targetRows = [];
        if (hasExplicitTargets) {
          targetRows = await resolveAdminPurchaseTargetsFromDb(env.DB, {
            logIds,
            pendingIds,
            purchaseIds,
            purchaseTokens,
            orderId,
            userKey,
            limit,
          });
        } else {
          const listed = await listAdminPurchaseHistoryFromDb(env.DB, {
            userKey,
            productType: "inapp",
            status: statusFilter || "unconsumed",
            includePendingGrant: true,
            includePurchaseToken: true,
            limit,
          });
          targetRows = listed.rawRows;
        }

        const results = [];
        let consumedCount = 0;
        let alreadyConsumedCount = 0;
        let canceledDbCleanedCount = 0;
        let skippedCount = 0;
        let failedCount = 0;

        for (const row of targetRows) {
          const grantLogId =
            row?.__grantLogId ?? (row?.__recordType === "quota_log" ? Number(row.id) : null);
          const purchaseId = row?.__purchaseId ? Number(row.__purchaseId) : grantLogId ? null : Number(row?.id ?? 0);
          const displayId = grantLogId || -Number(purchaseId || 0);
          const tok = row?.purchase_token ? String(row.purchase_token).trim() : "";
          const sku = row?.sku ? String(row.sku).trim() : "";
          const isSyntheticToken = !tok || tok.startsWith("order:");
          const rowCanceled =
            row?.status === "canceled" || isPurchaseCanceled(row?.purchase_state);

          const cleanupRowInDb = async (modeAction) => {
            if (modeAction === "delete") {
              await deletePurchaseHistoryLogsFromDb(env.DB, {
                ...(grantLogId ? { logIds: [grantLogId] } : {}),
                ...(purchaseId ? { purchaseIds: [purchaseId] } : {}),
                ...(!isSyntheticToken ? { purchaseTokens: [tok] } : {}),
                ...(row?.order_id ? { orderId: row.order_id } : {}),
                adjustQuota,
              });
              return "deleted";
            }
            if (row?.user_key) {
              await upsertIapPurchaseInDb(env.DB, {
                userKey: row.user_key,
                purchaseToken: isSyntheticToken ? null : tok,
                sku: sku || null,
                productType: row?.product_type || "inapp",
                orderId: row?.order_id || null,
                purchaseOptionId: row?.purchase_option_id || null,
                basePlanId: row?.base_plan_id || null,
                offerId: row?.offer_id || null,
                quantity: row?.quantity || 1,
                purchaseState: "CANCELED",
                consumptionState: row?.consumption_state || null,
                acknowledgementState: row?.acknowledgement_state || null,
                isCompleted: false,
                status: "canceled",
                source: "admin_cleanup",
                lastErrorCode: "PURCHASE_CANCELED",
                lastError: "관리자 선택 정리로 취소 상태 확정",
              }).catch(() => null);
            }
            return "marked_canceled";
          };

          if (isSyntheticToken || !sku) {
            if (rowCanceled && !dryRun) {
              const dbAction = await cleanupRowInDb(dbActionOnCanceledFail);
              canceledDbCleanedCount += 1;
              results.push({
                id: displayId,
                purchaseId,
                grantLogId,
                sku: sku || null,
                orderId: row?.order_id || null,
                purchaseTokenMasked: maskPurchaseToken(tok),
                quotaGranted: false,
                playConsumeAttempted: false,
                playConsumeSucceeded: false,
                dbAction,
                status: "canceled_db_cleaned",
              });
            } else {
              skippedCount += 1;
              results.push({
                id: displayId,
                purchaseId,
                grantLogId,
                sku: sku || null,
                orderId: row?.order_id || null,
                purchaseTokenMasked: maskPurchaseToken(tok),
                quotaGranted: false,
                playConsumeAttempted: false,
                playConsumeSucceeded: false,
                dbAction: "none",
                status: "skipped",
                reason: isSyntheticToken ? "missing_purchase_token" : "missing_sku",
              });
            }
            continue;
          }

          let verified = null;
          let verifyErr = null;
          try {
            verified = await verifyGooglePlayPurchase(env, {
              sku,
              productType: row.product_type === "subscription" ? "subscription" : "inapp",
              purchaseToken: tok,
              requireCompleted: false,
            });
          } catch (err) {
            verifyErr = err;
          }

          const resolvedSku = verified?.sku || sku;
          const resolvedOrderId = row?.order_id || verified?.orderId || null;
          const pType = verified?.productType || row?.product_type || "inapp";
          const isSub = pType === "subscription";
          const isPendingPlay = verified ? isPurchasePending(verified.purchaseState) : false;
          const isCanceledPlay =
            rowCanceled ||
            Boolean(verified && isPurchaseCanceled(verified.purchaseState)) ||
            Boolean(verifyErr?.isCanceled);
          const testPurchaseFlag = Boolean(
            verified?.testPurchase ?? safeParseJsonObject(row?.meta_json, {})?.testPurchase
          );

          if (isPendingPlay) {
            skippedCount += 1;
            results.push({
              id: displayId,
              purchaseId,
              grantLogId,
              sku: resolvedSku,
              orderId: resolvedOrderId,
              purchaseTokenMasked: maskPurchaseToken(tok),
              purchaseState: "PENDING",
              testPurchase: testPurchaseFlag,
              quotaGranted: false,
              playConsumeAttempted: false,
              playConsumeSucceeded: false,
              dbAction: "none",
              status: "skipped",
              reason: "purchase_still_pending:PENDING",
            });
            continue;
          }

          if (isSub) {
            if (isCanceledPlay && !dryRun) {
              const dbAction = await cleanupRowInDb(dbActionOnCanceledFail);
              canceledDbCleanedCount += 1;
              results.push({
                id: displayId,
                purchaseId,
                grantLogId,
                sku: resolvedSku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                purchaseState: "CANCELED",
                testPurchase: testPurchaseFlag,
                quotaGranted: false,
                playConsumeAttempted: false,
                playConsumeSucceeded: false,
                dbAction,
                status: "canceled_db_cleaned",
              });
            } else {
              skippedCount += 1;
              results.push({
                id: displayId,
                purchaseId,
                grantLogId,
                sku: resolvedSku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                testPurchase: testPurchaseFlag,
                quotaGranted: false,
                playConsumeAttempted: false,
                playConsumeSucceeded: false,
                dbAction: "none",
                status: "skipped",
                reason: "subscription_not_consumable",
              });
            }
            continue;
          }

          const consumption = normalizeConsumptionState(verified?.consumptionState);
          const nowIso = new Date().toISOString();

          if (dryRun) {
            results.push({
              id: displayId,
              purchaseId,
              grantLogId,
              sku: resolvedSku,
              orderId: resolvedOrderId,
              purchaseTokenMasked: maskPurchaseToken(tok),
              purchaseState: verified?.purchaseState || row?.purchase_state || null,
              isCanceled: isCanceledPlay,
              isConsumed: consumption.isConsumed,
              testPurchase: testPurchaseFlag,
              quotaGranted: false,
              willAttemptPlayConsume: !consumption.isConsumed && (!isCanceledPlay || consumeCanceled),
              plannedDbAction: isCanceledPlay
                ? dbActionOnCanceledFail
                : deleteOnPlaySuccess
                  ? "delete"
                  : "mark_completed",
              status: "would_cleanup",
            });
            continue;
          }

          if (verified && consumption.isConsumed) {
            let dbAction = "marked_completed";
            if (deleteOnPlaySuccess) {
              dbAction = await cleanupRowInDb("delete");
            } else {
              if (grantLogId && grantLogId > 0) {
                await updatePurchaseLogMetaInDb(env.DB, grantLogId, {
                  purchaseState: verified.purchaseState ?? null,
                  consumptionState: verified.consumptionState ?? null,
                  acknowledgementState: verified.acknowledgementState ?? null,
                  playCheckedAt: nowIso,
                  consumedAt: nowIso,
                }).catch(() => null);
              }
              if (row?.user_key) {
                await upsertIapPurchaseInDb(env.DB, {
                  userKey: row.user_key,
                  purchaseToken: tok,
                  sku: resolvedSku,
                  productType: "inapp",
                  orderId: resolvedOrderId,
                  purchaseOptionId: verified.purchaseOptionId || row.purchase_option_id || null,
                  basePlanId: verified.basePlanId || row.base_plan_id || null,
                  offerId: verified.offerId || row.offer_id || null,
                  quantity: verified.quantity || row.quantity || 1,
                  purchaseState: isCanceledPlay ? "CANCELED" : verified.purchaseState || "PURCHASED",
                  consumptionState: verified.consumptionState,
                  acknowledgementState: verified.acknowledgementState,
                  isCompleted: !isCanceledPlay,
                  status: isCanceledPlay ? "canceled" : "completed",
                  source: consumeOnly && !grantLogId ? "admin_consume_only" : "admin_cleanup",
                  meta: {
                    testPurchase: testPurchaseFlag,
                    consumedAt: nowIso,
                    ...(consumeOnly && !grantLogId ? { consumedWithoutGrant: true } : {}),
                  },
                }).catch(() => null);
              }
            }
            alreadyConsumedCount += 1;
            results.push({
              id: displayId,
              purchaseId,
              grantLogId,
              sku: resolvedSku,
              orderId: resolvedOrderId,
              purchaseTokenMasked: maskPurchaseToken(tok),
              purchaseState: verified.purchaseState,
              testPurchase: testPurchaseFlag,
              quotaGranted: false,
              playConsumeAttempted: false,
              playConsumeSucceeded: true,
              playError: null,
              dbAction,
              status: "already_consumed",
            });
            continue;
          }

          const shouldAttemptPlayConsume = !isCanceledPlay || consumeCanceled;
          if (!shouldAttemptPlayConsume) {
            const dbAction = await cleanupRowInDb(dbActionOnCanceledFail);
            canceledDbCleanedCount += 1;
            results.push({
              id: displayId,
              purchaseId,
              grantLogId,
              sku: resolvedSku,
              orderId: resolvedOrderId,
              purchaseTokenMasked: maskPurchaseToken(tok),
              purchaseState: "CANCELED",
              testPurchase: testPurchaseFlag,
              quotaGranted: false,
              playConsumeAttempted: false,
              playConsumeSucceeded: false,
              playError: verifyErr ? verifyErr.message : "PURCHASE_CANCELED",
              dbAction,
              status: "canceled_db_cleaned",
            });
            continue;
          }

          try {
            const cons = await consumeGooglePlayProductPurchase(env, {
              sku: resolvedSku,
              purchaseToken: tok,
            });
            let dbAction = "marked_completed";
            if (deleteOnPlaySuccess) {
              dbAction = await cleanupRowInDb("delete");
            } else {
              if (grantLogId && grantLogId > 0) {
                await updatePurchaseLogMetaInDb(env.DB, grantLogId, {
                  purchaseState: verified?.purchaseState ?? row?.purchase_state ?? "PURCHASED",
                  consumptionState: cons.consumptionState,
                  acknowledgementState: cons.acknowledgementState,
                  consumedAt: nowIso,
                  acknowledgedAt: nowIso,
                  playFinalizeStatus: cons.alreadyConsumed ? "already_done" : "succeeded",
                  playFinalizeError: null,
                  playCheckedAt: nowIso,
                }).catch(() => null);
              }
              if (row?.user_key) {
                await upsertIapPurchaseInDb(env.DB, {
                  userKey: row.user_key,
                  purchaseToken: tok,
                  sku: cons.sku || resolvedSku,
                  productType: "inapp",
                  orderId: resolvedOrderId,
                  purchaseOptionId: verified?.purchaseOptionId || row?.purchase_option_id || null,
                  basePlanId: verified?.basePlanId || row?.base_plan_id || null,
                  offerId: verified?.offerId || row?.offer_id || null,
                  quantity: verified?.quantity || row?.quantity || 1,
                  purchaseState: isCanceledPlay ? "CANCELED" : verified?.purchaseState || "PURCHASED",
                  consumptionState: cons.consumptionState,
                  acknowledgementState: cons.acknowledgementState,
                  isCompleted: !isCanceledPlay,
                  status: isCanceledPlay ? "canceled" : "completed",
                  source: consumeOnly && !grantLogId ? "admin_consume_only" : "admin_cleanup",
                  lastErrorCode: null,
                  lastError: null,
                  meta: {
                    testPurchase: testPurchaseFlag,
                    consumedAt: nowIso,
                    acknowledgedAt: nowIso,
                    ...(consumeOnly && !grantLogId ? { consumedWithoutGrant: true } : {}),
                  },
                }).catch(() => null);
              }
            }
            if (cons.alreadyConsumed) alreadyConsumedCount += 1;
            else consumedCount += 1;
            results.push({
              id: displayId,
              purchaseId,
              grantLogId,
              sku: cons.sku || resolvedSku,
              orderId: resolvedOrderId,
              purchaseTokenMasked: maskPurchaseToken(tok),
              purchaseState: verified?.purchaseState || row?.purchase_state || "PURCHASED",
              testPurchase: testPurchaseFlag,
              quotaGranted: false,
              playConsumeAttempted: true,
              playConsumeSucceeded: true,
              playError: null,
              dbAction,
              status: cons.alreadyConsumed ? "already_consumed" : "consumed",
              consumptionState: cons.consumptionState,
              acknowledgementState: cons.acknowledgementState,
            });
          } catch (consumeErr) {
            const cMsg = consumeErr instanceof Error ? consumeErr.message : String(consumeErr);
            const isTerminalPlayReject =
              isCanceledPlay ||
              consumeErr?.status === 400 ||
              consumeErr?.status === 404 ||
              consumeErr?.status === 410;

            if (isTerminalPlayReject) {
              const dbAction = await cleanupRowInDb(dbActionOnCanceledFail);
              if (dbAction === "marked_canceled" && row?.user_key) {
                await upsertIapPurchaseInDb(env.DB, {
                  userKey: row.user_key,
                  purchaseToken: tok,
                  sku: resolvedSku,
                  productType: "inapp",
                  orderId: resolvedOrderId,
                  purchaseState: "CANCELED",
                  isCompleted: false,
                  status: "canceled",
                  source: "admin_cleanup",
                  lastErrorCode: "PURCHASE_CANCELED",
                  lastError: cMsg,
                  meta: {
                    testPurchase: testPurchaseFlag,
                    playConsumeAttemptedOnCanceled: true,
                    playConsumeError: cMsg,
                  },
                }).catch(() => null);
              }
              canceledDbCleanedCount += 1;
              results.push({
                id: displayId,
                purchaseId,
                grantLogId,
                sku: resolvedSku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                purchaseState: verified?.purchaseState || row?.purchase_state || "CANCELED",
                testPurchase: testPurchaseFlag,
                quotaGranted: false,
                playConsumeAttempted: true,
                playConsumeSucceeded: false,
                playError: cMsg,
                dbAction,
                status: "canceled_db_cleaned",
              });
            } else {
              failedCount += 1;
              if (row?.user_key) {
                await upsertIapPurchaseInDb(env.DB, {
                  userKey: row.user_key,
                  purchaseToken: tok,
                  sku: resolvedSku,
                  productType: "inapp",
                  orderId: resolvedOrderId,
                  purchaseState: verified?.purchaseState || row?.purchase_state || "PURCHASED",
                  isCompleted: Boolean(verified?.isCompleted ?? true),
                  status: "grant_failed",
                  source: "admin_cleanup",
                  lastErrorCode: consumeErr?.code || "PLAY_CONSUME_FAILED",
                  lastError: cMsg,
                  meta: { testPurchase: testPurchaseFlag },
                }).catch(() => null);
              }
              results.push({
                id: displayId,
                purchaseId,
                grantLogId,
                sku: resolvedSku,
                orderId: resolvedOrderId,
                purchaseTokenMasked: maskPurchaseToken(tok),
                purchaseState: verified?.purchaseState || row?.purchase_state || null,
                testPurchase: testPurchaseFlag,
                quotaGranted: false,
                playConsumeAttempted: true,
                playConsumeSucceeded: false,
                playError: cMsg,
                dbAction: "none",
                status: "failed",
                code: consumeErr?.code || "PLAY_CONSUME_FAILED",
                error: cMsg,
              });
            }
          }
        }

        return jsonResponse(
          {
            ok: true,
            dryRun,
            options: {
              consumeOnly,
              consumeCanceled,
              deleteOnPlaySuccess,
              dbActionOnCanceledFail,
              adjustQuota,
            },
            summary: {
              targetCount: targetRows.length,
              consumedCount,
              alreadyConsumedCount,
              canceledDbCleanedCount,
              skippedCount,
              failedCount,
            },
            results,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "선택 결제 내역 정리 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/admin/iap/purchases" && request.method === "GET") {
      try {
        const userKey = String(url.searchParams.get("userKey") ?? url.searchParams.get("user_key") ?? "").trim() || null;
        const rawQuotaKey = url.searchParams.get("quotaKey") ?? url.searchParams.get("quota_key") ?? "";
        const quotaKey = rawQuotaKey ? normalizeQuotaKey(rawQuotaKey) : null;
        if (rawQuotaKey && !quotaKey) {
          return jsonResponse(
            { ok: false, error: "quotaKey 형식이 올바르지 않습니다. (영문/숫자/._:- 1~64자)" },
            400
          );
        }
        const rawProductType = String(
          url.searchParams.get("productType") ?? url.searchParams.get("product_type") ?? "all"
        )
          .trim()
          .toLowerCase();
        const productType =
          rawProductType === "inapp" || rawProductType === "subscription" ? rawProductType : "all";
        const rawStatus = String(url.searchParams.get("status") ?? "all").trim().toLowerCase();
        const status =
          [
            "all",
            "unconsumed",
            "consumed",
            "unacknowledged",
            "failed",
            "pending_grant",
            "pending_payment",
            "completed",
            "canceled",
          ].includes(rawStatus)
            ? rawStatus
            : "all";
        const includePendingGrant = url.searchParams.get("includePendingGrant") !== "false";
        const includeToken = url.searchParams.get("includeToken") === "true";
        const refreshPlay = url.searchParams.get("refreshPlay") === "true";
        const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "50", 10) || 50));
        const offset = Math.max(0, parseInt(url.searchParams.get("offset") || "0", 10) || 0);

        const initialList = await listAdminPurchaseHistoryFromDb(env.DB, {
          userKey,
          quotaKey,
          productType,
          status,
          includePendingGrant,
          includePurchaseToken: true,
          limit,
          offset,
        });

        let refreshedPlayCount = 0;
        const playWarnings = [];
        let finalList = initialList;

        if (refreshPlay && initialList.rawRows.length > 0) {
          const targets = initialList.rawRows.slice(0, 20);
          for (const row of targets) {
            const tok = row?.purchase_token ? String(row.purchase_token).trim() : "";
            if (!tok) continue;
            try {
              const verified = await verifyGooglePlayPurchase(env, {
                sku: row.sku || null,
                productType: row.product_type === "subscription" ? "subscription" : "inapp",
                purchaseToken: tok,
                requireCompleted: false,
              });
              const consumption = normalizeConsumptionState(verified.consumptionState);
              const acknowledgement = normalizeAcknowledgementState(verified.acknowledgementState);
              const nowIso = new Date().toISOString();
              const isCanceledRefresh = isPurchaseCanceled(verified.purchaseState);
              const isPendingRefresh = isPurchasePending(verified.purchaseState);
              const grantLogId =
                row.__grantLogId ?? (row.__recordType === "quota_log" ? Number(row.id) : null);

              if (grantLogId) {
                await updatePurchaseLogMetaInDb(env.DB, grantLogId, {
                  purchaseState: verified.purchaseState ?? null,
                  consumptionState: verified.consumptionState ?? null,
                  acknowledgementState: verified.acknowledgementState ?? null,
                  testPurchase: Boolean(verified.testPurchase),
                  playCheckedAt: nowIso,
                  ...(consumption.isConsumed ? { consumedAt: nowIso } : {}),
                  ...(acknowledgement.isAcknowledged ? { acknowledgedAt: nowIso } : {}),
                  ...(consumption.isConsumed && acknowledgement.isAcknowledged
                    ? { playFinalizeStatus: "already_done", playFinalizeError: null }
                    : {}),
                }).catch(() => null);
              }
              await upsertIapPurchaseInDb(env.DB, {
                userKey: row.user_key,
                purchaseToken: tok,
                sku: verified.sku || row.sku || null,
                productType: verified.productType || row.product_type || "inapp",
                orderId: verified.orderId || row.order_id || null,
                purchaseOptionId: verified.purchaseOptionId || row.purchase_option_id || null,
                basePlanId: verified.basePlanId || row.base_plan_id || null,
                offerId: verified.offerId || row.offer_id || null,
                quantity: verified.quantity || row.quantity || 1,
                purchaseState: verified.purchaseState ?? "PURCHASED",
                consumptionState: verified.consumptionState ?? null,
                acknowledgementState: verified.acknowledgementState ?? null,
                isCompleted: Boolean(verified.isCompleted),
                status: isCanceledRefresh
                  ? "canceled"
                  : isPendingRefresh
                    ? "pending_payment"
                    : grantLogId || (consumption.isConsumed && acknowledgement.isAcknowledged)
                      ? "completed"
                      : "pending_grant",
                source: row.source || "admin_refresh",
                meta: {
                  testPurchase: Boolean(verified.testPurchase),
                },
              }).catch(() => null);
              refreshedPlayCount += 1;
            } catch (err) {
              playWarnings.push({
                logId: row.__grantLogId ?? -Number(row.__purchaseId ?? row.id ?? 0),
                sku: row.sku || null,
                purchaseTokenMasked: maskPurchaseToken(tok),
                error: err instanceof Error ? err.message : String(err),
              });
            }
          }

          finalList = await listAdminPurchaseHistoryFromDb(env.DB, {
            userKey,
            quotaKey,
            productType,
            status,
            includePendingGrant,
            includePurchaseToken: true,
            limit,
            offset,
          });
        }

        const sanitizedPurchases = finalList.purchases.map((item) => {
          if (includeToken) return item;
          const { purchaseToken: _omitted, ...rest } = item;
          return rest;
        });

        return jsonResponse(
          {
            ok: true,
            filter: { userKey, quotaKey, productType, status, includePendingGrant, includeToken, refreshPlay, limit, offset },
            refreshedPlayCount,
            ...(refreshPlay && playWarnings.length > 0 ? { playWarnings } : {}),
            hasMore: finalList.hasMore,
            summary: finalList.summary,
            purchases: sanitizedPurchases,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "관리자 결제 내역을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/admin/iap/purchases" && request.method === "DELETE") ||
      (url.pathname === "/api/admin/iap/purchases/delete" && request.method === "POST")
    ) {
      try {
        const body = await request.json().catch(() => ({}));
        const safeBody = body && typeof body === "object" && !Array.isArray(body) ? body : {};
        const queryLogId = url.searchParams.get("logId") ?? url.searchParams.get("id");
        const queryPurchaseId = url.searchParams.get("purchaseId") ?? url.searchParams.get("purchase_id");
        const queryToken = url.searchParams.get("purchaseToken") ?? url.searchParams.get("purchase_token");
        const queryOrderId = url.searchParams.get("orderId") ?? url.searchParams.get("order_id");
        const queryAdjust = url.searchParams.get("adjustQuota") ?? url.searchParams.get("adjust_quota");
        const queryAll = url.searchParams.get("all") ?? url.searchParams.get("clearAll");
        const queryResetQuotas = url.searchParams.get("resetQuotas") ?? url.searchParams.get("reset_quotas");
        const queryConsumeOnPlay = url.searchParams.get("consumeOnPlay") ?? url.searchParams.get("consume_on_play");
        const queryConsumeCanceled = url.searchParams.get("consumeCanceled") ?? url.searchParams.get("consume_canceled");
        const all = safeBody.all === true || safeBody.clearAll === true || queryAll === "true";
        const resetQuotas = safeBody.resetQuotas === true || safeBody.reset_quotas === true || queryResetQuotas === "true";
        const consumeOnPlay =
          safeBody.consumeOnPlay === true ||
          safeBody.consume_on_play === true ||
          queryConsumeOnPlay === "true";
        const consumeCanceled =
          safeBody.consumeCanceled !== false &&
          safeBody.consume_canceled !== false &&
          queryConsumeCanceled !== "false";

        const logIds = [
          ...(Array.isArray(safeBody.logIds) ? safeBody.logIds : []),
          ...(Array.isArray(safeBody.ids) ? safeBody.ids : []),
          ...(safeBody.logId !== undefined ? [safeBody.logId] : []),
          ...(safeBody.id !== undefined ? [safeBody.id] : []),
          ...(queryLogId ? [queryLogId] : []),
        ];
        const pendingIds = [
          ...(Array.isArray(safeBody.pendingIds) ? safeBody.pendingIds : []),
          ...(safeBody.pendingId !== undefined ? [safeBody.pendingId] : []),
          ...(url.searchParams.get("pendingId") ? [url.searchParams.get("pendingId")] : []),
        ];
        const purchaseIds = [
          ...(Array.isArray(safeBody.purchaseIds) ? safeBody.purchaseIds : []),
          ...(safeBody.purchaseId !== undefined ? [safeBody.purchaseId] : []),
          ...(queryPurchaseId ? [queryPurchaseId] : []),
        ];
        const purchaseTokens = [
          ...(Array.isArray(safeBody.purchaseTokens) ? safeBody.purchaseTokens : []),
          ...(safeBody.purchaseToken ? [safeBody.purchaseToken] : []),
          ...(safeBody.purchase_token ? [safeBody.purchase_token] : []),
          ...(queryToken ? [queryToken] : []),
        ];
        const orderId = String(safeBody.orderId ?? safeBody.order_id ?? queryOrderId ?? "").trim() || null;
        const userKey = String(safeBody.userKey ?? safeBody.user_key ?? url.searchParams.get("userKey") ?? "").trim() || null;
        const adjustQuota =
          safeBody.adjustQuota === true ||
          safeBody.adjust_quota === true ||
          queryAdjust === "true";

        const playConsumeResults = [];
        let playConsumedCount = 0;
        let playConsumeFailedCount = 0;
        let stillUnconsumedCount = 0;

        const preTargets = !all
          ? await resolveAdminPurchaseTargetsFromDb(env.DB, {
              logIds,
              pendingIds,
              purchaseIds,
              purchaseTokens,
              orderId,
              userKey,
              limit: 50,
            }).catch(() => [])
          : [];

        if (consumeOnPlay && preTargets.length > 0) {
          for (const target of preTargets) {
            const tok = target?.purchase_token ? String(target.purchase_token).trim() : "";
            const sku = target?.sku ? String(target.sku).trim() : "";
            const isSynthetic = !tok || tok.startsWith("order:");
            if (isSynthetic || !sku || target?.product_type === "subscription") continue;
            if (isPurchasePending(target?.purchase_state)) continue;
            const isConsumed = normalizeConsumptionState(target?.consumption_state).isConsumed;
            if (isConsumed) continue;
            const isCanceled = target?.status === "canceled" || isPurchaseCanceled(target?.purchase_state);
            if (isCanceled && !consumeCanceled) continue;

            try {
              const cons = await consumeGooglePlayProductPurchase(env, { sku, purchaseToken: tok });
              playConsumedCount += 1;
              playConsumeResults.push({
                purchaseId: target.__purchaseId ?? null,
                grantLogId: target.__grantLogId ?? null,
                sku: cons.sku || sku,
                purchaseTokenMasked: maskPurchaseToken(tok),
                status: cons.alreadyConsumed ? "already_consumed" : "consumed",
              });
            } catch (playErr) {
              playConsumeFailedCount += 1;
              playConsumeResults.push({
                purchaseId: target.__purchaseId ?? null,
                grantLogId: target.__grantLogId ?? null,
                sku,
                purchaseTokenMasked: maskPurchaseToken(tok),
                status: "consume_failed",
                error: playErr instanceof Error ? playErr.message : String(playErr),
              });
            }
          }
        } else if (!consumeOnPlay && preTargets.length > 0) {
          for (const target of preTargets) {
            const tok = target?.purchase_token ? String(target.purchase_token).trim() : "";
            const isSynthetic = !tok || tok.startsWith("order:");
            const isCanceled = target?.status === "canceled" || isPurchaseCanceled(target?.purchase_state);
            const isConsumed = normalizeConsumptionState(target?.consumption_state).isConsumed;
            if (!isSynthetic && target?.product_type !== "subscription" && !isCanceled && !isConsumed) {
              stillUnconsumedCount += 1;
            }
          }
        }

        const result = await deletePurchaseHistoryLogsFromDb(env.DB, {
          logIds,
          pendingIds,
          purchaseIds,
          purchaseTokens,
          orderId,
          userKey,
          adjustQuota,
          all,
          resetQuotas,
        });

        if (!result.isClearAll && result.deletedCount === 0) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_LOG_NOT_FOUND",
              error: "삭제할 결제 내역을 찾을 수 없습니다.",
            },
            404
          );
        }

        return jsonResponse(
          {
            ok: true,
            consumeOnPlay,
            ...(consumeOnPlay
              ? {
                  playConsumeSummary: {
                    attemptedCount: playConsumeResults.length,
                    consumedCount: playConsumedCount,
                    failedCount: playConsumeFailedCount,
                  },
                  playConsumeResults,
                }
              : stillUnconsumedCount > 0
                ? {
                    stillUnconsumedCount,
                    unconsumedWarning:
                      "DB 기록만 삭제되었으며 Google Play 미소비 토큰은 스토어 캐시에 남아 재유입될 수 있습니다. 함께 정리하려면 consumeOnPlay: true 또는 POST /api/admin/iap/purchases/cleanup을 사용해 주세요.",
                  }
                : {}),
            ...result,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            ...(err && typeof err === "object" && err.code ? { code: err.code } : {}),
            error: status !== 500 ? err.message : "결제 내역 삭제 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    const adminIapPurchaseByIdMatch = url.pathname.match(
      /^\/api\/admin\/iap\/purchases(?:\/unconsumed)?\/(-?\d+)$/
    );
    if (adminIapPurchaseByIdMatch && request.method === "DELETE") {
      try {
        const logId = Number(adminIapPurchaseByIdMatch[1]);
        const body = await request.json().catch(() => ({}));
        const safeBody = body && typeof body === "object" && !Array.isArray(body) ? body : {};
        const queryAdjust = url.searchParams.get("adjustQuota") ?? url.searchParams.get("adjust_quota");
        const adjustQuota =
          safeBody.adjustQuota === true ||
          safeBody.adjust_quota === true ||
          queryAdjust === "true";

        const result = await deletePurchaseHistoryLogsFromDb(env.DB, {
          logIds: [logId],
          adjustQuota,
        });

        if (result.deletedCount === 0) {
          return jsonResponse(
            {
              ok: false,
              code: "PURCHASE_LOG_NOT_FOUND",
              error: `결제 내역(id: ${logId})을 찾을 수 없습니다.`,
            },
            404
          );
        }

        return jsonResponse(
          {
            ok: true,
            ...result,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            ...(err && typeof err === "object" && err.code ? { code: err.code } : {}),
            error: status !== 500 ? err.message : "결제 내역 삭제 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    const adminIapRuleMatch = url.pathname.match(/^\/api\/admin\/iap\/rules\/([^/]+)$/);
    if (adminIapRuleMatch && (request.method === "PUT" || request.method === "POST" || request.method === "PATCH")) {
      try {
        const sku = decodeURIComponent(adminIapRuleMatch[1]).trim();
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }
        const allowUnknownSku =
          body.allowUnknownSku === true || body.allow_unknown_sku === true;
        if (!allowUnknownSku) {
          const products = await listIapProductsFromDb(env.DB, { activeOnly: false }).catch(() => []);
          if (products.length > 0) {
            const catalogIndex = buildIapCatalogKeyIndex(products);
            if (!catalogIndex.has(sku)) {
              return jsonResponse(
                {
                  ok: false,
                  code: "IAP_RULE_SKU_NOT_FOUND",
                  error: `동기화된 상품 카탈로그(iap_products)에 존재하지 않는 SKU/옵션 ID입니다: ${sku}. 먼저 Google Play 상품 동기화를 실행하거나 올바른 SKU/purchaseOptionId/basePlanId를 입력해 주세요.`,
                },
                400
              );
            }
          }
        }
        const saved = await upsertIapProductRuleInDb(env.DB, {
          sku,
          quotaKey: body.quotaKey ?? body.quota_key ?? "default",
          grantType: body.grantType ?? body.grant_type ?? "count",
          grantCount: body.grantCount ?? body.grant_count ?? 0,
          unlimitedDays: body.unlimitedDays ?? body.unlimited_days ?? 0,
          isActive: body.isActive ?? body.is_active ?? true,
          description: body.description ?? "",
        });
        await reloadIapMemoryCacheFromDb(env).catch(() => null);
        return jsonResponse(
          {
            ok: true,
            rule: saved,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "상품 지급 규칙을 저장하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (adminIapRuleMatch && request.method === "DELETE") {
      try {
        const sku = decodeURIComponent(adminIapRuleMatch[1]).trim();
        const deleted = await deleteIapProductRuleFromDb(env.DB, sku);
        if (!deleted) {
          return jsonResponse({ ok: false, error: `규칙(${sku})을 찾을 수 없습니다.` }, 404);
        }
        await reloadIapMemoryCacheFromDb(env).catch(() => null);
        return jsonResponse({ ok: true, deleted: true, sku });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "상품 지급 규칙을 삭제하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/admin/ad-mode" ||
        url.pathname === "/api/admin/ads/config" ||
        url.pathname === "/api/admin/ad-config") &&
      request.method === "GET"
    ) {
      try {
        const forceFresh = url.searchParams.get("fresh") === "true";
        const { config, source } = await getAdModeConfigCached(env, { forceFresh });
        return jsonResponse(
          {
            ok: true,
            apiVersion: API_VERSION,
            source,
            ...config,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "광고 모드 설정을 조회하는 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      (url.pathname === "/api/admin/ad-mode" ||
        url.pathname === "/api/admin/ads/config" ||
        url.pathname === "/api/admin/ad-config") &&
      (request.method === "PUT" || request.method === "PATCH" || request.method === "POST")
    ) {
      try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const updatedBy = adminAuth?.sub || adminAuth?.userKey || "admin";
        const config = await updateAdModeConfigInDb(env.DB, body, updatedBy);
        setAdModeConfigMemory(env, config);

        return jsonResponse(
          {
            ok: true,
            message: config.enabled
              ? "광고 모드가 활성화(ON)되었습니다."
              : "광고 모드가 비활성화(OFF)되었습니다.",
            source: "d1",
            ...config,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "광고 모드 설정을 저장하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    const userAdModeMatch = url.pathname.match(/^\/api\/admin\/users\/([^/]+)\/ad-mode$/);
    const isAdminUserAdModePath =
      url.pathname === "/api/admin/users/ad-mode" || Boolean(userAdModeMatch);

    if (isAdminUserAdModePath && request.method === "GET") {
      try {
        let pathUserKey = "";
        if (userAdModeMatch) {
          try {
            pathUserKey = decodeURIComponent(userAdModeMatch[1]).trim();
          } catch {
            return jsonResponse(
              { ok: false, error: "유효하지 않은 userKey 경로 인코딩입니다." },
              400
            );
          }
        }
        const queryUserKey = String(
          url.searchParams.get("userKey") ?? url.searchParams.get("user_key") ?? ""
        ).trim();
        const userKey = pathUserKey || queryUserKey;
        if (!userKey || userKey.length > 200) {
          return jsonResponse({ ok: false, error: "조회할 사용자의 userKey가 필요합니다." }, 400);
        }
        const forceFresh = url.searchParams.get("fresh") === "true";
        const [globalRes, userState] = await Promise.all([
          getAdModeConfigCached(env, { forceFresh }),
          getUserAdModeCached(env, userKey, { forceFresh }),
        ]);
        const globalAdModeEnabled = Boolean(globalRes.config.enabled);
        const adModeEnabled = Boolean(userState.adModeEnabled);
        return jsonResponse(
          {
            ok: true,
            userKey,
            adModeEnabled,
            globalAdModeEnabled,
            effectiveAdModeEnabled: Boolean(globalAdModeEnabled && adModeEnabled),
            exists: Boolean(userState.exists),
            source: userState.source,
            updatedAt: userState.updatedAt || null,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "사용자 광고 모드 조회 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (
      isAdminUserAdModePath &&
      (request.method === "PUT" || request.method === "PATCH" || request.method === "POST")
    ) {
      try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }
        let pathUserKey = "";
        if (userAdModeMatch) {
          try {
            pathUserKey = decodeURIComponent(userAdModeMatch[1]).trim();
          } catch {
            return jsonResponse(
              { ok: false, error: "유효하지 않은 userKey 경로 인코딩입니다." },
              400
            );
          }
        }
        const queryUserKey = String(
          url.searchParams.get("userKey") ?? url.searchParams.get("user_key") ?? ""
        ).trim();
        const userKey = String(
          body.userKey ?? body.user_key ?? pathUserKey ?? queryUserKey ?? ""
        ).trim();
        if (!userKey || userKey.length > 200) {
          return jsonResponse({ ok: false, error: "변경할 사용자의 userKey가 필요합니다." }, 400);
        }
        const rawEnabled =
          body.adModeEnabled !== undefined
            ? body.adModeEnabled
            : body.ad_mode_enabled !== undefined
              ? body.ad_mode_enabled
              : body.enabled;
        if (rawEnabled === undefined) {
          return jsonResponse(
            { ok: false, error: "adModeEnabled(또는 enabled) boolean 값이 필요합니다." },
            400
          );
        }

        const updatedState = await updateUserAdModeInDb(env.DB, userKey, rawEnabled);
        setUserAdModeMemory(env, userKey, updatedState);
        const globalRes = await getAdModeConfigCached(env).catch(() => null);
        const globalAdModeEnabled = Boolean(globalRes?.config?.enabled);

        return jsonResponse(
          {
            ok: true,
            message: updatedState.adModeEnabled
              ? "사용자 광고 모드가 활성화(ON)되었습니다."
              : "사용자 광고 모드가 비활성화(OFF)되었습니다.",
            userKey: updatedState.userKey,
            adModeEnabled: updatedState.adModeEnabled,
            globalAdModeEnabled,
            effectiveAdModeEnabled: Boolean(globalAdModeEnabled && updatedState.adModeEnabled),
            source: "d1",
            updatedAt: updatedState.updatedAt || null,
          },
          200,
          { "Cache-Control": "no-store" }
        );
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error:
              status !== 500
                ? err.message
                : "사용자 광고 모드 설정을 저장하는 중 오류가 발생했습니다.",
            ...(status === 500 ? { detail: err instanceof Error ? err.message : String(err) } : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/submit" && request.method === "POST") {
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const userKey = extractUserKey(request, body, "", auth);
        const questionId = String(body.questionId ?? body.question_id ?? "").trim();
        const selectedOption = String(
          body.selectedOption ?? body.selected_option ?? ""
        ).trim();
        const selectedIndex = body.selectedIndex ?? body.selected_index;
        const hasSelectedIndex =
          selectedIndex !== undefined &&
          selectedIndex !== null &&
          String(selectedIndex).trim() !== "";
        const solveMode = resolveSubmissionSolveMode(body, url);
        const rawSource = String(body.source ?? "android").trim().toLowerCase();
        const source = rawSource === "web" ? "web" : "android";
        const rawQuizDay = body.day ?? body.quizDay ?? body.quiz_day;
        const parsedQuizDay =
          rawQuizDay === undefined || rawQuizDay === null || String(rawQuizDay).trim() === ""
            ? null
            : Number(rawQuizDay);
        if (
          parsedQuizDay !== null &&
          (!Number.isInteger(parsedQuizDay) || parsedQuizDay < 1 || parsedQuizDay > 365)
        ) {
          return jsonResponse({ ok: false, error: "day는 1 이상 365 이하의 정수여야 합니다." }, 400);
        }

        if (!userKey || !questionId || (!selectedOption && !hasSelectedIndex)) {
          return jsonResponse(
            {
              ok: false,
              error: "userKey(또는 로그인 토큰), questionId, selectedOption 값이 필요합니다.",
            },
            400
          );
        }

        if (!env.DB) {
          return jsonResponse(
            {
              ok: false,
              error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
            },
            500
          );
        }

        let preloadedQuestions = null;
        if (Array.isArray(cachedQuestionsBundleSnapshot?.questions)) {
          preloadedQuestions = cachedQuestionsBundleSnapshot.questions;
        } else {
          const { kv: availableKv } = resolveKvBinding(env);
          if (availableKv && typeof availableKv.get === "function") {
            const bundleRes = await getKvQuestionsBundleCached(env, ctx).catch(() => null);
            if (Array.isArray(bundleRes?.questions)) {
              preloadedQuestions = bundleRes.questions;
            }
          }
        }

        const submitRes = await submitSingleQuizAnswerInDb(env.DB, {
          userKey,
          questionId,
          selectedOption,
          selectedIndex,
          source,
          quizDay: parsedQuizDay,
          preloadedQuestions,
        });

        const rawFallbackNickname = String(body.nickname ?? body.nickName ?? "")
          .trim()
          .replace(/\s+/g, " ")
          .slice(0, 20);
        const explicitDisplayName = String(
          body.displayName ?? body.display_name ?? auth.email ?? ""
        ).trim();
        const useFallbackNickname =
          !auth.authenticated && !explicitDisplayName && Boolean(rawFallbackNickname);
        const displayName = explicitDisplayName || (useFallbackNickname ? rawFallbackNickname : null);
        const rank = await recordRankActivityInDb(env.DB, {
          userKey,
          items: [
            {
              questionId: submitRes.questionId,
              category: submitRes.category,
              isCorrect: submitRes.isCorrect,
            },
          ],
          solveMode,
          displayName,
          fallbackDisplayNameOnlyIfEmpty: useFallbackNickname,
        }).catch(() => null);

        return jsonResponse({
          ok: true,
          id: submitRes.submissionId,
          userKey,
          questionId: submitRes.questionId,
          category: submitRes.category,
          selectedIndex: submitRes.selectedIndex,
          correctIndex: submitRes.correctIndex,
          isCorrect: submitRes.isCorrect,
          solveMode,
          ...(auth.sub ? { sub: auth.sub, email: auth.email } : {}),
          ...(rank ? { rank } : {}),
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "요청 처리 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (
      (url.pathname === "/api/quiz/days/progress" ||
        url.pathname === "/api/submissions/days") &&
      request.method === "GET"
    ) {
      if (!env.DB) {
        return jsonResponse(
          { ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const queryUserKey = (
          url.searchParams.get("userKey") ??
          url.searchParams.get("user_key") ??
          ""
        ).trim();
        const userKey = extractUserKey(request, { userKey: queryUserKey }, "", auth);
        if (!userKey) {
          return jsonResponse(
            {
              ok: false,
              error:
                "userKey 쿼리 파라미터 또는 Authorization: Bearer <Supabase JWT> 헤더가 필요합니다.",
            },
            400
          );
        }

        const categoryParam = url.searchParams.get("category") ?? "essential";
        const rawLimit =
          url.searchParams.get("limit") ??
          url.searchParams.get("totalPerDay") ??
          url.searchParams.get("perDay");
        let totalPerDay = 5;
        if (rawLimit !== null && rawLimit.trim() !== "") {
          const parsedLimit = Number(rawLimit);
          if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
            return jsonResponse(
              { ok: false, error: "limit 파라미터는 1 이상 50 이하의 정수여야 합니다." },
              400
            );
          }
          totalPerDay = parsedLimit;
        }

        const progress = await getQuizDaysProgressFromDb(env.DB, userKey, {
          category: categoryParam,
          totalPerDay,
        });

        return jsonResponse({
          ok: true,
          ...progress,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error:
              status !== 500
                ? err.message
                : "일차별 풀이 진행도를 조회하는 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (
      url.pathname === "/api/submissions/reset" &&
      (request.method === "POST" || request.method === "DELETE")
    ) {
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }
        if (!env.DB) {
          return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
        }

        let body = {};
        const rawText = await request.text();
        if (rawText.trim()) {
          try {
            const parsed = JSON.parse(rawText);
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
              return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
            }
            body = parsed;
          } catch {
            return jsonResponse({ ok: false, error: "요청 본문이 올바른 JSON 형식이 아닙니다." }, 400);
          }
        }

        const queryDay = url.searchParams.get("day") ?? url.searchParams.get("quizDay") ?? url.searchParams.get("quiz_day");
        const queryCategory = url.searchParams.get("category");
        const queryIdsRaw = url.searchParams.get("questionIds") ?? url.searchParams.get("question_ids") ?? "";
        const queryQuestionIds = queryIdsRaw
          ? queryIdsRaw.split(",").map((id) => id.trim()).filter(Boolean)
          : [];
        const queryUserKey = (url.searchParams.get("userKey") ?? url.searchParams.get("user_key") ?? "").trim();

        const rawQuizDay = body.day ?? body.quizDay ?? body.quiz_day ?? queryDay;
        const rawCategory = body.category ?? queryCategory ?? null;
        const bodyRawIds = body.questionIds ?? body.question_ids ?? body.ids ?? (body.questionId ?? body.question_id ? [body.questionId ?? body.question_id] : undefined);
        const questionIds = Array.isArray(bodyRawIds)
          ? bodyRawIds
          : bodyRawIds !== undefined
            ? [bodyRawIds]
            : queryQuestionIds;

        const userKey = extractUserKey(
          request,
          { ...body, userKey: body.userKey ?? body.user_key ?? queryUserKey },
          "",
          auth
        );
        if (!userKey) {
          return jsonResponse(
            { ok: false, error: "userKey(또는 로그인 토큰) 값이 필요합니다." },
            400
          );
        }

        const result = await resetUserSubmissionsInDb(env.DB, userKey, {
          questionIds,
          quizDay: rawQuizDay,
          category: rawCategory,
        });

        return jsonResponse({
          ok: true,
          reset: true,
          userKey: result.userKey,
          ...(result.day !== null ? { day: result.day } : {}),
          ...(result.category ? { category: result.category } : {}),
          deletedCount: result.deletedCount,
          questionIds: result.questionIds,
          message: "제출한 답안이 초기화되었습니다. 문제를 다시 풀 수 있습니다.",
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "제출 답안 초기화 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    const submissionDeleteMatch = url.pathname.match(/^\/api\/submissions\/([^/]+)$/);
    if (submissionDeleteMatch && request.method === "DELETE") {
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }
        if (!env.DB) {
          return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
        }

        let questionId;
        try {
          questionId = decodeURIComponent(submissionDeleteMatch[1]).trim();
        } catch {
          return jsonResponse({ ok: false, error: "잘못된 문항 ID입니다." }, 400);
        }
        if (!questionId) {
          return jsonResponse({ ok: false, error: "문항 ID가 필요합니다." }, 400);
        }

        const userKey = extractUserKey(request, {}, "", auth);
        if (!userKey) {
          return jsonResponse({ ok: false, error: "userKey(또는 로그인 토큰) 값이 필요합니다." }, 400);
        }
        const result = await deleteWrongSubmissionsForQuestionsFromDb(env.DB, userKey, [questionId]);
        return jsonResponse({
          ok: true,
          deletedCount: result.deletedCount,
          questionIds: result.questionIds,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "오답 기록 삭제 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/submissions" && request.method === "GET") {
      if (!env.DB) {
        return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }
        if (!auth.authenticated || !auth.sub) {
          return jsonResponse(
            {
              ok: false,
              error: "Authorization: Bearer <Supabase JWT> 헤더가 필요합니다.",
            },
            401
          );
        }

        const rawDay =
          url.searchParams.get("day") ??
          url.searchParams.get("quizDay") ??
          url.searchParams.get("quiz_day");
        const rawCategory = url.searchParams.get("category");
        const rawOnlyWrong =
          url.searchParams.get("onlyWrong") ?? url.searchParams.get("only_wrong");
        const onlyWrongNormalized = String(rawOnlyWrong ?? "").trim().toLowerCase();
        const onlyWrong =
          onlyWrongNormalized === "true" ||
          onlyWrongNormalized === "1" ||
          onlyWrongNormalized === "yes";

        let questionsOptionsMap = null;
        const bundleRes = await getKvQuestionsBundleCached(env, ctx).catch(() => null);
        if (Array.isArray(bundleRes?.questions) && bundleRes.questions.length > 0) {
          questionsOptionsMap = new Map();
          for (const q of bundleRes.questions) {
            const qId = String(q?.id ?? "").trim();
            if (qId && Array.isArray(q.options)) {
              questionsOptionsMap.set(qId, q.options);
            }
          }
        }

        const submissions = await getUserSubmissionsFromDb(env.DB, auth.sub, {
          day: rawDay,
          category: rawCategory,
          onlyWrong,
          questionsOptionsMap,
        });

        return jsonResponse({
          ok: true,
          submissions,
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error:
              status !== 500
                ? err.message
                : "제출 이력을 조회하는 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    if (url.pathname === "/api/submissions" && request.method === "DELETE") {
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }
        if (!env.DB) {
          return jsonResponse({ ok: false, error: "D1 바인딩(DB)이 연결되어 있지 않습니다." }, 500);
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }
        const rawIds = body.questionIds ?? body.question_ids ?? body.ids;
        if (!Array.isArray(rawIds)) {
          return jsonResponse({ ok: false, error: "questionIds 배열이 필요합니다." }, 400);
        }

        const userKey = extractUserKey(request, body, "", auth);
        if (!userKey) {
          return jsonResponse({ ok: false, error: "userKey(또는 로그인 토큰) 값이 필요합니다." }, 400);
        }
        const result = await deleteWrongSubmissionsForQuestionsFromDb(env.DB, userKey, rawIds);
        return jsonResponse({
          ok: true,
          deletedCount: result.deletedCount,
          questionIds: result.questionIds,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "오답 기록 삭제 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    if (url.pathname === "/api/grade" && request.method === "POST") {
      if (!env.DB) {
        return jsonResponse(
          {
            ok: false,
            error: "D1 바인딩(DB)이 연결되어 있지 않습니다.",
          },
          500
        );
      }
      try {
        const auth = await resolveRequestAuth(request, env);
        if (auth.error) {
          return jsonResponse({ ok: false, error: auth.error }, 401);
        }

        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object" || Array.isArray(body)) {
          return jsonResponse({ ok: false, error: "JSON 객체 형식의 요청 본문이 필요합니다." }, 400);
        }

        const userKey = extractUserKey(request, body, "", auth);
        if (!userKey) {
          return jsonResponse(
            { ok: false, error: "userKey(또는 로그인 토큰) 값이 필요합니다." },
            400
          );
        }

        const solveMode = resolveSubmissionSolveMode(body, url);
        const rawSource = String(body.source ?? "android").trim().toLowerCase();
        const source = rawSource === "web" ? "web" : "android";
        const rawQuizDay = body.day ?? body.quizDay ?? body.quiz_day;
        const parsedQuizDay = rawQuizDay === undefined || rawQuizDay === null || String(rawQuizDay).trim() === ""
          ? null
          : Number(rawQuizDay);
        if (
          parsedQuizDay !== null &&
          (!Number.isInteger(parsedQuizDay) || parsedQuizDay < 1 || parsedQuizDay > 365)
        ) {
          return jsonResponse({ ok: false, error: "day는 1 이상 365 이하의 정수여야 합니다." }, 400);
        }

        let preloadedQuestions = null;
        if (Array.isArray(cachedQuestionsBundleSnapshot?.questions)) {
          preloadedQuestions = cachedQuestionsBundleSnapshot.questions;
        } else {
          const { kv: availableKv } = resolveKvBinding(env);
          if (availableKv && typeof availableKv.get === "function") {
            const bundleRes = await getKvQuestionsBundleCached(env, ctx).catch(() => null);
            if (Array.isArray(bundleRes?.questions)) {
              preloadedQuestions = bundleRes.questions;
            }
          }
        }

        const gradeResult = await gradeQuizSetInDb(env.DB, {
          userKey,
          answers: body.answers,
          source,
          quizDay: parsedQuizDay,
          preloadedQuestions,
        });
        const { answeredItems, ...publicGradeResult } = gradeResult;

        const rawFallbackNickname = String(body.nickname ?? body.nickName ?? "")
          .trim()
          .replace(/\s+/g, " ")
          .slice(0, 20);
        const explicitDisplayName = String(
          body.displayName ?? body.display_name ?? auth.email ?? ""
        ).trim();
        const useFallbackNickname = !auth.authenticated && !explicitDisplayName && Boolean(rawFallbackNickname);
        const displayName = explicitDisplayName || (useFallbackNickname ? rawFallbackNickname : null);
        const rank = await recordRankActivityInDb(env.DB, {
          userKey,
          answeredCount: gradeResult.answeredCount,
          correctCount: gradeResult.correctCount,
          items: answeredItems,
          solveMode,
          displayName,
          fallbackDisplayNameOnlyIfEmpty: useFallbackNickname,
        }).catch(() => null);

        return jsonResponse({
          ok: true,
          userKey,
          solveMode,
          ...(auth.sub ? { sub: auth.sub, email: auth.email } : {}),
          ...publicGradeResult,
          ...(rank ? { rank } : {}),
        });
      } catch (err) {
        const status =
          err && typeof err === "object" && typeof err.status === "number" ? err.status : 500;
        return jsonResponse(
          {
            ok: false,
            error: status !== 500 ? err.message : "일괄 채점 처리 중 오류가 발생했습니다.",
            ...(status === 500
              ? { detail: err instanceof Error ? err.message : String(err) }
              : {}),
          },
          status
        );
      }
    }

    return jsonResponse({ ok: false, error: "Not found" }, 404);
  },

  async scheduled(controller, env, ctx) {
    const isDue = (config, nowMs) => {
      if (!config?.enabled) return false;
      const intervalMs = config.intervalMinutes * 60 * 1000;
      const graceMs = Math.min(15 * 1000, Math.floor(intervalMs / 4));
      const lastRunMs = config.lastRunAt ? Date.parse(config.lastRunAt) : NaN;
      const rawNextRunMs = config.nextRunAt ? Date.parse(config.nextRunAt) : NaN;
      const expectedNextRunMs = Number.isFinite(lastRunMs) ? lastRunMs + intervalMs : NaN;
      const nextRunMs =
        Number.isFinite(rawNextRunMs) && Number.isFinite(expectedNextRunMs)
          ? Math.min(rawNextRunMs, expectedNextRunMs)
          : Number.isFinite(rawNextRunMs)
            ? rawNextRunMs
            : expectedNextRunMs;
      return !(Number.isFinite(nextRunMs) && nowMs + graceMs < nextRunMs);
    };

    const isLockedRunning = (config, nowMs) => {
      if (config?.lastStatus !== "running" || !config?.updatedAt) return false;
      const updatedMs = Date.parse(
        config.updatedAt.endsWith("Z") ? config.updatedAt : `${config.updatedAt.replace(" ", "T")}Z`
      );
      return Number.isFinite(updatedMs) && nowMs - updatedMs < 10 * 60 * 1000;
    };

    const runAiQuestionAutoTask = async (config) => {
      const nowMs = Date.now();
      if (!isDue(config, nowMs)) return;

      await ensureQuestionsSchema(env.DB);
      const lock = await tryAcquireAiAutoRunLock(env.DB);
      if (!lock.acquired) return;

      const nowIso = new Date(nowMs).toISOString();
      const nextRunAt = new Date(nowMs + config.intervalMinutes * 60 * 1000).toISOString();

      try {
        const result = await generateAndInsertAiQuestions(env.DB, env, {
          count: config.count,
          optionalTopic: config.topic,
          optionalLevel: config.level,
          category: config.category,
          model: config.model,
          defaultAuthorKey: "ai-auto-scheduler",
          ctx,
        });

        const savedCfg = await recordAiAutoRunResultInDb(env.DB, {
          lastRunAt: nowIso,
          nextRunAt,
          lastStatus: "success",
          lastGeneratedCount: result.generatedCount,
          lastError: null,
        });
        await updateAutoConfigsBundleInKv(env, ctx, { ai: savedCfg }).catch(() => {});
      } catch (err) {
        const errCfg = await recordAiAutoRunResultInDb(env.DB, {
          lastRunAt: nowIso,
          nextRunAt,
          lastStatus: "error",
          lastGeneratedCount: 0,
          lastError: err instanceof Error ? err.message : String(err),
        }).catch(() => null);
        if (errCfg) {
          await updateAutoConfigsBundleInKv(env, ctx, { ai: errCfg }).catch(() => {});
        }
      }
    };

    const runStudyInfoAutoTask = async (config) => {
      const nowMs = Date.now();
      if (!isDue(config, nowMs) || isLockedRunning(config, nowMs)) return;

      const nowIso = new Date(nowMs).toISOString();
      const nextRunAt = new Date(nowMs + config.intervalMinutes * 60 * 1000).toISOString();

      try {
        const targets = await getQuestionsMissingStudyInfoFromKvOrDb(env, config.batchSize, ctx);
        if (targets.length === 0) {
          await ensureQuestionsSchema(env.DB);
          const savedCfg = await recordStudyInfoAutoRunResultInDb(env.DB, {
            lastRunAt: nowIso,
            nextRunAt,
            lastStatus: "success",
            lastUpdatedCount: 0,
            lastError: null,
          });
          await updateAutoConfigsBundleInKv(env, ctx, { studyInfo: savedCfg }).catch(() => {});
          return;
        }

        await ensureQuestionsSchema(env.DB);
        const lock = await tryAcquireStudyInfoAutoRunLock(env.DB);
        if (!lock.acquired) return;

        const result = await generateStudyInfoWithGemini(env.DB, env, targets, config.model, {
          ctx,
        });
        const savedCfg = await recordStudyInfoAutoRunResultInDb(env.DB, {
          lastRunAt: nowIso,
          nextRunAt,
          lastStatus: "success",
          lastUpdatedCount: result.generatedCount,
          lastError: null,
        });
        await updateAutoConfigsBundleInKv(env, ctx, { studyInfo: savedCfg }).catch(() => {});
      } catch (err) {
        const errCfg = await recordStudyInfoAutoRunResultInDb(env.DB, {
          lastRunAt: nowIso,
          nextRunAt,
          lastStatus: "error",
          lastUpdatedCount: 0,
          lastError: err instanceof Error ? err.message : String(err),
        }).catch(() => null);
        if (errCfg) {
          await updateAutoConfigsBundleInKv(env, ctx, { studyInfo: errCfg }).catch(() => {});
        }
      }
    };

    const runGlossaryAutoTask = async (config) => {
      const nowMs = Date.now();
      if (!isDue(config, nowMs) || isLockedRunning(config, nowMs)) return;

      const nowIso = new Date(nowMs).toISOString();
      const nextRunAt = new Date(nowMs + config.intervalMinutes * 60 * 1000).toISOString();

      const lastRunMs = config.lastRunAt ? Date.parse(config.lastRunAt) : NaN;
      const sinceUpdatedAt = Number.isFinite(lastRunMs)
        ? new Date(lastRunMs - 5 * 60 * 1000).toISOString().slice(0, 19).replace("T", " ")
        : null;

      try {
        let extractedCount = 0;
        if (config.extractFromQuestions !== false) {
          const [questionsRes, existingGlossarySet] = await Promise.all([
            getQuestionsKvWithUnsyncedDelta(env, ctx),
            getExistingGlossaryNormalizedSetFromKv(env, ctx),
          ]);
          const preloadedQuestions = Array.isArray(questionsRes?.questions)
            ? questionsRes.questions
            : null;
          let offset = 0;
          const pageLimit = 1000;
          while (offset < 10000) {
            const scanRes = await extractAndRegisterGlossaryTermsFromAllQuestionsInDb(env.DB, {
              limit: pageLimit,
              offset,
              dryRun: false,
              sinceUpdatedAt,
              preloadedQuestions,
              existingNormalizedSet: existingGlossarySet,
            });
            extractedCount += scanRes.newlyRegisteredCount;
            if (scanRes.scannedQuestions < pageLimit) break;
            offset += pageLimit;
          }
        }

        const targets = await getGlossaryTermsMissingDescriptionFromKvOrDb(
          env,
          config.batchSize,
          ctx
        );
        if (targets.length === 0) {
          if (extractedCount > 0) {
            await recordGlossaryMutationInKv(env, ctx, {
              action: "glossary_cron_extract",
              fullRefresh: true,
              syncedBy: "cron",
            });
          }
          await ensureQuestionsSchema(env.DB);
          const savedCfg = await recordGlossaryAutoRunResultInDb(env.DB, {
            lastRunAt: nowIso,
            nextRunAt,
            lastStatus: "success",
            lastExtractedCount: extractedCount,
            lastUpdatedCount: 0,
            lastError: null,
          });
          await updateAutoConfigsBundleInKv(env, ctx, { glossary: savedCfg }).catch(() => {});
          return;
        }

        await ensureQuestionsSchema(env.DB);
        const lock = await tryAcquireGlossaryAutoRunLock(env.DB);
        if (!lock.acquired) return;

        const genRes = await generateGlossaryDescriptionsBatchWithGemini(
          env.DB,
          env,
          targets,
          config.model,
          { ctx }
        );
        if (extractedCount > 0 || Number(genRes.generatedCount ?? 0) > 0) {
          await recordGlossaryMutationInKv(env, ctx, {
            action: "glossary_cron_generate",
            fullRefresh: true,
            syncedBy: "cron",
          });
        }
        const savedCfg = await recordGlossaryAutoRunResultInDb(env.DB, {
          lastRunAt: nowIso,
          nextRunAt,
          lastStatus: "success",
          lastExtractedCount: extractedCount,
          lastUpdatedCount: genRes.generatedCount,
          lastError: null,
        });
        await updateAutoConfigsBundleInKv(env, ctx, { glossary: savedCfg }).catch(() => {});
      } catch (err) {
        const errCfg = await recordGlossaryAutoRunResultInDb(env.DB, {
          lastRunAt: nowIso,
          nextRunAt,
          lastStatus: "error",
          lastExtractedCount: 0,
          lastUpdatedCount: 0,
          lastError: err instanceof Error ? err.message : String(err),
        }).catch(() => null);
        if (errCfg) {
          await updateAutoConfigsBundleInKv(env, ctx, { glossary: errCfg }).catch(() => {});
        }
      }
    };

    const runAnonymousCleanupAutoTask = async (config) => {
      const nowMs = Date.now();
      if (!isAnonymousCleanupBatchEnabled(env)) return;
      if (!isDue(config, nowMs) || isLockedRunning(config, nowMs)) return;

      await ensureQuestionsSchema(env.DB);
      const lock = await tryAcquireAnonymousCleanupAutoRunLock(env.DB);
      if (!lock.acquired) return;

      const nowIso = new Date(nowMs).toISOString();
      const nextRunAt = new Date(nowMs + config.intervalMinutes * 60 * 1000).toISOString();

      try {
        const result = await executeAnonymousUserCleanupBatch(env.DB, env, {
          inactiveDays: config.inactiveDays,
          batchSize: config.batchSize,
          dryRun: false,
          nowMs,
        });

        const savedCfg = await recordAnonymousCleanupAutoRunResultInDb(env.DB, {
          lastRunAt: nowIso,
          nextRunAt,
          lastStatus:
            result.failedCount > 0 && result.deletedCount === 0 ? "error" : "success",
          lastScannedCount: result.scannedUsers,
          lastDeletedCount: result.deletedCount,
          lastError: result.failedCount > 0 ? `${result.failedCount}건 삭제 실패` : null,
        });
        await updateAutoConfigsBundleInKv(env, ctx, { anonymousCleanup: savedCfg }).catch(() => {});
      } catch (err) {
        const errCfg = await recordAnonymousCleanupAutoRunResultInDb(env.DB, {
          lastRunAt: nowIso,
          nextRunAt,
          lastStatus: "error",
          lastScannedCount: 0,
          lastDeletedCount: 0,
          lastError: err instanceof Error ? err.message : String(err),
        }).catch(() => null);
        if (errCfg) {
          await updateAutoConfigsBundleInKv(env, ctx, { anonymousCleanup: errCfg }).catch(() => {});
        }
      }
    };

    const runTask = async () => {
      if (!env.DB) return;
      if (isStartSyncToKvEnabled(env)) {
        await maybeRunStartupKvSync(env);
      }
      const nowMs = Date.now();
      const cfgRes = await getAutoConfigsBundleCached(env, ctx);
      const configs = cfgRes?.configs || {};

      const aiDue = Boolean(configs.ai && isDue(configs.ai, nowMs) && !isLockedRunning(configs.ai, nowMs));
      const studyDue = Boolean(
        configs.studyInfo &&
          isDue(configs.studyInfo, nowMs) &&
          !isLockedRunning(configs.studyInfo, nowMs)
      );
      const glossaryDue = Boolean(
        configs.glossary &&
          isDue(configs.glossary, nowMs) &&
          !isLockedRunning(configs.glossary, nowMs)
      );
      const anonymousCleanupDue = Boolean(
        isAnonymousCleanupBatchEnabled(env) &&
          configs.anonymousCleanup &&
          isDue(configs.anonymousCleanup, nowMs) &&
          !isLockedRunning(configs.anonymousCleanup, nowMs)
      );

      const rawHour = Number(env?.FCM_REMINDER_KST_HOUR ?? 19);
      const reminderHour = Number.isFinite(rawHour)
        ? Math.min(23, Math.max(0, Math.trunc(rawHour)))
        : 19;
      const kst = getKstDateAndHourInfo(nowMs);
      const shouldPollReminder =
        isFcmConfigured(env) &&
        kst.kstHour >= reminderHour &&
        kst.kstHour < 23 &&
        nowMs - lastDailyReminderCronPollAtMs >= 15 * 60 * 1000;

      if (!aiDue && !studyDue && !glossaryDue && !anonymousCleanupDue && !shouldPollReminder) {
        return;
      }

      const tasks = [];
      if (aiDue) tasks.push(runAiQuestionAutoTask(configs.ai));
      if (studyDue) tasks.push(runStudyInfoAutoTask(configs.studyInfo));
      if (glossaryDue) tasks.push(runGlossaryAutoTask(configs.glossary));
      if (anonymousCleanupDue) tasks.push(runAnonymousCleanupAutoTask(configs.anonymousCleanup));
      if (shouldPollReminder) {
        tasks.push(
          ensureQuestionsSchema(env.DB).then(() => executeDailyQuizReminderPushTask(env))
        );
      }

      await Promise.allSettled(tasks);
    };

    if (ctx && typeof ctx.waitUntil === "function") {
      ctx.waitUntil(runTask());
    } else {
      await runTask();
    }
  },
};
