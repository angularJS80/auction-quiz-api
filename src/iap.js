/**
 * Google Play Console In-App Purchases (IAP) management module.
 *
 * Capabilities:
 * 1. Android Publisher v3 inappproducts & subscriptions fetcher using service account JWTs (with pagination).
 * 2. In-memory zero-latency cache for end-user lookups.
 * 3. Server boot / cold-start database and memory warming.
 * 4. Admin manual synchronization from Google Play Console into D1, KV mirror, and memory cache.
 */

import {
  ANDROID_PUBLISHER_SCOPE,
  getGoogleOAuthAccessToken,
  normalizeAndroidPackageName,
  parseGoogleServiceAccount,
} from "./playTesters.js";
import {
  countIapProductsInDb,
  getIapLastSyncedAtFromDb,
  listIapProductsFromDb,
  upsertIapProductsInDb,
} from "./db.js";

const GOOGLE_PLAY_API_BASE = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications";
const KV_IAP_PRODUCTS_KEY = "iap:products:v1";
const MAX_GOOGLE_PAGES = 10;

// Module-level in-memory cache
let iapMemoryCache = null;
let iapLastSyncedAt = null;
let iapMemoryCacheDb = null;
let iapWarmupPromise = null;

export function formatPrice(priceMicros, currency = "KRW") {
  const amount = Number(priceMicros || 0) / 1000000;
  const cleanCurrency = String(currency || "KRW").toUpperCase().trim();
  try {
    return new Intl.NumberFormat("ko-KR", {
      style: "currency",
      currency: cleanCurrency,
      maximumFractionDigits: cleanCurrency === "KRW" ? 0 : 2,
    }).format(amount);
  } catch {
    if (cleanCurrency === "KRW") {
      return `₩${Math.round(amount).toLocaleString("ko-KR")}`;
    }
    if (cleanCurrency === "USD") {
      return `$${amount.toFixed(2)}`;
    }
    return `${amount.toLocaleString("ko-KR")} ${cleanCurrency}`;
  }
}

export function isIapMemoryCacheLoaded() {
  return iapMemoryCache !== null;
}

export function getIapLastSyncedAt() {
  return iapLastSyncedAt;
}

export function getIapMemoryCache({ activeOnly = true, productType = null } = {}) {
  if (!iapMemoryCache) {
    return null;
  }
  return iapMemoryCache.filter((item) => {
    if (activeOnly && item.status !== "active") return false;
    if ((productType === "inapp" || productType === "subscription") && item.productType !== productType) {
      return false;
    }
    return true;
  });
}

export function setIapMemoryCache(products, syncedAt = new Date().toISOString(), dbRef = null) {
  iapMemoryCache = Array.isArray(products) ? [...products] : [];
  iapLastSyncedAt = syncedAt;
  if (dbRef) {
    iapMemoryCacheDb = dbRef;
  }
  return iapMemoryCache;
}

export function clearIapMemoryCache() {
  iapMemoryCache = null;
  iapLastSyncedAt = null;
  iapMemoryCacheDb = null;
}

export function formatPublicIapProduct(item, { lang = null } = {}) {
  if (!item || typeof item !== "object") return null;
  const listings = item.listings && typeof item.listings === "object" ? item.listings : {};
  const requestedLang = lang ? String(lang).trim() : "";
  const localized = requestedLang ? listings[requestedLang] : null;

  return {
    sku: item.sku,
    productType: item.productType,
    status: item.status,
    title: String(localized?.title || item.title || item.sku),
    description: String(localized?.description ?? item.description ?? ""),
    priceMicros: Number(item.priceMicros ?? 0),
    currency: String(item.currency || "KRW").toUpperCase(),
    formattedPrice: String(item.formattedPrice || formatPrice(item.priceMicros, item.currency)),
    purchaseType: String(item.purchaseType || "managedUserPurchase"),
    defaultLanguage: String(item.defaultLanguage || "ko-KR"),
    syncedAt: item.syncedAt || iapLastSyncedAt || null,
  };
}

export function formatAdminIapProduct(item, { includeRaw = false } = {}) {
  if (!item || typeof item !== "object") return null;
  const base = {
    sku: item.sku,
    productType: item.productType,
    status: item.status,
    title: item.title,
    description: item.description,
    priceMicros: Number(item.priceMicros ?? 0),
    currency: String(item.currency || "KRW").toUpperCase(),
    formattedPrice: String(item.formattedPrice || formatPrice(item.priceMicros, item.currency)),
    purchaseType: String(item.purchaseType || "managedUserPurchase"),
    defaultLanguage: String(item.defaultLanguage || "ko-KR"),
    listings: item.listings && typeof item.listings === "object" ? item.listings : {},
    syncedAt: item.syncedAt || iapLastSyncedAt || null,
    updatedAt: item.updatedAt || null,
  };
  if (includeRaw) {
    base.rawDetails = item.rawDetails && typeof item.rawDetails === "object" ? item.rawDetails : {};
  }
  return base;
}

