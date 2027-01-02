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
  extractOptionTrailingCount,
  extractSkuTrailingCount,
  getIapLastSyncedAtFromDb,
  listIapProductRulesFromDb,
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

function normalizeOfferTags(rawTags) {
  if (!Array.isArray(rawTags)) return [];
  return rawTags
    .map((entry) => {
      if (typeof entry === "string") return entry.trim();
      if (entry && typeof entry === "object" && entry.tag) return String(entry.tag).trim();
      return "";
    })
    .filter(Boolean);
}

export function extractPurchaseOptions(rawItem, { activeOnly = false } = {}) {
  const rawOptions = Array.isArray(rawItem?.purchaseOptions) ? rawItem.purchaseOptions : [];
  const options = [];
  for (const opt of rawOptions) {
    if (!opt || typeof opt !== "object") continue;
    const state = String(opt.state || "ACTIVE").toUpperCase();
    if (activeOnly && state !== "ACTIVE") continue;

    const regionalCfg = pickPreferredRegionalConfig(opt.regionalPricingAndAvailabilityConfigs);
    const extracted = extractPriceFromMoneyObject(regionalCfg?.price);
    const priceMicros = extracted?.priceMicros ?? 0;
    const currency = extracted?.currency || "KRW";
    const buyOption = opt.buyOption && typeof opt.buyOption === "object" ? opt.buyOption : null;
    const rentOption = opt.rentOption && typeof opt.rentOption === "object" ? opt.rentOption : null;

    options.push({
      purchaseOptionId: String(opt.purchaseOptionId || "").trim(),
      state,
      type: rentOption ? "rent" : buyOption ? "buy" : "standard",
      ...(buyOption
        ? {
            legacyCompatible: Boolean(buyOption.legacyCompatible),
            multiQuantityEnabled: Boolean(buyOption.multiQuantityEnabled),
          }
        : {}),
      ...(rentOption
        ? {
            rentalPeriod: rentOption.rentalPeriod || null,
            expirationPeriod: rentOption.expirationPeriod || null,
          }
        : {}),
      priceMicros,
      currency,
      formattedPrice: formatPrice(priceMicros, currency),
      regionCode: regionalCfg?.regionCode ? String(regionalCfg.regionCode).toUpperCase() : null,
      availability: regionalCfg?.availability ? String(regionalCfg.availability).toUpperCase() : null,
      offerTags: normalizeOfferTags(opt.offerTags),
    });
  }
  return options;
}

export function extractBasePlans(rawItem, { activeOnly = false } = {}) {
  const rawPlans = Array.isArray(rawItem?.basePlans) ? rawItem.basePlans : [];
  const plans = [];
  for (const plan of rawPlans) {
    if (!plan || typeof plan !== "object") continue;
    const state = String(plan.state || "ACTIVE").toUpperCase();
    if (activeOnly && state !== "ACTIVE") continue;

    const regionalCfg = pickPreferredRegionalConfig(plan.regionalConfigs);
    const extracted =
      extractPriceFromMoneyObject(regionalCfg?.price) ||
      extractPriceFromMoneyObject(plan.pricingPhases?.[0]?.price);
    const priceMicros = extracted?.priceMicros ?? 0;
    const currency = extracted?.currency || "KRW";
    const billingPeriodDuration =
      plan.autoRenewingBasePlanType?.billingPeriodDuration ||
      plan.prepaidBasePlanType?.billingPeriodDuration ||
      plan.installmentsBasePlanType?.billingPeriodDuration ||
      null;
    const planType = plan.installmentsBasePlanType
      ? "installment"
      : plan.prepaidBasePlanType
        ? "prepaid"
        : plan.autoRenewingBasePlanType
          ? "auto_renewing"
          : "standard";
    const committedPaymentsCount =
      plan.installmentsBasePlanType?.committedPaymentsCount !== undefined
        ? Number(plan.installmentsBasePlanType.committedPaymentsCount)
        : null;

    plans.push({
      basePlanId: String(plan.basePlanId || "").trim(),
      state,
      planType,
      priceMicros,
      currency,
      formattedPrice: formatPrice(priceMicros, currency),
      regionCode: regionalCfg?.regionCode ? String(regionalCfg.regionCode).toUpperCase() : null,
      billingPeriodDuration,
      ...(committedPaymentsCount !== null && Number.isFinite(committedPaymentsCount)
        ? { committedPaymentsCount }
        : {}),
      offerTags: normalizeOfferTags(plan.offerTags),
    });
  }
  return plans;
}

export function buildPublicUsageLimitFromRule(rule) {
  if (!rule || typeof rule !== "object" || rule.isActive === false) return null;
  const quotaKey = String(rule.quotaKey || "default");
  const grantType = String(rule.grantType || "count");
  const grantCount = grantType === "count" ? Math.max(0, Number(rule.grantCount ?? 0)) : 0;
  const unlimitedDays = grantType === "unlimited_days" ? Math.max(0, Number(rule.unlimitedDays ?? 0)) : 0;
  const isUnlimited =
    grantType === "unlimited_days" || grantType === "unlimited_forever" || grantType === "rtdn";
  let label = "";
  if (grantType === "rtdn") {
    label = "RTDN 구독 무제한";
  } else if (grantType === "unlimited_forever") {
    label = "평생 무제한";
  } else if (grantType === "unlimited_days") {
    label = `${unlimitedDays}일 무제한`;
  } else {
    label = `${grantCount}회 이용`;
  }
  return {
    quotaKey,
    grantType,
    limitCount: grantType === "count" ? grantCount : null,
    grantCount,
    unlimitedDays,
    isUnlimited,
    label,
    ruleSource: rule.ruleSource || "db_rule",
    ...(rule.matchedKey ? { matchedKey: rule.matchedKey } : {}),
    ...(rule.matchedBy ? { matchedBy: rule.matchedBy } : {}),
  };
}

function attachOptionRules(options, idField, optionGrantRules, fallbackRule, { publicOnly = true } = {}) {
  const optRules = optionGrantRules && typeof optionGrantRules === "object" ? optionGrantRules : {};
  return options.map((opt) => {
    const optId = String(opt?.[idField] || "").trim();
    const resolvedRule = (optId && optRules[optId] !== undefined ? optRules[optId] : fallbackRule) || null;
    const usageLimit = buildPublicUsageLimitFromRule(resolvedRule);
    return {
      ...opt,
      grantRule: publicOnly
        ? usageLimit
          ? { ...usageLimit }
          : null
        : resolvedRule,
      usageLimit,
    };
  });
}

