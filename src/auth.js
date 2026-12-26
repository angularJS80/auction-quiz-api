/**
 * Supabase JWT verification, `sub` extraction, and admin authorization helpers
 * for Cloudflare Workers (WebCrypto JWKS verification + Supabase Auth fallback).
 */

const JWKS_CACHE_TTL_MS = 10 * 60 * 1000;
const jwksCache = {
  url: "",
  fetchedAt: 0,
  keysByKid: new Map(),
};

function base64UrlToUint8Array(base64Url) {
  const normalized = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + padding);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function parseJwtToken(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.trim().split(".");
  if (parts.length !== 3 || parts.some((p) => !p)) return null;

  try {
    const decoder = new TextDecoder();
    const header = JSON.parse(decoder.decode(base64UrlToUint8Array(parts[0])));
    const payload = JSON.parse(decoder.decode(base64UrlToUint8Array(parts[1])));
    const signatureBytes = base64UrlToUint8Array(parts[2]);
    const signingInputBytes = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);

    if (!header || typeof header !== "object" || !payload || typeof payload !== "object") {
      return null;
    }

    return { header, payload, signingInputBytes, signatureBytes };
  } catch {
    return null;
  }
}

async function importJwkForVerify(jwk) {
  if (!jwk || !jwk.kty) return null;
  if (jwk.kty === "EC" && jwk.crv === "P-256") {
    return crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"]
    );
  }
  if (jwk.kty === "RSA") {
    return crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );
  }
  return null;
}

async function getJwksMap(supabaseUrl, publishableKey, forceRefresh = false) {
  const jwksUrl = `${supabaseUrl.replace(/\/+$/, "")}/auth/v1/.well-known/jwks.json`;
  const now = Date.now();
  if (
    !forceRefresh &&
    jwksCache.url === jwksUrl &&
    now - jwksCache.fetchedAt < JWKS_CACHE_TTL_MS &&
    jwksCache.keysByKid.size > 0
  ) {
    return jwksCache.keysByKid;
  }

  const headers = {};
  if (publishableKey) {
    headers.apikey = publishableKey;
  }

  const res = await fetch(jwksUrl, { headers });
  if (!res.ok) {
    throw new Error(`JWKS 조회 실패 (status: ${res.status})`);
  }

  const body = await res.json();
  const nextMap = new Map();
  for (const jwk of Array.isArray(body?.keys) ? body.keys : []) {
    const cryptoKey = await importJwkForVerify(jwk).catch(() => null);
    if (cryptoKey) {
      nextMap.set(jwk.kid || "__default__", { jwk, cryptoKey });
    }
  }

  jwksCache.url = jwksUrl;
  jwksCache.fetchedAt = now;
  jwksCache.keysByKid = nextMap;
  return nextMap;
}

async function verifySignatureWithJwks(parsed, supabaseUrl, publishableKey) {
  const alg = parsed.header?.alg;
  if (alg !== "ES256" && alg !== "RS256") {
    return { matched: false, verified: false };
  }

  const kid = parsed.header?.kid || "__default__";
  let keysMap = await getJwksMap(supabaseUrl, publishableKey, false);
  let entry = keysMap.get(kid) || (!parsed.header?.kid ? keysMap.values().next().value : null);

  if (!entry) {
    keysMap = await getJwksMap(supabaseUrl, publishableKey, true);
    entry = keysMap.get(kid) || (!parsed.header?.kid ? keysMap.values().next().value : null);
  }

  if (!entry) {
    return { matched: false, verified: false };
  }

  const algorithm =
    alg === "ES256"
      ? { name: "ECDSA", hash: "SHA-256" }
      : { name: "RSASSA-PKCS1-v1_5" };

  const verified = await crypto.subtle.verify(
    algorithm,
    entry.cryptoKey,
    parsed.signatureBytes,
    parsed.signingInputBytes
  );

  return { matched: true, verified };
}

