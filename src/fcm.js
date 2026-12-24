/**
 * Pure Web Crypto FCM HTTP v1 client for Cloudflare Workers & Node 22+.
 * Sends push notifications using a Google Service Account via OAuth2 JWT assertion,
 * caches access tokens per isolate, and strictly serializes all `data` values as strings.
 */

export const DEFAULT_FRONTEND_APP_URL = "https://auction-quiz.unbone80.workers.dev";
const FCM_SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

let cachedTokenEntry = null;

function toBase64Url(input) {
  const bytes =
    input instanceof Uint8Array
      ? input
      : typeof input === "string"
        ? new TextEncoder().encode(input)
        : new Uint8Array(input);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pemToArrayBuffer(pem) {
  const normalized = String(pem || "")
    .replace(/\\n/g, "\n")
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\s+/g, "");
  if (!normalized) {
    throw new Error("FIREBASE_PRIVATE_KEY 형식이 올바르지 않습니다.");
  }
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function resolveFrontendAppOrigin(env) {
  const raw = String(env?.FRONTEND_APP_URL ?? "").trim();
  if (!raw) return DEFAULT_FRONTEND_APP_URL;
  return raw.replace(/\/+$/g, "") || DEFAULT_FRONTEND_APP_URL;
}

export function parseFirebaseServiceAccount(env) {
  const rawJson = String(env?.FIREBASE_SERVICE_ACCOUNT_JSON ?? "").trim();
  if (rawJson) {
    let parsed;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON이 올바른 JSON 형식이 아닙니다.");
    }
    const projectId = String(parsed?.project_id ?? env?.FIREBASE_PROJECT_ID ?? "").trim();
    const clientEmail = String(parsed?.client_email ?? env?.FIREBASE_CLIENT_EMAIL ?? "").trim();
    const privateKey = String(parsed?.private_key ?? env?.FIREBASE_PRIVATE_KEY ?? "").trim();
    if (projectId && clientEmail && privateKey) {
      return { projectId, clientEmail, privateKey };
    }
  }

  const projectId = String(env?.FIREBASE_PROJECT_ID ?? "").trim();
  const clientEmail = String(env?.FIREBASE_CLIENT_EMAIL ?? "").trim();
  const privateKey = String(env?.FIREBASE_PRIVATE_KEY ?? "").trim();

  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }

  return null;
}

export function isFcmConfigured(env) {
  try {
    return Boolean(parseFirebaseServiceAccount(env));
  } catch {
    return false;
  }
}

export function sanitizeFcmData(data = {}) {
  const result = {};
  if (!data || typeof data !== "object") return result;
  for (const [key, value] of Object.entries(data)) {
    const cleanKey = String(key ?? "").trim();
    if (!cleanKey) continue;
    result[cleanKey] = value === undefined || value === null ? "" : String(value);
  }
  return result;
}

async function getGoogleFcmAccessToken(serviceAccount) {
  const cacheKey = `${serviceAccount.projectId}:${serviceAccount.clientEmail}`;
  const nowSec = Math.floor(Date.now() / 1000);

  if (
    cachedTokenEntry &&
    cachedTokenEntry.cacheKey === cacheKey &&
    cachedTokenEntry.expiresAtSec - 120 > nowSec
  ) {
    return cachedTokenEntry.accessToken;
  }

  const headerEncoded = toBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payloadEncoded = toBase64Url(
    JSON.stringify({
      iss: serviceAccount.clientEmail,
      scope: FCM_SCOPE,
      aud: GOOGLE_TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const signingInput = `${headerEncoded}.${payloadEncoded}`;

  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(serviceAccount.privateKey),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signatureBuffer = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    new TextEncoder().encode(signingInput)
  );
  const jwt = `${signingInput}.${toBase64Url(signatureBuffer)}`;

  const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }).toString(),
  });

  const tokenText = await tokenRes.text();
  let tokenJson = null;
  try {
    tokenJson = JSON.parse(tokenText);
  } catch {
    tokenJson = null;
  }

  if (!tokenRes.ok || !tokenJson?.access_token) {
    throw new Error(
      `Google OAuth 토큰 발급 실패 (${tokenRes.status}): ${tokenJson?.error_description || tokenJson?.error || tokenText.slice(0, 200)}`
    );
  }

  const expiresIn = Math.max(60, Number(tokenJson.expires_in) || 3600);
  cachedTokenEntry = {
    cacheKey,
    accessToken: String(tokenJson.access_token),
    expiresAtSec: nowSec + expiresIn,
  };
  return cachedTokenEntry.accessToken;
}

