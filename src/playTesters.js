/**
 * Google Play Console (edits.testers Google Groups) and Google Workspace / Cloud Identity
 * Group member management client using Web Crypto OAuth2 Service Account JWTs.
 */
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const ADMIN_GROUP_SCOPE = "https://www.googleapis.com/auth/admin.directory.group";
const CLOUD_IDENTITY_GROUP_SCOPE = "https://www.googleapis.com/auth/cloud-identity.groups";
export const ANDROID_PUBLISHER_SCOPE = "https://www.googleapis.com/auth/androidpublisher";

const EMAIL_REGEX = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const PACKAGE_NAME_REGEX = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/;
const TRACK_NAME_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

const tokenCache = new Map();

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
    throw new Error("Google 서비스 계정 private_key 형식이 올바르지 않습니다.");
  }
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function normalizeTesterEmail(rawEmail) {
  const email = String(rawEmail ?? "").trim().toLowerCase();
  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    return null;
  }
  return email;
}

export function normalizeAndroidPackageName(rawPackageName) {
  const pkg = String(rawPackageName ?? "").trim();
  if (!pkg || pkg.length > 150 || !PACKAGE_NAME_REGEX.test(pkg)) {
    return null;
  }
  return pkg;
}

export function normalizePlayTrackName(rawTrack) {
  const track = String(rawTrack ?? "").trim();
  if (!track || !TRACK_NAME_REGEX.test(track)) {
    return null;
  }
  return track;
}

export function isConsumerGoogleGroupEmail(groupEmail) {
  const normalized = normalizeTesterEmail(groupEmail);
  return Boolean(normalized && normalized.endsWith("@googlegroups.com"));
}

export function parseGoogleServiceAccount(env) {
  const rawJson = String(
    env?.GOOGLE_SERVICE_ACCOUNT_JSON ??
      env?.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON ??
      env?.FIREBASE_SERVICE_ACCOUNT_JSON ??
      ""
  ).trim();

  if (rawJson) {
    let parsed;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error("Google/Firebase 서비스 계정 JSON 환경변수가 올바른 JSON 형식이 아닙니다.");
    }
    const projectId = String(
      parsed?.project_id ?? env?.GOOGLE_PROJECT_ID ?? env?.FIREBASE_PROJECT_ID ?? ""
    ).trim();
    const clientEmail = String(
      parsed?.client_email ?? env?.GOOGLE_CLIENT_EMAIL ?? env?.FIREBASE_CLIENT_EMAIL ?? ""
    ).trim();
    const privateKey = String(
      parsed?.private_key ?? env?.GOOGLE_PRIVATE_KEY ?? env?.FIREBASE_PRIVATE_KEY ?? ""
    ).trim();
    if (clientEmail && privateKey) {
      return { projectId, clientEmail, privateKey };
    }
  }

  const projectId = String(env?.GOOGLE_PROJECT_ID ?? env?.FIREBASE_PROJECT_ID ?? "").trim();
  const clientEmail = String(env?.GOOGLE_CLIENT_EMAIL ?? env?.FIREBASE_CLIENT_EMAIL ?? "").trim();
  const privateKey = String(env?.GOOGLE_PRIVATE_KEY ?? env?.FIREBASE_PRIVATE_KEY ?? "").trim();

  if (clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }

  return null;
}