export function normalizeIapProduct(rawItem, productType = "inapp", syncedAt = new Date().toISOString()) {
  if (!rawItem || typeof rawItem !== "object") {
    return null;
  }

  const sku = String(rawItem.sku || rawItem.productId || "").trim();
  if (!sku) {
    return null;
  }

  const isSubscription = productType === "subscription" || rawItem.purchaseType === "subscription";
  const status = String(rawItem.status || "active").toLowerCase() === "inactive" ? "inactive" : "active";

  const defaultPrice =
    rawItem.defaultPrice ||
    rawItem.basePlans?.[0]?.regionalConfigs?.[0]?.price ||
    rawItem.basePlans?.[0]?.pricingPhases?.[0]?.price ||
    {};
  const units = Number(defaultPrice.units ?? 0);
  const nanos = Number(defaultPrice.nanos ?? 0);
  const priceMicros =
    defaultPrice.priceMicros !== undefined
      ? Number(defaultPrice.priceMicros || 0)
      : Math.round(units * 1000000 + nanos / 1000);
  const currency = String(defaultPrice.currency || defaultPrice.currencyCode || "KRW").toUpperCase();
  const formattedPrice = formatPrice(priceMicros, currency);

  const defaultLanguage = String(rawItem.defaultLanguage || "ko-KR").trim();
  const listings = {};
  if (rawItem.listings && typeof rawItem.listings === "object" && !Array.isArray(rawItem.listings)) {
    Object.assign(listings, rawItem.listings);
  } else if (Array.isArray(rawItem.listings)) {
    for (const entry of rawItem.listings) {
      if (entry && entry.languageCode) {
        listings[entry.languageCode] = {
          title: String(entry.title || ""),
          description: String(entry.description || ""),
        };
      }
    }
  }

  let title = listings["ko-KR"]?.title || listings[defaultLanguage]?.title;
  let description = listings["ko-KR"]?.description || listings[defaultLanguage]?.description;

  if (!title) {
    const firstListing = Object.values(listings)[0];
    if (firstListing && typeof firstListing === "object") {
      title = firstListing.title || "";
      if (!description) description = firstListing.description || "";
    }
  }

  if (!title) title = sku;
  if (!description) description = "";

  return {
    sku,
    productType: isSubscription ? "subscription" : "inapp",
    status,
    title: String(title).trim(),
    description: String(description).trim(),
    priceMicros,
    currency,
    formattedPrice,
    purchaseType: String(rawItem.purchaseType || (isSubscription ? "subscription" : "managedUserPurchase")),
    defaultLanguage,
    listings,
    rawDetails: rawItem,
    syncedAt,
  };
}

async function fetchPaginatedPlayList(baseUrl, headers, listKey, productType, fetchedAt) {
  const collected = [];
  let pageToken = "";
  let pages = 0;

  while (pages < MAX_GOOGLE_PAGES) {
    pages += 1;
    const reqUrl = pageToken ? `${baseUrl}?token=${encodeURIComponent(pageToken)}` : baseUrl;
    const res = await fetch(reqUrl, { method: "GET", headers });
    if (!res.ok) {
      const errorText = await res.text();
      let errJson = null;
      try {
        errJson = JSON.parse(errorText);
      } catch {
        errJson = null;
      }
      const msg = errJson?.error?.message || errorText.slice(0, 200) || `HTTP ${res.status}`;
      return { ok: false, status: res.status, message: msg, items: collected };
    }
    const data = await res.json();
    const list = Array.isArray(data?.[listKey]) ? data[listKey] : [];
    for (const raw of list) {
      const normalized = normalizeIapProduct(raw, productType, fetchedAt);
      if (normalized) {
        collected.push(normalized);
      }
    }
    const nextToken = String(data?.tokenPagination?.nextPageToken || data?.nextPageToken || "").trim();
    if (!nextToken) break;
    pageToken = nextToken;
  }

  return { ok: true, status: 200, message: null, items: collected };
}

/**
 * Directly fetch In-App Products and Subscriptions from Google Play Developer API.
 */