async function verifyWithSupabaseAuthServer(token, supabaseUrl, publishableKey) {
  const userUrl = `${supabaseUrl.replace(/\/+$/, "")}/auth/v1/user`;
  const headers = {
    Authorization: `Bearer ${token}`,
  };
  if (publishableKey) {
    headers.apikey = publishableKey;
  }

  const res = await fetch(userUrl, { headers });
  if (res.status === 401 || res.status === 403) {
    return { valid: false, reason: "유효하지 않거나 만료된 인증 토큰입니다." };
  }
  if (!res.ok) {
    return { valid: false, reason: `인증 서버 확인에 실패했습니다 (status: ${res.status}).` };
  }

  const user = await res.json();
  if (!user || !user.id) {
    return { valid: false, reason: "토큰에서 사용자 식별 정보(sub)를 확인할 수 없습니다." };
  }

  const appMeta = user.app_metadata && typeof user.app_metadata === "object" ? user.app_metadata : {};
  const userMeta = user.user_metadata && typeof user.user_metadata === "object" ? user.user_metadata : {};
  const isAnonymous = user.is_anonymous === true || appMeta.provider === "anonymous";
  const provider =
    typeof appMeta.provider === "string" && appMeta.provider.trim()
      ? appMeta.provider.trim()
      : isAnonymous
        ? "anonymous"
        : null;

  return {
    valid: true,
    sub: String(user.id),
    email: user.email ? String(user.email) : null,
    provider,
    isAnonymous,
    userMetadata: userMeta,
  };
}

export function extractSocialNicknameCandidate(userMetadata) {
  if (!userMetadata || typeof userMetadata !== "object") return null;
  const keys = ["nickname", "preferred_username", "user_name", "name", "full_name"];
  for (const key of keys) {
    const val = userMetadata[key];
    if (typeof val === "string") {
      const trimmed = val.trim().replace(/\s+/g, " ");
      if (trimmed && !trimmed.includes("@")) {
        return trimmed;
      }
    }
  }
  return null;
}

export async function verifySupabaseJwt(token, env) {
  const parsed = parseJwtToken(token);
  if (!parsed) {
    return { valid: false, reason: "올바른 JWT 토큰 형식이 아닙니다." };
  }

  const { payload } = parsed;
  const sub = typeof payload.sub === "string" ? payload.sub.trim() : "";
  if (!sub) {
    return { valid: false, reason: "토큰에 사용자 ID(sub)가 포함되어 있지 않습니다." };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp === "number" && payload.exp <= nowSec) {
    return { valid: false, reason: "만료된 인증 토큰입니다." };
  }
  if (typeof payload.nbf === "number" && payload.nbf > nowSec + 60) {
    return { valid: false, reason: "아직 유효하지 않은 인증 토큰입니다." };
  }

  const supabaseUrl = String(env?.SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
  const publishableKey = String(env?.SUPABASE_PUBLISHABLE_KEY ?? "").trim();

  if (!supabaseUrl) {
    return { valid: false, reason: "SUPABASE_URL 환경 변수가 설정되어 있지 않습니다." };
  }

  if (typeof payload.iss === "string" && payload.iss) {
    const expectedPrefix = `${supabaseUrl}/auth/v1`;
    if (payload.iss !== expectedPrefix && !payload.iss.startsWith(expectedPrefix)) {
      return { valid: false, reason: "신뢰할 수 없는 토큰 발급자(iss)입니다." };
    }
  }

  try {
    const jwksResult = await verifySignatureWithJwks(parsed, supabaseUrl, publishableKey);
    if (jwksResult.matched) {
      if (!jwksResult.verified) {
        return { valid: false, reason: "토큰 서명 검증에 실패했습니다." };
      }
      const appMeta =
        payload.app_metadata && typeof payload.app_metadata === "object" ? payload.app_metadata : {};
      const userMeta =
        payload.user_metadata && typeof payload.user_metadata === "object" ? payload.user_metadata : {};
      const isAnonymous = payload.is_anonymous === true || appMeta.provider === "anonymous";
      const provider =
        typeof appMeta.provider === "string" && appMeta.provider.trim()
          ? appMeta.provider.trim()
          : isAnonymous
            ? "anonymous"
            : null;
      return {
        valid: true,
        sub,
        email: typeof payload.email === "string" ? payload.email : null,
        provider,
        isAnonymous,
        userMetadata: userMeta,
        socialNicknameCandidate: extractSocialNicknameCandidate(userMeta),
        payload,
      };
    }
  } catch (err) {
    console.warn("JWKS verify fallback to /auth/v1/user:", err);
  }

  try {
    const remoteRes = await verifyWithSupabaseAuthServer(token, supabaseUrl, publishableKey);
    if (!remoteRes.valid) {
      return remoteRes;
    }
    const mergedUserMeta =
      remoteRes.userMetadata && Object.keys(remoteRes.userMetadata).length > 0
        ? remoteRes.userMetadata
        : payload.user_metadata && typeof payload.user_metadata === "object"
          ? payload.user_metadata
          : {};
    const appMeta =
      payload.app_metadata && typeof payload.app_metadata === "object" ? payload.app_metadata : {};
    const isAnonymous =
      remoteRes.isAnonymous === true ||
      payload.is_anonymous === true ||
      appMeta.provider === "anonymous";
    const provider =
      remoteRes.provider ||
      (typeof appMeta.provider === "string" && appMeta.provider.trim()
        ? appMeta.provider.trim()
        : isAnonymous
          ? "anonymous"
          : null);
    return {
      valid: true,
      sub: remoteRes.sub,
      email: remoteRes.email || (typeof payload.email === "string" ? payload.email : null),
      provider,
      isAnonymous,
      userMetadata: mergedUserMeta,
      socialNicknameCandidate: extractSocialNicknameCandidate(mergedUserMeta),
      payload,
    };
  } catch {
    return { valid: false, reason: "인증 토큰 검증 중 오류가 발생했습니다." };
  }
}

export function getAdminUserIds(env) {
  const raw = String(env?.ADMIN_USER_IDS ?? "").trim();
  const ids = new Set();
  if (!raw) return ids;
  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (trimmed) ids.add(trimmed);
  }
  return ids;
}