export function getPlayTestersConfigStatus(env) {
  let serviceAccount = null;
  let serviceAccountError = null;
  try {
    serviceAccount = parseGoogleServiceAccount(env);
  } catch (err) {
    serviceAccountError = err instanceof Error ? err.message : String(err);
  }

  const defaultGroupEmail = normalizeTesterEmail(env?.GOOGLE_PLAY_TESTER_GROUP_EMAIL) || null;
  const defaultPackageName = normalizeAndroidPackageName(env?.GOOGLE_PLAY_PACKAGE_NAME) || null;
  const defaultTrack = normalizePlayTrackName(env?.GOOGLE_PLAY_TRACK) || "internal";
  const workspaceAdminEmail = normalizeTesterEmail(env?.GOOGLE_WORKSPACE_ADMIN_EMAIL) || null;

  const missingForGroupMembers = [];
  if (!serviceAccount) missingForGroupMembers.push("FIREBASE_SERVICE_ACCOUNT_JSON (또는 GOOGLE_SERVICE_ACCOUNT_JSON)");
  if (!defaultGroupEmail) missingForGroupMembers.push("GOOGLE_PLAY_TESTER_GROUP_EMAIL");

  const missingForPlayTrack = [];
  if (!serviceAccount) missingForPlayTrack.push("FIREBASE_SERVICE_ACCOUNT_JSON (또는 GOOGLE_SERVICE_ACCOUNT_JSON)");
  if (!defaultPackageName) missingForPlayTrack.push("GOOGLE_PLAY_PACKAGE_NAME");

  return {
    serviceAccountConfigured: Boolean(serviceAccount),
    serviceAccountError,
    serviceAccountEmail: serviceAccount?.clientEmail || null,
    projectId: serviceAccount?.projectId || null,
    defaultGroupEmail,
    isConsumerGoogleGroup: defaultGroupEmail ? isConsumerGoogleGroupEmail(defaultGroupEmail) : null,
    defaultPackageName,
    defaultTrack,
    workspaceAdminConfigured: Boolean(workspaceAdminEmail),
    missingForGroupMembers,
    missingForPlayTrack,
  };
}

export async function getGoogleOAuthAccessToken(serviceAccount, scopes, { subjectEmail = null } = {}) {
  const scopeStr = Array.isArray(scopes) ? scopes.join(" ") : String(scopes || "");
  const cleanSubject = subjectEmail ? String(subjectEmail).trim().toLowerCase() : "";
  const cacheKey = `${serviceAccount.clientEmail}:${scopeStr}:${cleanSubject}`;
  const nowSec = Math.floor(Date.now() / 1000);

  const cached = tokenCache.get(cacheKey);
  if (cached && cached.expiresAtSec - 120 > nowSec) {
    return cached.accessToken;
  }

  const headerEncoded = toBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payloadObj = {
    iss: serviceAccount.clientEmail,
    scope: scopeStr,
    aud: GOOGLE_TOKEN_URL,
    iat: nowSec,
    exp: nowSec + 3600,
  };
  if (cleanSubject) {
    payloadObj.sub = cleanSubject;
  }
  const payloadEncoded = toBase64Url(JSON.stringify(payloadObj));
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
    const reason =
      tokenJson?.error_description || tokenJson?.error || tokenText.slice(0, 200) || "unknown error";
    const err = new Error(`Google OAuth 액세스 토큰 발급 실패 (${tokenRes.status}): ${reason}`);
    err.status = tokenRes.status >= 400 && tokenRes.status < 500 ? 400 : 502;
    throw err;
  }

  const expiresIn = Math.max(60, Number(tokenJson.expires_in) || 3600);
  const accessToken = String(tokenJson.access_token);
  tokenCache.set(cacheKey, { accessToken, expiresAtSec: nowSec + expiresIn });
  return accessToken;
}

async function parseGoogleJsonResponse(res) {
  const rawText = await res.text();
  let json = null;
  try {
    json = rawText ? JSON.parse(rawText) : null;
  } catch {
    json = null;
  }
  const message =
    json?.error?.message ||
    json?.error_description ||
    (typeof json?.error === "string" ? json.error : "") ||
    rawText.slice(0, 300);
  return { rawText, json, message };
}

function buildGroupApiHint(groupEmail, status, googleMessage) {
  if (isConsumerGoogleGroupEmail(groupEmail)) {
    return "무료 개인 계정(@googlegroups.com) 그룹은 Google Admin SDK/Cloud Identity API를 통한 멤버 추가를 지원하지 않습니다. API 자동 추가를 사용하려면 Google Workspace 또는 무료 Cloud Identity 커스텀 도메인 그룹이 필요합니다.";
  }
  if (status === 401 || status === 403) {
    return `Google Workspace/Cloud Identity 그룹 접근 권한이 부족합니다. GCP에서 Admin SDK API 활성화, 서비스 계정 도메인 전체 위임(Domain-Wide Delegation) 및 스코프(${ADMIN_GROUP_SCOPE}) 승인, 그리고 GOOGLE_WORKSPACE_ADMIN_EMAIL 환경변수 설정을 확인해 주세요. (${googleMessage})`;
  }
  if (status === 404) {
    return `그룹(${groupEmail})을 찾을 수 없습니다. 그룹 이메일이 Google Workspace/Cloud Identity 조직 그룹인지 확인해 주세요.`;
  }
  return googleMessage || "Google Group API 호출 중 오류가 발생했습니다.";
}