function isUnregisteredFcmError(httpStatus, errorBody) {
  const errObj = errorBody?.error;
  const fcmStatus = String(errObj?.status ?? "").toUpperCase();
  const details = Array.isArray(errObj?.details) ? errObj.details : [];
  const fcmErrorCode = details
    .map((d) => String(d?.errorCode ?? "").toUpperCase())
    .find(Boolean);

  if (httpStatus === 404 || fcmStatus === "NOT_FOUND" || fcmErrorCode === "UNREGISTERED") {
    return true;
  }
  if (fcmErrorCode === "SENDER_ID_MISMATCH") {
    return true;
  }
  const message = String(errObj?.message ?? "").toLowerCase();
  if (
    fcmStatus === "INVALID_ARGUMENT" &&
    (message.includes("registration token") || message.includes("not a valid fcm"))
  ) {
    return true;
  }
  return false;
}

export async function sendFcmNotificationToTokens(
  env,
  { tokens = [], notification = {}, data = {}, androidPriority = "high" }
) {
  const cleanTokens = [
    ...new Set(
      (Array.isArray(tokens) ? tokens : [])
        .map((t) => (typeof t === "string" ? t.trim() : String(t?.fcmToken ?? t?.fcm_token ?? "").trim()))
        .filter(Boolean)
    ),
  ];
  console.log("[FCM_DEBUG] notification:", JSON.stringify(notification));
  console.log("[FCM_DEBUG] tokensCount:", cleanTokens.length, "tokensMasked:", cleanTokens.map((t) => `${t.slice(0, 6)}...${t.slice(-4)}`));
  if (cleanTokens.length === 0) {
    return {
      ok: true,
      configured: isFcmConfigured(env),
      attemptedCount: 0,
      sentCount: 0,
      failedCount: 0,
      invalidTokens: [],
      results: [],
    };
  }

  const serviceAccount = parseFirebaseServiceAccount(env);
  if (!serviceAccount) {
    return {
      ok: false,
      configured: false,
      skipped: true,
      reason: "FIREBASE_SERVICE_ACCOUNT_JSON 또는 FIREBASE_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY가 설정되지 않았습니다.",
      attemptedCount: 0,
      sentCount: 0,
      failedCount: 0,
      invalidTokens: [],
      results: [],
    };
  }

  const accessToken = await getGoogleFcmAccessToken(serviceAccount);
  const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(serviceAccount.projectId)}/messages:send`;

  const cleanNotification = {
    title: String(notification?.title ?? "").trim(),
    body: String(notification?.body ?? "").trim(),
  };
  const cleanData = sanitizeFcmData(data);

  const sendSingle = async (token) => {
    const payload = {
      message: {
        token,
        notification: cleanNotification,
        data: cleanData,
        android: {
          priority: androidPriority === "normal" ? "normal" : "high",
        },
      },
    };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const rawText = await res.text();
      let jsonBody = null;
      try {
        jsonBody = JSON.parse(rawText);
      } catch {
        jsonBody = null;
      }

      if (res.ok) {
        return {
          token,
          ok: true,
          messageId: jsonBody?.name || null,
          shouldDeactivateToken: false,
        };
      }

      console.log("[FCM_DEBUG] FCM HTTP error response:", res.status, rawText);
      const invalid = isUnregisteredFcmError(res.status, jsonBody);
      return {
        token,
        ok: false,
        status: res.status,
        error: jsonBody?.error?.message || rawText.slice(0, 200),
        shouldDeactivateToken: invalid,
      };
    } catch (err) {
      return {
        token,
        ok: false,
        status: 0,
        error: err instanceof Error ? err.message : String(err),
        shouldDeactivateToken: false,
      };
    }
  };

  // Send in small concurrent chunks to stay fast within Worker limits
  const results = [];
  const CHUNK_SIZE = 10;
  for (let i = 0; i < cleanTokens.length; i += CHUNK_SIZE) {
    const chunk = cleanTokens.slice(i, i + CHUNK_SIZE);
    const chunkResults = await Promise.all(chunk.map(sendSingle));
    results.push(...chunkResults);
  }

  const invalidTokens = results.filter((r) => r.shouldDeactivateToken).map((r) => r.token);
  const sentCount = results.filter((r) => r.ok).length;
  const failedCount = results.length - sentCount;

  return {
    ok: sentCount > 0 || failedCount === 0,
    configured: true,
    attemptedCount: results.length,
    sentCount,
    failedCount,
    invalidTokens,
    results,
  };
}

export function buildCommentReplyPushPayload(
  env,
  {
    questionId,
    questionNo = "",
    category = "essential",
    commentId,
    replyId,
    replyAuthorName = "사용자",
    replyContent = "",
  }
) {
  const origin = resolveFrontendAppOrigin(env);
  const cleanQId = String(questionId ?? "").trim();
  const cleanQNo = questionNo !== undefined && questionNo !== null ? String(questionNo) : "";
  const cleanCategory = String(category || "essential").trim() || "essential";
  const cleanCommentId = String(commentId ?? "").trim();
  const cleanReplyId = String(replyId ?? "").trim();
  const cleanAuthor = String(replyAuthorName || "사용자").trim() || "사용자";
  const cleanContent = String(replyContent ?? "").trim();
  const bodySnippet =
    cleanContent.length > 70 ? `${cleanContent.slice(0, 70)}...` : cleanContent;

  const targetUrl =
    `${origin}/?pushType=comment_reply` +
    `&questionId=${encodeURIComponent(cleanQId)}` +
    `&questionNo=${encodeURIComponent(cleanQNo)}` +
    `&category=${encodeURIComponent(cleanCategory)}` +
    `&commentId=${encodeURIComponent(cleanCommentId)}` +
    `&replyId=${encodeURIComponent(cleanReplyId)}`;

  return {
    notification: {
      title: "내 의견에 답변이 달렸습니다",
      body: `${cleanAuthor}: ${bodySnippet}`,
    },
    data: sanitizeFcmData({
      type: "comment_reply",
      topic: "comment",
      questionId: cleanQId,
      questionNo: cleanQNo,
      category: cleanCategory,
      commentId: cleanCommentId,
      replyId: cleanReplyId,
      replyAuthorName: cleanAuthor,
      replyContent: cleanContent.slice(0, 500),
      targetUrl,
    }),
  };
}

export function buildTodayQuestionReminderPushPayload(env, { category = "essential" } = {}) {
  const origin = resolveFrontendAppOrigin(env);
  const cleanCategory = String(category || "essential").trim() || "essential";
  const targetUrl = `${origin}/?pushType=today_question&category=${encodeURIComponent(cleanCategory)}`;

  return {
    notification: {
      title: "오늘의 5문제를 잊지 않으셨죠?",
      body: "오늘의 주택 경매 권리분석 퀴즈가 기다리고 있어요.",
    },
    data: sanitizeFcmData({
      type: "today_question",
      topic: "today_question",
      category: cleanCategory,
      targetUrl,
    }),
  };
}