export function isAdminSub(sub, env) {
  if (!sub) return false;
  return getAdminUserIds(env).has(String(sub).trim());
}

export async function resolveRequestAuth(request, env) {
  const authHeader = (request?.headers?.get("Authorization") || "").trim();
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const adminHeaderToken = (request?.headers?.get("X-Admin-Token") || "").trim();
  const configuredAdminSecret = String(env?.ADMIN_TOKEN ?? "").trim();

  if (
    configuredAdminSecret &&
    (adminHeaderToken === configuredAdminSecret || bearerToken === configuredAdminSecret)
  ) {
    return {
      authenticated: true,
      isAdmin: true,
      isAnonymous: false,
      authType: "admin_token",
      sub: null,
      userKey: "admin",
      email: null,
    };
  }

  if (bearerToken) {
    const looksLikeJwt = bearerToken.split(".").length === 3;
    if (looksLikeJwt) {
      const verified = await verifySupabaseJwt(bearerToken, env);
      if (!verified.valid) {
        return {
          authenticated: false,
          isAdmin: false,
          isAnonymous: false,
          authType: "supabase_jwt",
          error: verified.reason,
        };
      }
      const isAnonymous = Boolean(verified.isAnonymous);
      return {
        authenticated: true,
        // 익명 JWT(is_anonymous: true)는 어떠한 경우에도 관리자 권한을 부여하지 않음
        isAdmin: !isAnonymous && isAdminSub(verified.sub, env),
        isAnonymous,
        authType: "supabase_jwt",
        sub: verified.sub,
        userKey: verified.sub,
        email: verified.email,
        provider: isAnonymous ? verified.provider || "anonymous" : verified.provider || null,
        socialNicknameCandidate: verified.socialNicknameCandidate || null,
      };
    }

    return {
      authenticated: false,
      isAdmin: false,
      isAnonymous: false,
      authType: "raw_bearer",
      bearerRaw: bearerToken,
    };
  }

  return {
    authenticated: false,
    isAdmin: false,
    isAnonymous: false,
    authType: "none",
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isStrictSupabaseAnonymousUser(user, env = null) {
  if (!user || typeof user !== "object") return false;
  const userId = String(user.id ?? "").trim();
  if (!UUID_REGEX.test(userId)) return false;
  if (env && isAdminSub(userId, env)) return false;

  const appMeta =
    user.app_metadata && typeof user.app_metadata === "object"
      ? user.app_metadata
      : {};
  const isAnon = user.is_anonymous === true || appMeta.provider === "anonymous";
  if (!isAnon) return false;

  if (String(user.email ?? "").trim()) return false;
  if (String(user.phone ?? "").trim()) return false;

  if (Array.isArray(user.identities)) {
    const hasLinkedIdentity = user.identities.some((ident) => {
      const provider = String(ident?.provider ?? "").trim().toLowerCase();
      return provider && provider !== "anonymous";
    });
    if (hasLinkedIdentity) return false;
  }

  return true;
}

export function getSupabaseUserLastActiveMs(user) {
  if (!user || typeof user !== "object") return null;
  const candidates = [user.last_sign_in_at, user.updated_at, user.created_at];
  let maxMs = null;
  for (const raw of candidates) {
    if (!raw) continue;
    const ms = Date.parse(String(raw));
    if (Number.isFinite(ms) && (maxMs === null || ms > maxMs)) {
      maxMs = ms;
    }
  }
  return maxMs;
}

export async function listSupabaseAuthUsersPage(
  env,
  { page = 1, perPage = 100 } = {}
) {
  const supabaseUrl = String(env?.SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
  const serviceRoleKey = String(env?.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  if (!supabaseUrl || !serviceRoleKey) {
    return {
      ok: false,
      reason: "SERVICE_ROLE_KEY_NOT_CONFIGURED",
      users: [],
      nextPage: null,
      lastPage: null,
      total: null,
    };
  }

  const safePage = Math.max(1, Math.trunc(Number(page) || 1));
  const safePerPage = Math.min(1000, Math.max(1, Math.trunc(Number(perPage) || 100)));

  const adminHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
  };
  const listUrl = `${supabaseUrl}/auth/v1/admin/users?page=${safePage}&per_page=${safePerPage}`;

  try {
    const res = await fetch(listUrl, {
      method: "GET",
      headers: adminHeaders,
    });
    if (!res.ok) {
      return {
        ok: false,
        reason: "LIST_FAILED",
        status: res.status,
        users: [],
        nextPage: null,
        lastPage: null,
        total: null,
      };
    }

    const data = await res.json().catch(() => null);
    const users = Array.isArray(data)
      ? data
      : Array.isArray(data?.users)
        ? data.users
        : [];
    const rawNextPage = data?.nextPage ?? data?.next_page;
    const rawLastPage = data?.lastPage ?? data?.last_page;
    const rawTotal = data?.total;

    return {
      ok: true,
      reason: null,
      status: res.status,
      users,
      nextPage:
        rawNextPage !== null && rawNextPage !== undefined && Number.isInteger(Number(rawNextPage))
          ? Number(rawNextPage)
          : null,
      lastPage:
        rawLastPage !== null && rawLastPage !== undefined && Number.isInteger(Number(rawLastPage))
          ? Number(rawLastPage)
          : null,
      total:
        rawTotal !== null && rawTotal !== undefined && Number.isFinite(Number(rawTotal))
          ? Number(rawTotal)
          : null,
    };
  } catch {
    return {
      ok: false,
      reason: "NETWORK_ERROR",
      users: [],
      nextPage: null,
      lastPage: null,
      total: null,
    };
  }
}

/**
 * Deletes a Supabase Auth user via Admin API (`SUPABASE_SERVICE_ROLE_KEY`).
 * When `onlyAnonymous` is true, verifies via GET first that the target user
 * is genuinely anonymous and has no linked email/phone/provider attached.
 */
export async function deleteSupabaseAuthUser(
  userId,
  env,
  { onlyAnonymous = true } = {}
) {
  const trimmedId = String(userId ?? "").trim();
  if (!UUID_REGEX.test(trimmedId)) {
    return { deleted: false, reason: "NOT_UUID" };
  }
  if (isAdminSub(trimmedId, env)) {
    return { deleted: false, reason: "FORBIDDEN_ADMIN_TARGET" };
  }

  const supabaseUrl = String(env?.SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
  const serviceRoleKey = String(env?.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  if (!supabaseUrl || !serviceRoleKey) {
    return { deleted: false, reason: "SERVICE_ROLE_KEY_NOT_CONFIGURED" };
  }

  const adminHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
  };
  const targetUrl = `${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(trimmedId)}`;

  try {
    if (onlyAnonymous) {
      const lookupRes = await fetch(targetUrl, {
        method: "GET",
        headers: adminHeaders,
      });
      if (lookupRes.status === 404) {
        return { deleted: false, reason: "USER_NOT_FOUND" };
      }
      if (!lookupRes.ok) {
        return { deleted: false, reason: "LOOKUP_FAILED", status: lookupRes.status };
      }
      const data = await lookupRes.json().catch(() => null);
      const targetUser = data?.user && typeof data.user === "object" ? data.user : data;
      if (!isStrictSupabaseAnonymousUser(targetUser, env)) {
        return { deleted: false, reason: "NOT_ANONYMOUS_ACCOUNT" };
      }
    }

    const delRes = await fetch(targetUrl, {
      method: "DELETE",
      headers: adminHeaders,
    });
    if (delRes.status === 404) {
      return { deleted: false, reason: "USER_NOT_FOUND" };
    }
    if (!delRes.ok) {
      return { deleted: false, reason: "DELETE_FAILED", status: delRes.status };
    }
    return { deleted: true, reason: null };
  } catch {
    return { deleted: false, reason: "NETWORK_ERROR" };
  }
}