export async function addMemberToGoogleGroup(
  env,
  { email, groupEmail = null, role = "MEMBER", adminEmail = null }
) {
  const cleanEmail = normalizeTesterEmail(email);
  if (!cleanEmail) {
    const err = new Error("유효한 테스터 이메일 주소가 필요합니다.");
    err.status = 400;
    throw err;
  }

  const targetGroup = normalizeTesterEmail(groupEmail || env?.GOOGLE_PLAY_TESTER_GROUP_EMAIL);
  if (!targetGroup) {
    const err = new Error(
      "대상 Google Group 이메일(groupEmail 또는 GOOGLE_PLAY_TESTER_GROUP_EMAIL 환경변수)이 필요합니다."
    );
    err.status = 400;
    throw err;
  }

  const cleanRole = ["MEMBER", "MANAGER", "OWNER"].includes(String(role || "MEMBER").toUpperCase())
    ? String(role || "MEMBER").toUpperCase()
    : "MEMBER";

  const serviceAccount = parseGoogleServiceAccount(env);
  if (!serviceAccount) {
    const err = new Error(
      "Google 서비스 계정 키(FIREBASE_SERVICE_ACCOUNT_JSON 또는 GOOGLE_SERVICE_ACCOUNT_JSON)가 설정되지 않았습니다."
    );
    err.status = 500;
    throw err;
  }

  const subjectEmail =
    normalizeTesterEmail(adminEmail || env?.GOOGLE_WORKSPACE_ADMIN_EMAIL) || null;

  const accessToken = await getGoogleOAuthAccessToken(serviceAccount, [ADMIN_GROUP_SCOPE], {
    subjectEmail,
  });

  const endpoint = `https://admin.googleapis.com/admin/directory/v1/groups/${encodeURIComponent(targetGroup)}/members`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: cleanEmail,
      role: cleanRole,
    }),
  });

  const parsed = await parseGoogleJsonResponse(res);
  if (res.ok) {
    return {
      ok: true,
      status: "added",
      email: cleanEmail,
      groupEmail: targetGroup,
      role: parsed.json?.role || cleanRole,
      memberId: parsed.json?.id || null,
      provider: "admin_sdk",
    };
  }

  const lowerMsg = String(parsed.message || "").toLowerCase();
  if (res.status === 409 || lowerMsg.includes("member already exists") || lowerMsg.includes("duplicate")) {
    return {
      ok: true,
      status: "already_member",
      email: cleanEmail,
      groupEmail: targetGroup,
      role: cleanRole,
      memberId: null,
      provider: "admin_sdk",
    };
  }

  // Fallback check via Cloud Identity Groups API when Admin SDK fails and group is non-@googlegroups.com
  if (!isConsumerGoogleGroupEmail(targetGroup)) {
    try {
      const ciResult = await addMemberViaCloudIdentity(serviceAccount, {
        email: cleanEmail,
        groupEmail: targetGroup,
        subjectEmail,
      });
      if (ciResult?.ok) {
        return ciResult;
      }
    } catch {
      // Keep original Admin SDK diagnostic error if Cloud Identity fallback also fails
    }
  }

  return {
    ok: false,
    status: "failed",
    httpStatus: res.status,
    email: cleanEmail,
    groupEmail: targetGroup,
    role: cleanRole,
    provider: "admin_sdk",
    error: buildGroupApiHint(targetGroup, res.status, parsed.message),
    detail: parsed.message,
  };
}