export function formatPublicIapProduct(item, { lang = null } = {}) {
  if (!item || typeof item !== "object") return null;
  if (item.status && String(item.status).toLowerCase() !== "active") return null;

  const listings = item.listings && typeof item.listings === "object" ? item.listings : {};
  const requestedLang = lang ? String(lang).trim() : "";
  const localized = requestedLang ? listings[requestedLang] : null;
  const rawDetails = item.rawDetails && typeof item.rawDetails === "object" ? item.rawDetails : {};
  const rawPurchaseOptions = extractPurchaseOptions(rawDetails, { activeOnly: true });
  const rawBasePlans = extractBasePlans(rawDetails, { activeOnly: true });
  const purchaseOptions = attachOptionRules(
    rawPurchaseOptions,
    "purchaseOptionId",
    item.optionGrantRules,
    item.grantRule,
    { publicOnly: true }
  );
  const basePlans = attachOptionRules(
    rawBasePlans,
    "basePlanId",
    item.optionGrantRules,
    item.grantRule,
    { publicOnly: true }
  );

  const isSubscription =
    item.productType === "subscription" ||
    item.purchaseType === "subscription" ||
    (Array.isArray(rawDetails.basePlans) && rawDetails.basePlans.length > 0);
  if (isSubscription && basePlans.length === 0) {
    return null;
  }

  const usageLimit = buildPublicUsageLimitFromRule(item.grantRule);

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
    purchaseOptions,
    defaultPurchaseOptionId: purchaseOptions[0]?.purchaseOptionId || null,
    ...(item.productType === "subscription" || basePlans.length > 0 ? { basePlans } : {}),
    grantRule: usageLimit ? { ...usageLimit } : null,
    usageLimit,
    syncedAt: item.syncedAt || iapLastSyncedAt || null,
  };
}

export function formatAdminIapProduct(item, { includeRaw = false } = {}) {
  if (!item || typeof item !== "object") return null;
  const rawDetails = item.rawDetails && typeof item.rawDetails === "object" ? item.rawDetails : {};
  const rawPurchaseOptions = extractPurchaseOptions(rawDetails, { activeOnly: false });
  const rawBasePlans = extractBasePlans(rawDetails, { activeOnly: false });
  const purchaseOptions = attachOptionRules(
    rawPurchaseOptions,
    "purchaseOptionId",
    item.optionGrantRules,
    item.grantRule,
    { publicOnly: false }
  );
  const basePlans = attachOptionRules(
    rawBasePlans,
    "basePlanId",
    item.optionGrantRules,
    item.grantRule,
    { publicOnly: false }
  );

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
    purchaseOptions,
    defaultPurchaseOptionId: purchaseOptions.find((o) => o.state === "ACTIVE")?.purchaseOptionId || purchaseOptions[0]?.purchaseOptionId || null,
    ...(item.productType === "subscription" || basePlans.length > 0 ? { basePlans } : {}),
    grantRule: item.grantRule || null,
    usageLimit: buildPublicUsageLimitFromRule(item.grantRule),
    syncedAt: item.syncedAt || iapLastSyncedAt || null,
    updatedAt: item.updatedAt || null,
  };
  if (includeRaw) {
    base.rawDetails = rawDetails;
  }
  return base;
}

function extractPriceFromMoneyObject(priceObj) {
  if (!priceObj || typeof priceObj !== "object") return null;
  if (priceObj.priceMicros !== undefined && priceObj.priceMicros !== null && priceObj.priceMicros !== "") {
    return {
      priceMicros: Number(priceObj.priceMicros || 0),
      currency: String(priceObj.currency || priceObj.currencyCode || "KRW").toUpperCase(),
    };
  }
  if (priceObj.units !== undefined || priceObj.nanos !== undefined) {
    const units = Number(priceObj.units ?? 0);
    const nanos = Number(priceObj.nanos ?? 0);
    return {
      priceMicros: Math.round(units * 1000000 + nanos / 1000),
      currency: String(priceObj.currencyCode || priceObj.currency || "KRW").toUpperCase(),
    };
  }
  return null;
}

function pickPreferredRegionalConfig(configs, preferredRegion = "KR", preferredCurrency = "KRW") {
  if (!Array.isArray(configs) || configs.length === 0) return null;
  const byRegion = configs.find(
    (c) => String(c?.regionCode || "").toUpperCase() === preferredRegion && c?.price
  );
  if (byRegion) return byRegion;
  const byCurrency = configs.find(
    (c) =>
      String(c?.price?.currencyCode || c?.price?.currency || "").toUpperCase() === preferredCurrency
  );
  if (byCurrency) return byCurrency;
  return configs.find((c) => c?.price) || configs[0];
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

  // Determine status across legacy inappproducts, oneTimeProducts (purchaseOptions), and subscriptions (basePlans)
  let status = "active";
  if (typeof rawItem.status === "string" && rawItem.status.trim()) {
    status = rawItem.status.trim().toLowerCase() === "inactive" ? "inactive" : "active";
  } else if (Array.isArray(rawItem.purchaseOptions) && rawItem.purchaseOptions.length > 0) {
    const hasActiveOption = rawItem.purchaseOptions.some((opt) => {
      const state = String(opt?.state || "").toUpperCase();
      return !state || state === "ACTIVE";
    });
    status = hasActiveOption ? "active" : "inactive";
  } else if (Array.isArray(rawItem.basePlans) && rawItem.basePlans.length > 0) {
    const hasActivePlan = rawItem.basePlans.some((plan) => {
      const state = String(plan?.state || "").toUpperCase();
      return !state || state === "ACTIVE";
    });
    status = hasActivePlan ? "active" : "inactive";
  } else if (isSubscription) {
    // Subscription products with no basePlans cannot be purchased
    status = "inactive";
  }

  // Extract preferred price (KR/KRW first, then defaultPrice, then first regional price)
  let extractedPrice = null;

  // 1) oneTimeProducts: purchaseOptions[].regionalPricingAndAvailabilityConfigs[]
  if (Array.isArray(rawItem.purchaseOptions) && rawItem.purchaseOptions.length > 0) {
    const activeOption =
      rawItem.purchaseOptions.find((opt) => !opt?.state || String(opt.state).toUpperCase() === "ACTIVE") ||
      rawItem.purchaseOptions[0];
    const regionalCfg = pickPreferredRegionalConfig(activeOption?.regionalPricingAndAvailabilityConfigs);
    extractedPrice = extractPriceFromMoneyObject(regionalCfg?.price);
  }

  // 2) legacy inappproducts: prices["KR"] or defaultPrice
  if (!extractedPrice && rawItem.prices && typeof rawItem.prices === "object") {
    extractedPrice = extractPriceFromMoneyObject(rawItem.prices.KR);
  }
  if (!extractedPrice && rawItem.defaultPrice) {
    extractedPrice = extractPriceFromMoneyObject(rawItem.defaultPrice);
  }

  // 3) subscriptions: basePlans[].regionalConfigs[] or pricingPhases[]
  if (!extractedPrice && Array.isArray(rawItem.basePlans) && rawItem.basePlans.length > 0) {
    const activePlan =
      rawItem.basePlans.find((plan) => !plan?.state || String(plan.state).toUpperCase() === "ACTIVE") ||
      rawItem.basePlans[0];
    const regionalCfg = pickPreferredRegionalConfig(activePlan?.regionalConfigs);
    extractedPrice = extractPriceFromMoneyObject(regionalCfg?.price);
    if (!extractedPrice) {
      extractedPrice = extractPriceFromMoneyObject(activePlan?.pricingPhases?.[0]?.price);
    }
  }

  const priceMicros = extractedPrice?.priceMicros ?? 0;
  const currency = extractedPrice?.currency || "KRW";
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

  let title = listings["ko-KR"]?.title || listings["ko"]?.title || listings[defaultLanguage]?.title;
  let description =
    listings["ko-KR"]?.description || listings["ko"]?.description || listings[defaultLanguage]?.description;

  if (!title) {
    const firstListing = Object.values(listings)[0];
    if (firstListing && typeof firstListing === "object") {
      title = firstListing.title || "";
      if (!description) description = firstListing.description || "";
    }
  }

  if (!title) title = sku;
  if (!description) description = "";

  const purchaseType = isSubscription
    ? "subscription"
    : String(rawItem.purchaseType || (Array.isArray(rawItem.purchaseOptions) ? "oneTimeProduct" : "managedUserPurchase"));

  return {
    sku,
    productType: isSubscription ? "subscription" : "inapp",
    status,
    title: String(title).trim(),
    description: String(description).trim(),
    priceMicros,
    currency,
    formattedPrice,
    purchaseType,
    defaultLanguage,
    listings,
    rawDetails: rawItem,
    syncedAt,
  };
}