export async function fetchGooglePlayInAppProducts(env, { packageName = null } = {}) {
  const serviceAccount = parseGoogleServiceAccount(env);
  if (!serviceAccount) {
    const err = new Error(
      "Google 서비스 계정(FIREBASE_SERVICE_ACCOUNT_JSON 또는 GOOGLE_SERVICE_ACCOUNT_JSON)이 설정되어 있지 않습니다."
    );
    err.status = 400;
    throw err;
  }

  const cleanPackageName = normalizeAndroidPackageName(packageName || env?.GOOGLE_PLAY_PACKAGE_NAME);
  if (!cleanPackageName) {
    const err = new Error(
      "Android 패키지명(GOOGLE_PLAY_PACKAGE_NAME)이 설정되지 않았거나 형식이 올바르지 않습니다."
    );
    err.status = 400;
    throw err;
  }

  const accessToken = await getGoogleOAuthAccessToken(serviceAccount, [ANDROID_PUBLISHER_SCOPE]);
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/json",
  };

  const fetchedAt = new Date().toISOString();
  const results = [];
  const errors = [];

  // 1. Fetch managed in-app products (inappproducts)
  try {
    const inappUrl = `${GOOGLE_PLAY_API_BASE}/${encodeURIComponent(cleanPackageName)}/inappproducts`;
    const inappRes = await fetchPaginatedPlayList(inappUrl, headers, "inappproduct", "inapp", fetchedAt);
    if (inappRes.ok) {
      results.push(...inappRes.items);
    } else {
      errors.push(`인앱 상품 목록 조회 실패 (${inappRes.status}): ${inappRes.message}`);
    }
  } catch (err) {
    errors.push(`인앱 상품 API 호출 에러: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 2. Fetch subscriptions if available (optional)
  try {
    const subUrl = `${GOOGLE_PLAY_API_BASE}/${encodeURIComponent(cleanPackageName)}/subscriptions`;
    const subRes = await fetchPaginatedPlayList(subUrl, headers, "subscriptions", "subscription", fetchedAt);
    if (subRes.ok) {
      results.push(...subRes.items);
    } else if (subRes.status !== 404 && subRes.status !== 403) {
      errors.push(`구독 상품 목록 조회 실패 (${subRes.status}): ${subRes.message}`);
    }
  } catch {
    // Subscriptions may not be configured; ignore safely
  }

  if (results.length === 0 && errors.length > 0) {
    const err = new Error(errors.join(" / "));
    err.status = 502;
    throw err;
  }

  return {
    packageName: cleanPackageName,
    products: results,
    fetchedAt,
    warnings: errors,
  };
}

/**
 * Reloads in-memory IAP products cache directly from D1 (no Google API call).
 */
export async function reloadIapMemoryCacheFromDb(env) {
  if (!env?.DB) {
    setIapMemoryCache([], null, null);
    return { count: 0, syncedAt: null };
  }
  const dbProducts = await listIapProductsFromDb(env.DB, { activeOnly: false });
  const syncedAt = await getIapLastSyncedAtFromDb(env.DB);
  setIapMemoryCache(dbProducts, syncedAt || null, env.DB);
  return { count: dbProducts.length, syncedAt: syncedAt || null };
}

/**
 * Initializes and warms up in-memory IAP products cache.
 * Sequence:
 * 1. If already loaded in memory for the same DB binding and not forcing refresh, return immediately.
 * 2. Check D1 `iap_products`. If present, load into memory.
 * 3. If D1 is empty (or forceRefreshGoogle is true) and Google credentials are configured,
 *    fetch from Google Play Console, save to D1 and KV mirror, and load into memory.
 */
export async function initializeIapProductsCache(env, { forceRefreshGoogle = false } = {}) {
  const dbChanged = env?.DB && iapMemoryCacheDb !== env.DB;
  if (iapMemoryCache !== null && !forceRefreshGoogle && !dbChanged) {
    return iapMemoryCache;
  }

  if (iapWarmupPromise && !forceRefreshGoogle) {
    return await iapWarmupPromise;
  }

  iapWarmupPromise = (async () => {
    try {
      // 1. If not forcing Google refresh, check D1 first
      if (env?.DB && !forceRefreshGoogle) {
        try {
          const dbProducts = await listIapProductsFromDb(env.DB, { activeOnly: false });
          if (dbProducts && dbProducts.length > 0) {
            const syncedAt = await getIapLastSyncedAtFromDb(env.DB);
            setIapMemoryCache(dbProducts, syncedAt || new Date().toISOString(), env.DB);
            return iapMemoryCache;
          }
        } catch (dbErr) {
          console.warn("[IAP] D1 cache lookup warning:", dbErr);
        }
      }

      // 2. If D1 is empty or forceRefreshGoogle requested, attempt Google Play fetch
      let hasGoogleAuth = false;
      try {
        hasGoogleAuth = Boolean(parseGoogleServiceAccount(env));
      } catch {
        hasGoogleAuth = false;
      }
      const hasPackage = Boolean(normalizeAndroidPackageName(env?.GOOGLE_PLAY_PACKAGE_NAME));

      if (hasGoogleAuth && hasPackage) {
        try {
          const fetched = await fetchGooglePlayInAppProducts(env);
          if (env?.DB && fetched.products.length > 0) {
            await upsertIapProductsInDb(env.DB, fetched.products, {
              syncedAt: fetched.fetchedAt,
              markMissingInactive: false,
            });
          }
          setIapMemoryCache(fetched.products, fetched.fetchedAt, env?.DB || null);

          if (env?.CACHE_KV && typeof env.CACHE_KV.put === "function") {
            try {
              await env.CACHE_KV.put(
                KV_IAP_PRODUCTS_KEY,
                JSON.stringify({ products: fetched.products, syncedAt: fetched.fetchedAt })
              );
            } catch (kvErr) {
              console.warn("[IAP] KV cache update warning:", kvErr);
            }
          }

          return iapMemoryCache;
        } catch (googleErr) {
          console.warn("[IAP] Google Play fetch during warmup skipped/failed:", googleErr.message);
        }
      }

      // 3. Fallback: mark cache initialized as empty for this isolate so user requests stay fast
      if (iapMemoryCache === null || dbChanged) {
        setIapMemoryCache([], null, env?.DB || null);
      }
      return iapMemoryCache;
    } finally {
      iapWarmupPromise = null;
    }
  })();

  return await iapWarmupPromise;
}

/**
 * Admin action: Sync latest in-app products from Google Play Console into D1, KV mirror, and memory cache.
 */
export async function syncIapProductsFromGoogle(
  env,
  { packageName = null, syncedBy = "admin", markMissingInactive = true } = {}
) {
  const fetched = await fetchGooglePlayInAppProducts(env, { packageName });

  let savedToDbCount = 0;
  let inactivatedCount = 0;
  let effectiveProducts = fetched.products;

  if (env?.DB) {
    const dbRes = await upsertIapProductsInDb(env.DB, fetched.products, {
      syncedAt: fetched.fetchedAt,
      markMissingInactive: Boolean(markMissingInactive),
    });
    savedToDbCount = dbRes.savedCount;
    inactivatedCount = dbRes.inactivatedCount;
    // Reload full list from DB so inactivated historical SKUs are reflected consistently in memory
    effectiveProducts = await listIapProductsFromDb(env.DB, { activeOnly: false });
  }

  setIapMemoryCache(effectiveProducts, fetched.fetchedAt, env?.DB || null);

  if (env?.CACHE_KV && typeof env.CACHE_KV.put === "function") {
    try {
      await env.CACHE_KV.put(
        KV_IAP_PRODUCTS_KEY,
        JSON.stringify({
          products: effectiveProducts,
          syncedAt: fetched.fetchedAt,
          syncedBy,
        })
      );
    } catch (kvErr) {
      console.warn("[IAP] KV sync warning:", kvErr);
    }
  }

  return {
    ok: true,
    packageName: fetched.packageName,
    syncedCount: fetched.products.length,
    savedToDbCount,
    inactivatedCount,
    warnings: fetched.warnings,
    syncedAt: fetched.fetchedAt,
    products: effectiveProducts,
  };
}

/**
 * Returns diagnostic & configuration status for Google Play IAP.
 */
export async function getIapConfigStatus(env) {
  let serviceAccount = null;
  let serviceAccountError = null;
  try {
    serviceAccount = parseGoogleServiceAccount(env);
  } catch (err) {
    serviceAccountError = err instanceof Error ? err.message : String(err);
  }

  const packageName = normalizeAndroidPackageName(env?.GOOGLE_PLAY_PACKAGE_NAME) || null;
  let dbCount = 0;
  let lastSyncedAt = iapLastSyncedAt;

  if (env?.DB) {
    try {
      dbCount = await countIapProductsInDb(env.DB);
      if (!lastSyncedAt) {
        lastSyncedAt = await getIapLastSyncedAtFromDb(env.DB);
      }
    } catch {
      // ignore
    }
  }

  const missingConfig = [];
  if (!serviceAccount) {
    missingConfig.push("FIREBASE_SERVICE_ACCOUNT_JSON (또는 GOOGLE_SERVICE_ACCOUNT_JSON)");
  }
  if (!packageName) {
    missingConfig.push("GOOGLE_PLAY_PACKAGE_NAME");
  }

  return {
    serviceAccountConfigured: Boolean(serviceAccount),
    serviceAccountEmail: serviceAccount?.clientEmail || null,
    serviceAccountError,
    packageName,
    missingConfig,
    memoryCacheLoaded: isIapMemoryCacheLoaded(),
    memoryCacheCount: iapMemoryCache ? iapMemoryCache.length : 0,
    activeProductsCount: iapMemoryCache ? iapMemoryCache.filter((p) => p.status === "active").length : 0,
    dbCount,
    lastSyncedAt,
  };
}