async function addMemberViaCloudIdentity(serviceAccount, { email, groupEmail, subjectEmail }) {
  const accessToken = await getGoogleOAuthAccessToken(
    serviceAccount,
    [CLOUD_IDENTITY_GROUP_SCOPE],
    { subjectEmail }
  );

  const lookupUrl = `https://cloudidentity.googleapis.com/v1/groups:lookup?groupKey.id=${encodeURIComponent(groupEmail)}`;
  const lookupRes = await fetch(lookupUrl, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const lookupParsed = await parseGoogleJsonResponse(lookupRes);
  if (!lookupRes.ok || !lookupParsed.json?.name) {
    return null;
  }

  const groupResourceName = String(lookupParsed.json.name);
  const addUrl = `https://cloudidentity.googleapis.com/v1/${groupResourceName}/memberships`;
  const addRes = await fetch(addUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      preferredMemberKey: { id: email },
      roles: [{ name: "MEMBER" }],
    }),
  });
  const addParsed = await parseGoogleJsonResponse(addRes);

  if (addRes.ok) {
    return {
      ok: true,
      status: "added",
      email,
      groupEmail,
      role: "MEMBER",
      memberId: addParsed.json?.response?.name || addParsed.json?.name || null,
      provider: "cloud_identity",
    };
  }

  const lowerMsg = String(addParsed.message || "").toLowerCase();
  if (addRes.status === 409 || lowerMsg.includes("already exists")) {
    return {
      ok: true,
      status: "already_member",
      email,
      groupEmail,
      role: "MEMBER",
      memberId: null,
      provider: "cloud_identity",
    };
  }

  return null;
}

export async function removeMemberFromGoogleGroup(
  env,
  { email, groupEmail = null, adminEmail = null }
) {
  const cleanEmail = normalizeTesterEmail(email);
  if (!cleanEmail) {
    const err = new Error("유효한 테스터 이메일 주소가 필요합니다.");
    err.status = 400;
    throw err;
  }

  const targetGroup = normalizeTesterEmail(groupEmail || env?.GOOGLE_PLAY_TESTER_GROUP_EMAIL);
  if (!targetGroup) {
    const err = new Error(
      "대상 Google Group 이메일(groupEmail 또는 GOOGLE_PLAY_TESTER_GROUP_EMAIL 환경변수)이 필요합니다."
    );
    err.status = 400;
    throw err;
  }

  const serviceAccount = parseGoogleServiceAccount(env);
  if (!serviceAccount) {
    const err = new Error(
      "Google 서비스 계정 키(FIREBASE_SERVICE_ACCOUNT_JSON 또는 GOOGLE_SERVICE_ACCOUNT_JSON)가 설정되지 않았습니다."
    );
    err.status = 500;
    throw err;
  }

  const subjectEmail =
    normalizeTesterEmail(adminEmail || env?.GOOGLE_WORKSPACE_ADMIN_EMAIL) || null;
  const accessToken = await getGoogleOAuthAccessToken(serviceAccount, [ADMIN_GROUP_SCOPE], {
    subjectEmail,
  });

  const endpoint = `https://admin.googleapis.com/admin/directory/v1/groups/${encodeURIComponent(targetGroup)}/members/${encodeURIComponent(cleanEmail)}`;
  const res = await fetch(endpoint, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.ok || res.status === 404) {
    return {
      ok: true,
      removed: res.ok,
      notFoundInGroup: res.status === 404,
      email: cleanEmail,
      groupEmail: targetGroup,
    };
  }

  const parsed = await parseGoogleJsonResponse(res);
  return {
    ok: false,
    httpStatus: res.status,
    email: cleanEmail,
    groupEmail: targetGroup,
    error: buildGroupApiHint(targetGroup, res.status, parsed.message),
    detail: parsed.message,
  };
}