async function fetchPaginatedPlayList(
  baseUrl,
  headers,
  listKey,
  productType,
  fetchedAt,
  { tokenParam = "token" } = {}
) {
  const collected = [];
  let pageToken = "";
  let pages = 0;

  while (pages < MAX_GOOGLE_PAGES) {
    pages += 1;
    const reqUrl = pageToken
      ? `${baseUrl}?${encodeURIComponent(tokenParam)}=${encodeURIComponent(pageToken)}`
      : baseUrl;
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
 * Directly fetch One-Time Products (new API), legacy In-App Products, and Subscriptions from Google Play Developer API.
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
  const bySku = new Map();
  const errors = [];
  const sources = [];

  // 1. Fetch new Monetization One-Time Products API (oneTimeProducts)
  try {
    const oneTimeUrl = `${GOOGLE_PLAY_API_BASE}/${encodeURIComponent(cleanPackageName)}/oneTimeProducts`;
    const oneTimeRes = await fetchPaginatedPlayList(
      oneTimeUrl,
      headers,
      "oneTimeProducts",
      "inapp",
      fetchedAt,
      { tokenParam: "pageToken" }
    );
    if (oneTimeRes.ok) {
      sources.push("oneTimeProducts");
      for (const item of oneTimeRes.items) {
        bySku.set(item.sku, item);
      }
    } else if (oneTimeRes.status !== 404) {
      errors.push(`일회성 상품(oneTimeProducts) 조회 실패 (${oneTimeRes.status}): ${oneTimeRes.message}`);
    }
  } catch (err) {
    errors.push(`일회성 상품 API 호출 에러: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 2. Fetch legacy managed in-app products (inappproducts) for backward compatibility
  try {
    const inappUrl = `${GOOGLE_PLAY_API_BASE}/${encodeURIComponent(cleanPackageName)}/inappproducts`;
    const inappRes = await fetchPaginatedPlayList(
      inappUrl,
      headers,
      "inappproduct",
      "inapp",
      fetchedAt,
      { tokenParam: "token" }
    );
    if (inappRes.ok) {
      sources.push("inappproducts");
      for (const item of inappRes.items) {
        if (!bySku.has(item.sku)) {
          bySku.set(item.sku, item);
        }
      }
    } else if (bySku.size === 0 && inappRes.status !== 404) {
      errors.push(`인앱 상품 목록(inappproducts) 조회 실패 (${inappRes.status}): ${inappRes.message}`);
    }
  } catch (err) {
    if (bySku.size === 0) {
      errors.push(`인앱 상품 API 호출 에러: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // 3. Fetch subscriptions (subscriptions)
  try {
    const subUrl = `${GOOGLE_PLAY_API_BASE}/${encodeURIComponent(cleanPackageName)}/subscriptions`;
    const subRes = await fetchPaginatedPlayList(
      subUrl,
      headers,
      "subscriptions",
      "subscription",
      fetchedAt,
      { tokenParam: "pageToken" }
    );
    if (subRes.ok) {
      sources.push("subscriptions");
      for (const item of subRes.items) {
        bySku.set(item.sku, item);
      }
    } else if (subRes.status !== 404 && subRes.status !== 403) {
      errors.push(`구독 상품 목록 조회 실패 (${subRes.status}): ${subRes.message}`);
    }
  } catch {
    // Subscriptions may not be configured; ignore safely
  }

  const results = Array.from(bySku.values());
  if (results.length === 0 && errors.length > 0 && sources.length === 0) {
    const err = new Error(errors.join(" / "));
    err.status = 502;
    throw err;
  }

  return {
    packageName: cleanPackageName,
    products: results,
    sources,
    fetchedAt,
    warnings: errors,
  };
}

function resolveRuleFromMap(ruleMap, productSku, productType, optionId = null) {
  const cleanSku = String(productSku || "").trim();
  const cleanOpt = String(optionId || "").trim();

  if (cleanOpt) {
    const normSku = cleanSku.replace(/-/g, "_");
    const normOpt = cleanOpt.replace(/-/g, "_");
    const candidates = [
      cleanSku ? `${cleanSku}:${cleanOpt}` : null,
      cleanSku ? `${normSku}:${normOpt}` : null,
      cleanOpt,
      normOpt,
      cleanSku ? `${cleanSku}_${cleanOpt}` : null,
      cleanSku ? `${normSku}_${normOpt}` : null,
    ].filter(Boolean);

    for (const key of candidates) {
      const found =
        ruleMap.get(key) ||
        ruleMap.get(key.toLowerCase()) ||
        ruleMap.get(key.replace(/_/g, "-")) ||
        ruleMap.get(key.replace(/-/g, "_"));
      if (found) {
        return {
          ...found,
          ruleSource: "db_option_rule",
          matchedKey: key,
          matchedBy: "optionId",
        };
      }
    }
    if (productType !== "subscription") {
      const optTrailing = extractOptionTrailingCount(cleanOpt);
      if (optTrailing !== null && optTrailing <= 1000000) {
        return {
          sku: cleanOpt,
          quotaKey: "default",
          grantType: "count",
          grantCount: optTrailing,
          unlimitedDays: 0,
          isActive: true,
          description: `옵션 ID 접미사(-${optTrailing}) 자동 규칙`,
          ruleSource: "option_sku_suffix",
          matchedKey: cleanOpt,
          matchedBy: "optionId",
        };
      }
    }
  }

  if (cleanSku) {
    const normSku = cleanSku.replace(/-/g, "_");
    const skuCandidates = [cleanSku, normSku, cleanSku.replace(/_/g, "-")];
    for (const key of skuCandidates) {
      const found = ruleMap.get(key) || ruleMap.get(key.toLowerCase());
      if (found) {
        return {
          ...found,
          ruleSource: "db_rule",
          matchedKey: key,
          matchedBy: "productId",
        };
      }
    }
    if (productType !== "subscription") {
      const trailing = extractSkuTrailingCount(cleanSku);
      if (trailing !== null && trailing <= 1000000) {
        return {
          sku: cleanSku,
          quotaKey: "default",
          grantType: "count",
          grantCount: trailing,
          unlimitedDays: 0,
          isActive: true,
          description: `SKU 접미사(_${trailing}) 자동 규칙`,
          ruleSource: "sku_suffix",
          matchedKey: cleanSku,
          matchedBy: "productId",
        };
      }
    }
  }

  return null;
}

async function enrichIapProductsWithRules(db, products) {
  const list = Array.isArray(products) ? products : [];
  const ruleMap = new Map();
  if (db) {
    try {
      const rules = await listIapProductRulesFromDb(db);
      for (const r of rules) {
        if (r?.sku) {
          ruleMap.set(r.sku, { ...r, ruleSource: "db_rule" });
          ruleMap.set(r.sku.toLowerCase(), { ...r, ruleSource: "db_rule" });
          ruleMap.set(r.sku.replace(/-/g, "_"), { ...r, ruleSource: "db_rule" });
          ruleMap.set(r.sku.replace(/_/g, "-"), { ...r, ruleSource: "db_rule" });
        }
      }
    } catch {
      // ignore if rules unavailable
    }
  }

  return list.map((item) => {
    if (!item || typeof item !== "object") return item;
    const productLevelRule = resolveRuleFromMap(ruleMap, item.sku, item.productType, null);
    const rawDetails = item.rawDetails && typeof item.rawDetails === "object" ? item.rawDetails : {};
    const optionGrantRules = {};
    let defaultActiveOptionRule = null;

    const rawPurchaseOptions = Array.isArray(rawDetails.purchaseOptions) ? rawDetails.purchaseOptions : [];
    for (const opt of rawPurchaseOptions) {
      const optId = String(opt?.purchaseOptionId || "").trim();
      if (!optId) continue;
      const optRule = resolveRuleFromMap(ruleMap, item.sku, item.productType, optId);
      optionGrantRules[optId] = optRule;
      const isOptActive = !opt?.state || String(opt.state).toUpperCase() === "ACTIVE";
      if (!defaultActiveOptionRule && isOptActive && optRule && optRule.isActive !== false) {
        defaultActiveOptionRule = optRule;
      }
    }

    const rawBasePlans = Array.isArray(rawDetails.basePlans) ? rawDetails.basePlans : [];
    for (const plan of rawBasePlans) {
      const planId = String(plan?.basePlanId || "").trim();
      if (!planId) continue;
      const planRule = resolveRuleFromMap(ruleMap, item.sku, item.productType, planId);
      optionGrantRules[planId] = planRule;
      const isPlanActive = !plan?.state || String(plan.state).toUpperCase() === "ACTIVE";
      if (!defaultActiveOptionRule && isPlanActive && planRule && planRule.isActive !== false) {
        defaultActiveOptionRule = planRule;
      }
    }

    return {
      ...item,
      grantRule: productLevelRule || defaultActiveOptionRule || null,
      optionGrantRules,
    };
  });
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
  const enriched = await enrichIapProductsWithRules(env.DB, dbProducts);
  const syncedAt = await getIapLastSyncedAtFromDb(env.DB);
  setIapMemoryCache(enriched, syncedAt || null, env.DB);
  return { count: enriched.length, syncedAt: syncedAt || null };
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
            const enriched = await enrichIapProductsWithRules(env.DB, dbProducts);
            const syncedAt = await getIapLastSyncedAtFromDb(env.DB);
            setIapMemoryCache(enriched, syncedAt || new Date().toISOString(), env.DB);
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
          let effectiveProducts = fetched.products;
          if (env?.DB && fetched.products.length > 0) {
            await upsertIapProductsInDb(env.DB, fetched.products, {
              syncedAt: fetched.fetchedAt,
              markMissingInactive: false,
            });
            effectiveProducts = await listIapProductsFromDb(env.DB, { activeOnly: false });
          }
          const enriched = await enrichIapProductsWithRules(env?.DB, effectiveProducts);
          setIapMemoryCache(enriched, fetched.fetchedAt, env?.DB || null);

          if (env?.CACHE_KV && typeof env.CACHE_KV.put === "function") {
            try {
              await env.CACHE_KV.put(
                KV_IAP_PRODUCTS_KEY,
                JSON.stringify({ products: enriched, syncedAt: fetched.fetchedAt })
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
  {
    packageName = null,
    syncedBy = "admin",
    markMissingInactive = true,
    overwriteExistingRules = false,
  } = {}
) {
  const fetched = await fetchGooglePlayInAppProducts(env, { packageName });

  let savedToDbCount = 0;
  let inactivatedCount = 0;
  let autoRegisteredRulesCount = 0;
  let autoUpdatedRulesCount = 0;
  let autoRules = [];
  let effectiveProducts = fetched.products;

  if (env?.DB) {
    const dbRes = await upsertIapProductsInDb(env.DB, fetched.products, {
      syncedAt: fetched.fetchedAt,
      markMissingInactive: Boolean(markMissingInactive),
      overwriteExistingRules: Boolean(overwriteExistingRules),
    });
    savedToDbCount = dbRes.savedCount;
    inactivatedCount = dbRes.inactivatedCount;
    autoRegisteredRulesCount = Number(dbRes.autoRegisteredRulesCount ?? 0);
    autoUpdatedRulesCount = Number(dbRes.autoUpdatedRulesCount ?? 0);
    autoRules = Array.isArray(dbRes.autoRules) ? dbRes.autoRules : [];
    // Reload full list from DB so inactivated historical SKUs are reflected consistently in memory
    effectiveProducts = await listIapProductsFromDb(env.DB, { activeOnly: false });
  }

  effectiveProducts = await enrichIapProductsWithRules(env?.DB, effectiveProducts);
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
    autoRegisteredRulesCount,
    autoUpdatedRulesCount,
    autoRules,
    sources: fetched.sources,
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

async function callGooglePlayVerifyEndpoint(url, headers) {
  const res = await fetch(url, { method: "GET", headers });
  const rawText = await res.text();
  let json = null;
  try {
    json = rawText ? JSON.parse(rawText) : null;
  } catch {
    json = null;
  }
  return { ok: res.ok, status: res.status, rawText, json };
}

function parseSubscriptionV2VerifyResult(json, cleanSku, { requireCompleted = true } = {}) {
  const state = String(json?.subscriptionState || "").toUpperCase();
  const rawLineItems = Array.isArray(json?.lineItems) ? json.lineItems : [];
  const lineItems = rawLineItems.map((item) => ({
    productId: item?.productId ? String(item.productId) : null,
    expiryTime: item?.expiryTime ? String(item.expiryTime) : null,
    basePlanId: item?.offerDetails?.basePlanId ? String(item.offerDetails.basePlanId) : null,
    offerId: item?.offerDetails?.offerId ? String(item.offerDetails.offerId) : null,
    offerTags: Array.isArray(item?.offerDetails?.offerTags)
      ? item.offerDetails.offerTags.map((t) => String(t)).filter(Boolean)
      : [],
    autoRenewEnabled:
      typeof item?.autoRenewingPlan?.autoRenewEnabled === "boolean"
        ? item.autoRenewingPlan.autoRenewEnabled
        : null,
    isPrepaid: Boolean(item?.prepaidPlan),
    prepaidAllowExtendAfterTime: item?.prepaidPlan?.allowExtendAfterTime || null,
  }));

  const matchedItem = cleanSku
    ? lineItems.find((item) => item.productId === cleanSku)
    : lineItems[0] || null;
  if (cleanSku && lineItems.length > 0 && !matchedItem) {
    const err = new Error("결제 토큰의 구독 상품이 요청한 SKU와 일치하지 않습니다.");
    err.status = 400;
    err.code = "SKU_MISMATCH";
    throw err;
  }

  const expiryTime = matchedItem?.expiryTime || null;
  const expiryMs = expiryTime ? Date.parse(expiryTime) : NaN;
  const hasFutureExpiry = !Number.isNaN(expiryMs) && expiryMs > Date.now();
  const isPending = state === "SUBSCRIPTION_STATE_PENDING";
  const isOnHold = state === "SUBSCRIPTION_STATE_ON_HOLD";
  const isPaused = state === "SUBSCRIPTION_STATE_PAUSED";
  const isInGracePeriod = state === "SUBSCRIPTION_STATE_IN_GRACE_PERIOD";
  const willCancelAtExpiry = state === "SUBSCRIPTION_STATE_CANCELED" && hasFutureExpiry;
  const isExpired =
    state === "SUBSCRIPTION_STATE_EXPIRED" ||
    (state === "SUBSCRIPTION_STATE_CANCELED" && !hasFutureExpiry);
  const isActive =
    state === "SUBSCRIPTION_STATE_ACTIVE" ||
    isInGracePeriod ||
    willCancelAtExpiry;
  const isCanceled = !isActive && !isPending;

  if (requireCompleted && !isActive) {
    if (isPending) {
      const err = new Error("구독 결제 승인 대기 중입니다. 완료되면 자동 반영됩니다.");
      err.status = 200;
      err.code = "PURCHASE_PENDING";
      err.isPending = true;
      err.purchaseState = state;
      throw err;
    }
    const err = new Error(`구독이 활성 상태가 아닙니다. (state: ${state || "UNKNOWN"})`);
    err.status = 402;
    err.code = "SUBSCRIPTION_NOT_ACTIVE";
    err.isCanceled = isCanceled;
    err.purchaseState = state;
    throw err;
  }

  const canceledReason =
    json?.canceledStateContext && typeof json.canceledStateContext === "object"
      ? Object.keys(json.canceledStateContext)[0] || null
      : null;

  return {
    verified: isActive,
    isCompleted: isActive,
    isEntitled: isActive,
    isPending,
    isCanceled,
    isOnHold,
    isPaused,
    isInGracePeriod,
    isExpired,
    willCancelAtExpiry,
    canceledReason,
    apiSource: "subscriptionsv2",
    productType: "subscription",
    sku: matchedItem?.productId || cleanSku || null,
    orderId: json?.latestOrderId ? String(json.latestOrderId) : null,
    subscriptionState: state,
    purchaseState: state,
    basePlanId: matchedItem?.basePlanId || null,
    offerId: matchedItem?.offerId || null,
    offerTags: matchedItem?.offerTags || [],
    purchaseOptionId: null,
    quantity: 1,
    autoRenewEnabled: matchedItem?.autoRenewEnabled ?? null,
    isPrepaid: matchedItem?.isPrepaid ?? false,
    startTime: json?.startTime || null,
    expiryTime,
    acknowledgementState: json?.acknowledgementState || null,
    consumptionState: null,
    regionCode: json?.regionCode || null,
    testPurchase: Boolean(json?.testPurchaseContext),
    lineItems,
  };
}

export function normalizePurchaseState(rawState) {
  if (rawState === 0 || rawState === "0") return "PURCHASED";
  if (rawState === 1 || rawState === "1") return "CANCELED";
  if (rawState === 2 || rawState === "2" || rawState === 4 || rawState === "4") return "PENDING";
  const s = String(rawState ?? "").toUpperCase().trim();
  if (s === "PURCHASED" || s === "COMPLETED" || s === "SUBSCRIPTION_STATE_ACTIVE") return "PURCHASED";
  if (s === "PENDING" || s === "PAYMENT_PENDING" || s === "SUBSCRIPTION_STATE_PENDING") return "PENDING";
  if (
    s === "CANCELED" ||
    s === "CANCELLED" ||
    s === "REFUNDED" ||
    s === "SUBSCRIPTION_STATE_CANCELED" ||
    s === "SUBSCRIPTION_STATE_EXPIRED"
  ) {
    return "CANCELED";
  }
  return s || "UNKNOWN";
}

export function isPurchasePending(rawState) {
  return normalizePurchaseState(rawState) === "PENDING";
}

export function isPurchaseCanceled(rawState) {
  return normalizePurchaseState(rawState) === "CANCELED";
}

export function isPurchaseCompleted(rawState) {
  return normalizePurchaseState(rawState) === "PURCHASED";
}

function parseProductV2VerifyResult(json, cleanSku, { requireCompleted = true } = {}) {
  const state = normalizePurchaseState(json?.purchaseStateContext?.purchaseState);
  const isCompleted = state === "PURCHASED";
  const isPending = state === "PENDING";
  const isCanceled = state === "CANCELED";
  if (requireCompleted && !isCompleted) {
    if (isPending) {
      const err = new Error("결제 승인 대기 중입니다. 완료되면 자동 반영됩니다.");
      err.status = 200;
      err.code = "PURCHASE_PENDING";
      err.isPending = true;
      err.purchaseState = "PENDING";
      throw err;
    }
    const err = new Error(`결제가 완료된 상태가 아닙니다. (purchaseState: ${state || "UNKNOWN"})`);
    err.status = 402;
    err.code = isCanceled ? "PURCHASE_CANCELED" : "PURCHASE_NOT_COMPLETED";
    err.isCanceled = isCanceled;
    err.purchaseState = state;
    throw err;
  }

  const rawLineItems = Array.isArray(json?.productLineItem) ? json.productLineItem : [];
  const lineItems = rawLineItems.map((item) => ({
    productId: item?.productId ? String(item.productId) : null,
    quantity: item?.quantity !== undefined ? Math.max(1, Number(item.quantity) || 1) : 1,
    purchaseOptionId: item?.productOfferDetails?.purchaseOptionId
      ? String(item.productOfferDetails.purchaseOptionId)
      : null,
    offerId: item?.productOfferDetails?.offerId ? String(item.productOfferDetails.offerId) : null,
    offerTags: Array.isArray(item?.productOfferDetails?.offerTags)
      ? item.productOfferDetails.offerTags.map((t) => String(t)).filter(Boolean)
      : [],
    consumptionState:
      item?.productOfferDetails?.consumptionState ??
      item?.consumptionState ??
      json?.consumptionState ??
      null,
    acknowledgementState:
      item?.productOfferDetails?.acknowledgementState ??
      item?.acknowledgementState ??
      json?.acknowledgementState ??
      null,
  }));

  const matchedItem = cleanSku
    ? lineItems.find((item) => item.productId === cleanSku)
    : lineItems[0] || null;
  if (cleanSku && lineItems.length > 0 && !matchedItem) {
    const err = new Error("결제 토큰의 상품이 요청한 SKU와 일치하지 않습니다.");
    err.status = 400;
    err.code = "SKU_MISMATCH";
    throw err;
  }

  return {
    verified: isCompleted,
    isCompleted,
    isPending,
    isCanceled,
    apiSource: "productsv2",
    productType: "inapp",
    sku: matchedItem?.productId || cleanSku || null,
    orderId: json?.orderId ? String(json.orderId) : null,
    purchaseState: state || "UNKNOWN",
    purchaseOptionId: matchedItem?.purchaseOptionId || null,
    offerId: matchedItem?.offerId || null,
    offerTags: matchedItem?.offerTags || [],
    basePlanId: null,
    quantity: matchedItem?.quantity ?? Math.max(1, Number(json?.quantity ?? 1) || 1),
    consumptionState: matchedItem?.consumptionState ?? json?.consumptionState ?? null,
    acknowledgementState: matchedItem?.acknowledgementState ?? json?.acknowledgementState ?? null,
    purchaseCompletionTime: json?.purchaseCompletionTime || null,
    regionCode: json?.regionCode || null,
    testPurchase: Boolean(json?.testPurchaseContext),
    lineItems,
  };
}

function parseLegacyProductVerifyResult(json, cleanSku, { requireCompleted = true } = {}) {
  const state = normalizePurchaseState(json?.purchaseState);
  const isCompleted = state === "PURCHASED";
  const isPending = state === "PENDING";
  const isCanceled = state === "CANCELED";
  if (requireCompleted && !isCompleted) {
    if (isPending) {
      const err = new Error("결제 승인 대기 중입니다. 완료되면 자동 반영됩니다.");
      err.status = 200;
      err.code = "PURCHASE_PENDING";
      err.isPending = true;
      err.purchaseState = "PENDING";
      throw err;
    }
    const err = new Error(
      `결제가 완료된 상태가 아닙니다. (purchaseState: ${state || "UNKNOWN"})`
    );
    err.status = 402;
    err.code = isCanceled ? "PURCHASE_CANCELED" : "PURCHASE_NOT_COMPLETED";
    err.isCanceled = isCanceled;
    err.purchaseState = state;
    throw err;
  }

  return {
    verified: isCompleted,
    isCompleted,
    isPending,
    isCanceled,
    apiSource: "products_legacy",
    productType: "inapp",
    sku: json?.productId ? String(json.productId) : cleanSku,
    orderId: json?.orderId ? String(json.orderId) : null,
    purchaseState: state,
    purchaseOptionId: null,
    offerId: null,
    offerTags: [],
    basePlanId: null,
    quantity: Math.max(1, Number(json?.quantity ?? 1) || 1),
    consumptionState: json?.consumptionState ?? null,
    acknowledgementState: json?.acknowledgementState ?? null,
    purchaseTimeMillis: json?.purchaseTimeMillis ?? null,
    regionCode: json?.regionCode || null,
    testPurchase: json?.purchaseType === 0,
    lineItems: [
      {
        productId: json?.productId ? String(json.productId) : cleanSku,
        quantity: Math.max(1, Number(json?.quantity ?? 1) || 1),
        purchaseOptionId: null,
        offerId: null,
        offerTags: [],
      },
    ],
  };
}

/**
 * Verifies a Google Play purchase token via Android Publisher v3 API.
 * - For `inapp` products: tries `purchases.productsv2.get` (returns `purchaseOptionId`, `offerId`, `quantity`)
 *   and falls back to legacy `purchases.products.get` when `sku` is provided.
 * - For `subscription` products: checks `purchases.subscriptionsv2.get` (returns `basePlanId`, `offerId`, `offerTags`, `expiryTime`).
 * - When `productType === "auto"`: checks `productsv2`, then `subscriptionsv2`, then legacy `products`.
 */
export async function verifyGooglePlayPurchase(
  env,
  {
    sku = null,
    productType = "inapp",
    purchaseToken,
    packageName = null,
    requireCompleted = true,
  }
) {
  const cleanSku = String(sku ?? "").trim();
  const cleanToken = String(purchaseToken ?? "").trim();
  if (cleanSku.length > 150) {
    const err = new Error("유효한 상품 SKU가 필요합니다. (150자 이하)");
    err.status = 400;
    throw err;
  }
  if (!cleanToken || cleanToken.length > 2048) {
    const err = new Error("유효한 purchaseToken이 필요합니다.");
    err.status = 400;
    throw err;
  }

  const normalizedType = String(productType || "inapp").trim().toLowerCase();
  const effectiveType =
    normalizedType === "subscription" || normalizedType === "auto" ? normalizedType : "inapp";

  const serviceAccount = parseGoogleServiceAccount(env);
  if (!serviceAccount) {
    const err = new Error(
      "Google 서비스 계정(FIREBASE_SERVICE_ACCOUNT_JSON 또는 GOOGLE_SERVICE_ACCOUNT_JSON)이 설정되어 있지 않습니다."
    );
    err.status = 500;
    throw err;
  }

  const cleanPackageName = normalizeAndroidPackageName(packageName || env?.GOOGLE_PLAY_PACKAGE_NAME);
  if (!cleanPackageName) {
    const err = new Error(
      "Android 패키지명(GOOGLE_PLAY_PACKAGE_NAME)이 설정되지 않았거나 형식이 올바르지 않습니다."
    );
    err.status = 500;
    throw err;
  }

  const accessToken = await getGoogleOAuthAccessToken(serviceAccount, [ANDROID_PUBLISHER_SCOPE]);
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/json",
  };
  const encodedPkg = encodeURIComponent(cleanPackageName);
  const encodedTok = encodeURIComponent(cleanToken);

  const subV2Url = `${GOOGLE_PLAY_API_BASE}/${encodedPkg}/purchases/subscriptionsv2/tokens/${encodedTok}`;
  const prodV2Url = `${GOOGLE_PLAY_API_BASE}/${encodedPkg}/purchases/productsv2/tokens/${encodedTok}`;
  const legacyProdUrl = cleanSku
    ? `${GOOGLE_PLAY_API_BASE}/${encodedPkg}/purchases/products/${encodeURIComponent(cleanSku)}/tokens/${encodedTok}`
    : null;

  const buildVerifyError = (res) => {
    const msg = res?.json?.error?.message || String(res?.rawText || "").slice(0, 200) || `HTTP ${res?.status}`;
    const err = new Error(`Google Play 결제 검증 실패 (${res?.status}): ${msg}`);
    err.status = res?.status === 404 || res?.status === 400 ? 400 : 502;
    err.code = "GOOGLE_PURCHASE_VERIFY_FAILED";
    return err;
  };

  if (effectiveType === "subscription") {
    const subRes = await callGooglePlayVerifyEndpoint(subV2Url, headers);
    if (!subRes.ok) {
      throw buildVerifyError(subRes);
    }
    return parseSubscriptionV2VerifyResult(subRes.json, cleanSku, { requireCompleted });
  }

  if (effectiveType === "inapp") {
    const prodV2Res = await callGooglePlayVerifyEndpoint(prodV2Url, headers);
    if (prodV2Res.ok) {
      return parseProductV2VerifyResult(prodV2Res.json, cleanSku, { requireCompleted });
    }
    if ((prodV2Res.status === 404 || prodV2Res.status === 400) && legacyProdUrl) {
      const legacyRes = await callGooglePlayVerifyEndpoint(legacyProdUrl, headers);
      if (legacyRes.ok) {
        return parseLegacyProductVerifyResult(legacyRes.json, cleanSku, { requireCompleted });
      }
      throw buildVerifyError(legacyRes);
    }
    throw buildVerifyError(prodV2Res);
  }

  // effectiveType === "auto": try productsv2 -> subscriptionsv2 -> legacy products (if sku provided)
  const prodV2Res = await callGooglePlayVerifyEndpoint(prodV2Url, headers);
  if (prodV2Res.ok) {
    return parseProductV2VerifyResult(prodV2Res.json, cleanSku, { requireCompleted });
  }
  if (prodV2Res.status !== 404 && prodV2Res.status !== 400) {
    throw buildVerifyError(prodV2Res);
  }

  const subRes = await callGooglePlayVerifyEndpoint(subV2Url, headers);
  if (subRes.ok) {
    return parseSubscriptionV2VerifyResult(subRes.json, cleanSku, { requireCompleted });
  }

  if (legacyProdUrl && (subRes.status === 404 || subRes.status === 400)) {
    const legacyRes = await callGooglePlayVerifyEndpoint(legacyProdUrl, headers);
    if (legacyRes.ok) {
      return parseLegacyProductVerifyResult(legacyRes.json, cleanSku, { requireCompleted });
    }
    throw buildVerifyError(legacyRes);
  }

  throw buildVerifyError(subRes);
}

function isAlreadyAcknowledgedValue(raw) {
  if (raw === 1 || raw === "1") return true;
  const upper = String(raw ?? "").trim().toUpperCase();
  return upper === "ACKNOWLEDGED" || upper === "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED";
}

function isAlreadyConsumedValue(raw) {
  if (raw === 1 || raw === "1") return true;
  const upper = String(raw ?? "").trim().toUpperCase();
  return upper === "CONSUMED" || upper === "CONSUMPTION_STATE_CONSUMED";
}

async function resolveGooglePlayActionContext(env, { sku, purchaseToken, packageName = null }) {
  const cleanSku = String(sku ?? "").trim();
  const cleanToken = String(purchaseToken ?? "").trim();
  if (!cleanSku || cleanSku.length > 150) {
    const err = new Error("유효한 상품 ID(sku)가 필요합니다.");
    err.status = 400;
    throw err;
  }
  if (!cleanToken || cleanToken.length > 2048) {
    const err = new Error("유효한 purchaseToken이 필요합니다.");
    err.status = 400;
    throw err;
  }
  const serviceAccount = parseGoogleServiceAccount(env);
  if (!serviceAccount) {
    const err = new Error(
      "Google 서비스 계정(FIREBASE_SERVICE_ACCOUNT_JSON 또는 GOOGLE_SERVICE_ACCOUNT_JSON)이 설정되어 있지 않습니다."
    );
    err.status = 500;
    throw err;
  }
  const cleanPackageName = normalizeAndroidPackageName(packageName || env?.GOOGLE_PLAY_PACKAGE_NAME);
  if (!cleanPackageName) {
    const err = new Error(
      "Android 패키지명(GOOGLE_PLAY_PACKAGE_NAME)이 설정되지 않았거나 형식이 올바르지 않습니다."
    );
    err.status = 500;
    throw err;
  }
  const accessToken = await getGoogleOAuthAccessToken(serviceAccount, [ANDROID_PUBLISHER_SCOPE]);
  return {
    cleanSku,
    cleanToken,
    cleanPackageName,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
  };
}

/**
 * Consumes a one-time (`inapp`) Google Play purchase so it leaves the unconsumed list
 * and can be repurchased by the user. Consuming also acknowledges the purchase on Google Play.
 */
export async function consumeGooglePlayProductPurchase(
  env,
  { sku, purchaseToken, packageName = null }
) {
  const { cleanSku, cleanToken, cleanPackageName, headers } = await resolveGooglePlayActionContext(
    env,
    { sku, purchaseToken, packageName }
  );

  const url = `${GOOGLE_PLAY_API_BASE}/${encodeURIComponent(cleanPackageName)}/purchases/products/${encodeURIComponent(cleanSku)}/tokens/${encodeURIComponent(cleanToken)}:consume`;
  const res = await fetch(url, { method: "POST", headers });
  if (res.ok) {
    return {
      ok: true,
      sku: cleanSku,
      alreadyConsumed: false,
      consumptionState: "CONSUMPTION_STATE_CONSUMED",
      acknowledgementState: "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED",
    };
  }

  const rawText = await res.text().catch(() => "");
  let json = null;
  try {
    json = rawText ? JSON.parse(rawText) : null;
  } catch {
    json = null;
  }

  // If Google rejected because it was already consumed, verify current state and treat as synced success
  if (res.status === 400 || res.status === 404) {
    const current = await verifyGooglePlayPurchase(env, {
      sku: cleanSku,
      productType: "inapp",
      purchaseToken: cleanToken,
      packageName: cleanPackageName,
      requireCompleted: false,
    }).catch(() => null);
    if (current && isAlreadyConsumedValue(current.consumptionState)) {
      return {
        ok: true,
        sku: current.sku || cleanSku,
        alreadyConsumed: true,
        consumptionState: current.consumptionState,
        acknowledgementState: current.acknowledgementState,
      };
    }
  }

  const msg = json?.error?.message || String(rawText || "").slice(0, 200) || `HTTP ${res.status}`;
  const err = new Error(`Google Play 소비(consume) 실패 (${res.status}): ${msg}`);
  err.status = res.status === 404 || res.status === 400 ? 400 : 502;
  err.code = "GOOGLE_PURCHASE_CONSUME_FAILED";
  throw err;
}

/**
 * Acknowledges a Google Play purchase (`inapp` or `subscription`).
 */
export async function acknowledgeGooglePlayPurchase(
  env,
  { sku, productType = "inapp", purchaseToken, packageName = null, developerPayload = null }
) {
  const { cleanSku, cleanToken, cleanPackageName, headers } = await resolveGooglePlayActionContext(
    env,
    { sku, purchaseToken, packageName }
  );
  const isSub = String(productType || "inapp").trim().toLowerCase() === "subscription";
  const segment = isSub ? "subscriptions" : "products";
  const url = `${GOOGLE_PLAY_API_BASE}/${encodeURIComponent(cleanPackageName)}/purchases/${segment}/${encodeURIComponent(cleanSku)}/tokens/${encodeURIComponent(cleanToken)}:acknowledge`;
  const payload =
    developerPayload && typeof developerPayload === "string"
      ? { developerPayload: developerPayload.slice(0, 255) }
      : {};

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  if (res.ok) {
    return {
      ok: true,
      sku: cleanSku,
      productType: isSub ? "subscription" : "inapp",
      alreadyAcknowledged: false,
      acknowledgementState: "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED",
    };
  }

  const rawText = await res.text().catch(() => "");
  let json = null;
  try {
    json = rawText ? JSON.parse(rawText) : null;
  } catch {
    json = null;
  }

  if (res.status === 400 || res.status === 404) {
    const current = await verifyGooglePlayPurchase(env, {
      sku: cleanSku,
      productType: isSub ? "subscription" : "inapp",
      purchaseToken: cleanToken,
      packageName: cleanPackageName,
      requireCompleted: false,
    }).catch(() => null);
    if (current && isAlreadyAcknowledgedValue(current.acknowledgementState)) {
      return {
        ok: true,
        sku: current.sku || cleanSku,
        productType: isSub ? "subscription" : "inapp",
        alreadyAcknowledged: true,
        acknowledgementState: current.acknowledgementState,
      };
    }
  }

  const msg = json?.error?.message || String(rawText || "").slice(0, 200) || `HTTP ${res.status}`;
  const err = new Error(`Google Play 확정(acknowledge) 실패 (${res.status}): ${msg}`);
  err.status = res.status === 404 || res.status === 400 ? 400 : 502;
  err.code = "GOOGLE_PURCHASE_ACKNOWLEDGE_FAILED";
  throw err;
}

/**
 * Refunds and optionally revokes a Google Play purchase (`inapp` or `subscription`).
 * - Primary: `POST /applications/{packageName}/orders/{orderId}:refund?revoke=true`
 * - Subscription fallback: `POST /applications/{packageName}/purchases/subscriptions/{sku}/tokens/{token}:revoke`
 * - If Play rejects with 400/404/409/410 and a valid purchaseToken already shows CANCELED on Play,
 *   treats it as alreadyCanceled so D1 can safely synchronize.
 */
export async function refundGooglePlayPurchase(
  env,
  {
    orderId = null,
    sku = null,
    productType = "inapp",
    purchaseToken = null,
    revoke = true,
    packageName = null,
  }
) {
  const cleanOrderId = String(orderId ?? "").trim();
  const cleanSku = String(sku ?? "").trim();
  const rawToken = String(purchaseToken ?? "").trim();
  const cleanToken = rawToken && !rawToken.startsWith("order:") ? rawToken : "";
  const isSub = String(productType || "inapp").trim().toLowerCase() === "subscription";

  if (!cleanOrderId && !(isSub && cleanSku && cleanToken)) {
    const err = new Error("환불 처리를 위한 Google Play 주문 번호(orderId)가 없습니다.");
    err.status = 400;
    err.code = "MISSING_ORDER_ID";
    throw err;
  }

  const serviceAccount = parseGoogleServiceAccount(env);
  if (!serviceAccount) {
    const err = new Error(
      "Google 서비스 계정(FIREBASE_SERVICE_ACCOUNT_JSON 또는 GOOGLE_SERVICE_ACCOUNT_JSON)이 설정되어 있지 않습니다."
    );
    err.status = 500;
    err.code = "GOOGLE_SERVICE_ACCOUNT_MISSING";
    throw err;
  }

  const cleanPackageName = normalizeAndroidPackageName(packageName || env?.GOOGLE_PLAY_PACKAGE_NAME);
  if (!cleanPackageName) {
    const err = new Error(
      "Android 패키지명(GOOGLE_PLAY_PACKAGE_NAME)이 설정되지 않았거나 형식이 올바르지 않습니다."
    );
    err.status = 500;
    err.code = "GOOGLE_PLAY_PACKAGE_MISSING";
    throw err;
  }

  const accessToken = await getGoogleOAuthAccessToken(serviceAccount, [ANDROID_PUBLISHER_SCOPE]);
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/json",
  };
  const encodedPkg = encodeURIComponent(cleanPackageName);

  let lastRes = null;
  let lastRawText = "";
  let lastJson = null;

  if (cleanOrderId) {
    const refundUrl = `${GOOGLE_PLAY_API_BASE}/${encodedPkg}/orders/${encodeURIComponent(cleanOrderId)}:refund?revoke=${revoke ? "true" : "false"}`;
    const res = await fetch(refundUrl, { method: "POST", headers });
    if (res.ok) {
      return {
        ok: true,
        refunded: true,
        revoked: Boolean(revoke),
        alreadyCanceled: false,
        apiSource: "orders.refund",
        orderId: cleanOrderId,
        purchaseState: "CANCELED",
      };
    }
    lastRes = res;
    lastRawText = await res.text().catch(() => "");
    try {
      lastJson = lastRawText ? JSON.parse(lastRawText) : null;
    } catch {
      lastJson = null;
    }
  }

  // Subscription fallback via legacy :revoke when orderId failed or wasn't available
  if (isSub && cleanSku && cleanToken && (!lastRes || lastRes.status === 400 || lastRes.status === 404)) {
    const revokeUrl = `${GOOGLE_PLAY_API_BASE}/${encodedPkg}/purchases/subscriptions/${encodeURIComponent(cleanSku)}/tokens/${encodeURIComponent(cleanToken)}:revoke`;
    const subRes = await fetch(revokeUrl, { method: "POST", headers });
    if (subRes.ok) {
      return {
        ok: true,
        refunded: true,
        revoked: true,
        alreadyCanceled: false,
        apiSource: "subscriptions.revoke",
        orderId: cleanOrderId || null,
        purchaseState: "CANCELED",
      };
    }
    if (!lastRes) {
      lastRes = subRes;
      lastRawText = await subRes.text().catch(() => "");
      try {
        lastJson = lastRawText ? JSON.parse(lastRawText) : null;
      } catch {
        lastJson = null;
      }
    }
  }

  // If Play rejected (400/404/409/410), check current purchase status on Google Play
  if (
    cleanToken &&
    lastRes &&
    (lastRes.status === 400 || lastRes.status === 404 || lastRes.status === 409 || lastRes.status === 410)
  ) {
    const current = await verifyGooglePlayPurchase(env, {
      sku: cleanSku || null,
      productType: isSub ? "subscription" : "inapp",
      purchaseToken: cleanToken,
      packageName: cleanPackageName,
      requireCompleted: false,
    }).catch(() => null);
    if (current && isPurchaseCanceled(current.purchaseState)) {
      return {
        ok: true,
        refunded: false,
        revoked: Boolean(revoke),
        alreadyCanceled: true,
        apiSource: "verify_canceled_sync",
        orderId: current.orderId || cleanOrderId || null,
        purchaseState: current.purchaseState || "CANCELED",
      };
    }
  }

  const playStatus = lastRes?.status || 502;
  const msg =
    lastJson?.error?.message || String(lastRawText || "").slice(0, 200) || `HTTP ${playStatus}`;
  const err = new Error(`Google Play 환불 처리 실패 (${playStatus}): ${msg}`);
  err.status = playStatus === 400 || playStatus === 404 ? 400 : playStatus === 409 ? 409 : 502;
  err.playStatus = playStatus;
  err.code = "GOOGLE_PLAY_REFUND_FAILED";
  throw err;
}