export async function listGoogleGroupMembers(
  env,
  { groupEmail = null, adminEmail = null, maxResults = 200 } = {}
) {
  const targetGroup = normalizeTesterEmail(groupEmail || env?.GOOGLE_PLAY_TESTER_GROUP_EMAIL);
  if (!targetGroup) {
    const err = new Error(
      "대상 Google Group 이메일(groupEmail 또는 GOOGLE_PLAY_TESTER_GROUP_EMAIL 환경변수)이 필요합니다."
    );
    err.status = 400;
    throw err;
  }

  const serviceAccount = parseGoogleServiceAccount(env);
  if (!serviceAccount) {
    const err = new Error(
      "Google 서비스 계정 키(FIREBASE_SERVICE_ACCOUNT_JSON 또는 GOOGLE_SERVICE_ACCOUNT_JSON)가 설정되지 않았습니다."
    );
    err.status = 500;
    throw err;
  }

  const subjectEmail =
    normalizeTesterEmail(adminEmail || env?.GOOGLE_WORKSPACE_ADMIN_EMAIL) || null;
  const accessToken = await getGoogleOAuthAccessToken(serviceAccount, [ADMIN_GROUP_SCOPE], {
    subjectEmail,
  });

  const safeMax = Math.min(200, Math.max(1, Number(maxResults) || 200));
  const endpoint = `https://admin.googleapis.com/admin/directory/v1/groups/${encodeURIComponent(targetGroup)}/members?maxResults=${safeMax}`;
  const res = await fetch(endpoint, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const parsed = await parseGoogleJsonResponse(res);
  if (!res.ok) {
    const err = new Error(buildGroupApiHint(targetGroup, res.status, parsed.message));
    err.status = res.status >= 400 && res.status < 500 ? res.status : 502;
    throw err;
  }

  const members = Array.isArray(parsed.json?.members)
    ? parsed.json.members.map((m) => ({
        id: m.id || null,
        email: m.email || null,
        role: m.role || "MEMBER",
        status: m.status || null,
        type: m.type || null,
      }))
    : [];

  return {
    groupEmail: targetGroup,
    members,
  };
}

async function createPlayEdit(accessToken, packageName) {
  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(packageName)}/edits`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  });
  const parsed = await parseGoogleJsonResponse(res);
  if (!res.ok || !parsed.json?.id) {
    const hint =
      res.status === 401 || res.status === 403
        ? `Play Console > 사용자 및 권한에 서비스 계정을 초대하고 앱/테스트 트랙 권한을 부여했는지 확인해 주세요. (${parsed.message})`
        : parsed.message || "Google Play Edit 생성 실패";
    const err = new Error(hint);
    err.status = res.status >= 400 && res.status < 500 ? res.status : 502;
    throw err;
  }
  return String(parsed.json.id);
}

async function deletePlayEditQuietly(accessToken, packageName, editId) {
  try {
    const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(packageName)}/edits/${encodeURIComponent(editId)}`;
    await fetch(url, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } catch {
    // ignore cleanup error
  }
}

export async function getPlayTrackTesterGroups(env, { packageName = null, track = null } = {}) {
  const pkg = normalizeAndroidPackageName(packageName || env?.GOOGLE_PLAY_PACKAGE_NAME);
  if (!pkg) {
    const err = new Error(
      "유효한 Android 앱 패키지명(packageName 또는 GOOGLE_PLAY_PACKAGE_NAME)이 필요합니다."
    );
    err.status = 400;
    throw err;
  }
  const targetTrack = normalizePlayTrackName(track || env?.GOOGLE_PLAY_TRACK || "internal");
  if (!targetTrack) {
    const err = new Error("유효한 Play Console 트랙 이름(예: internal, alpha, beta)이 필요합니다.");
    err.status = 400;
    throw err;
  }

  const serviceAccount = parseGoogleServiceAccount(env);
  if (!serviceAccount) {
    const err = new Error(
      "Google 서비스 계정 키(FIREBASE_SERVICE_ACCOUNT_JSON 또는 GOOGLE_SERVICE_ACCOUNT_JSON)가 설정되지 않았습니다."
    );
    err.status = 500;
    throw err;
  }

  const accessToken = await getGoogleOAuthAccessToken(serviceAccount, [ANDROID_PUBLISHER_SCOPE]);
  const editId = await createPlayEdit(accessToken, pkg);

  try {
    const getUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(pkg)}/edits/${encodeURIComponent(editId)}/testers/${encodeURIComponent(targetTrack)}`;
    const res = await fetch(getUrl, {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const parsed = await parseGoogleJsonResponse(res);
    if (!res.ok) {
      const err = new Error(
        `Play Console 트랙(${targetTrack}) 테스터 그룹 조회 실패 (${res.status}): ${parsed.message}`
      );
      err.status = res.status >= 400 && res.status < 500 ? res.status : 502;
      throw err;
    }

    return {
      packageName: pkg,
      track: targetTrack,
      googleGroups: Array.isArray(parsed.json?.googleGroups) ? parsed.json.googleGroups : [],
    };
  } finally {
    await deletePlayEditQuietly(accessToken, pkg, editId);
  }
}

export async function updatePlayTrackTesterGroups(
  env,
  { packageName = null, track = null, googleGroups = [], mode = "merge" } = {}
) {
  const pkg = normalizeAndroidPackageName(packageName || env?.GOOGLE_PLAY_PACKAGE_NAME);
  if (!pkg) {
    const err = new Error(
      "유효한 Android 앱 패키지명(packageName 또는 GOOGLE_PLAY_PACKAGE_NAME)이 필요합니다."
    );
    err.status = 400;
    throw err;
  }
  const targetTrack = normalizePlayTrackName(track || env?.GOOGLE_PLAY_TRACK || "internal");
  if (!targetTrack) {
    const err = new Error("유효한 Play Console 트랙 이름(예: internal, alpha, beta)이 필요합니다.");
    err.status = 400;
    throw err;
  }

  const rawGroups = Array.isArray(googleGroups)
    ? googleGroups
    : googleGroups
      ? [googleGroups]
      : env?.GOOGLE_PLAY_TESTER_GROUP_EMAIL
        ? [env.GOOGLE_PLAY_TESTER_GROUP_EMAIL]
        : [];
  const normalizedGroups = [
    ...new Set(rawGroups.map((g) => normalizeTesterEmail(g)).filter(Boolean)),
  ];
  if (normalizedGroups.length === 0) {
    const err = new Error("트랙에 연결할 유효한 Google Group 이메일을 1개 이상 전달해 주세요.");
    err.status = 400;
    throw err;
  }

  const serviceAccount = parseGoogleServiceAccount(env);
  if (!serviceAccount) {
    const err = new Error(
      "Google 서비스 계정 키(FIREBASE_SERVICE_ACCOUNT_JSON 또는 GOOGLE_SERVICE_ACCOUNT_JSON)가 설정되지 않았습니다."
    );
    err.status = 500;
    throw err;
  }

  const accessToken = await getGoogleOAuthAccessToken(serviceAccount, [ANDROID_PUBLISHER_SCOPE]);
  const editId = await createPlayEdit(accessToken, pkg);

  try {
    let nextGroups = normalizedGroups;
    const testersUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(pkg)}/edits/${encodeURIComponent(editId)}/testers/${encodeURIComponent(targetTrack)}`;

    if (mode !== "replace") {
      const getRes = await fetch(testersUrl, {
        method: "GET",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (getRes.ok) {
        const getParsed = await parseGoogleJsonResponse(getRes);
        const existing = Array.isArray(getParsed.json?.googleGroups)
          ? getParsed.json.googleGroups.map((g) => normalizeTesterEmail(g)).filter(Boolean)
          : [];
        nextGroups = [...new Set([...existing, ...normalizedGroups])];
      }
    }

    const patchRes = await fetch(testersUrl, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ googleGroups: nextGroups }),
    });
    const patchParsed = await parseGoogleJsonResponse(patchRes);
    if (!patchRes.ok) {
      const err = new Error(
        `Play Console 트랙(${targetTrack}) Google Group 연결 실패 (${patchRes.status}): ${patchParsed.message}`
      );
      err.status = patchRes.status >= 400 && patchRes.status < 500 ? patchRes.status : 502;
      throw err;
    }

    const commitUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(pkg)}/edits/${encodeURIComponent(editId)}:commit`;
    const commitRes = await fetch(commitUrl, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const commitParsed = await parseGoogleJsonResponse(commitRes);
    if (!commitRes.ok) {
      const err = new Error(
        `Play Console Edit 커밋 실패 (${commitRes.status}): ${commitParsed.message}`
      );
      err.status = commitRes.status >= 400 && commitRes.status < 500 ? commitRes.status : 502;
      throw err;
    }

    return {
      packageName: pkg,
      track: targetTrack,
      mode: mode === "replace" ? "replace" : "merge",
      googleGroups: Array.isArray(patchParsed.json?.googleGroups)
        ? patchParsed.json.googleGroups
        : nextGroups,
      committed: true,
    };
  } catch (err) {
    await deletePlayEditQuietly(accessToken, pkg, editId);
    throw err;
  }
}
