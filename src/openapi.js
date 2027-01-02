/**
 * Single source of truth for the auction-quiz-api OpenAPI 3.1.0 specification.
 * Update this file whenever endpoints, request payloads, or response schemas change
 * so both `/openapi.json` and `/docs` stay in sync for frontend developers.
 */

export const API_VERSION = "1.94.0";

export const API_CHANGELOG = [
  {
    version: "1.94.0",
    date: "2027-01-02",
    summary: "SKU 지급 규칙에 `grantType: 'rtdn'` 추가 및 정기결제 요금제 자동 등록 기본값을 `rtdn`으로 전환",
    changes: [
      "SKU 규칙(`iap_product_rules.grant_type`) 허용값에 `'rtdn'` 추가: `'count'`, `'unlimited_days'`, `'unlimited_forever'`, `'rtdn'` 지원",
      "`POST /api/admin/iap/sync` 및 기동 워밍업에서 정기결제(subscription) 활성 요금제(`basePlans[]`) 자동 등록·갱신 기본값을 `unlimited_days` 대신 `grant_type: 'rtdn'`(`unlimited_days: 0`)으로 전환",
      "`grantType: 'rtdn'` 적용 시 백엔드 자체 시계 기반(`unlimited_expires_at`) 차단을 수행하지 않고, RTDN/Google Play 구독 상태(`is_unlimited = 1 / 0`)로만 무제한 권한을 제어 (`expiryTime`은 `user_subscriptions.expiry_time`에 표시·참조용으로 보관)",
    ],
  },
  {
    version: "1.93.0",
    date: "2027-01-02",
    summary: "상품 동기화 시 정기결제 요금제(basePlanId) 및 일회성 카운트 옵션 SKU 규칙 자동 등록·갱신, 요금제 없는 정기결제 비활성화",
    changes: [
      "POST /api/admin/iap/sync 및 기동 워밍업: 활성 정기결제(subscription) 상품의 각 활성 `basePlans[]` 요금제 ID(`quiz-item-pass-monthly`, `quiz_item_pass_monthly` 등)를 기준으로 `billingPeriodDuration`(ISO 8601) 및 키워드에서 기간을 추론해 `iap_product_rules`에 `grant_type: 'unlimited_days'` 규칙을 자동 등록·갱신 (`autoRegisteredRulesCount`, `autoUpdatedRulesCount`, `autoRules[]` 반환)",
      "일회성(inapp) 활성 구매 옵션(`purchaseOptions[]`): `-숫자`뿐 아니라 `_숫자` 접미사(`[-_](\\d+)$`)도 인식해 `grant_type: 'count'` SKU 규칙을 자동 등록·갱신하며, 수동으로 수정된 관리자 규칙은 `overwriteExistingRules: true`를 지정하지 않는 한 보존",
      "정기결제 상품에 활성 `basePlans[]`가 없거나 0개인 경우 `status: 'inactive'`로 동기화하고 사용자 구매 대상 목록(`GET /api/iap/products`, `availableProducts`)에서 자동 제외",
      "`extractBasePlans` 응답에 `planType`(`auto_renewing` | `prepaid` | `installment`) 및 `committedPaymentsCount` 추가, 규칙 조회(`resolveEffectiveIapProductRuleFromDb`, `GET /api/admin/iap/rules`)에서 하이픈/언더바(`-`/`_`) 변형 키 호환 매칭 지원",
    ],
  },
  {
    version: "1.92.0",
    date: "2027-01-02",
    summary: "사용자별 구독 상태(`user_subscriptions`) 서버 영속 저장, 앱 실행 시 구독 변경 감지 동기화 API(`GET /api/iap/subscriptions`, `POST /api/iap/subscriptions/sync`) 및 갱신/해지/만료 권한 자동 연동",
    changes: [
      "신규 `user_subscriptions` 테이블 및 기존 구독 원장 자동 백필: `POST /api/iap/quota/grant`, `/api/iap/verify`, `/api/iap/purchases/sync`, `/api/iap/purchases/unconsumed`, `/api/iap/rtdn`, `/api/iap/subscriptions/sync` 등 모든 검증·결제·알림 경로에서 사용자별 구독 여부(`isSubscribed`), Google Play 상태(`SUBSCRIPTION_STATE_*`), `willCancelAtExpiry`, `autoRenewEnabled`, `expiryTime`을 DB에 저장·갱신",
      "GET /api/iap/quota (별칭 `/api/usage/quota`): 응답에 저장된 구독 상태(`isSubscribed`, `subscriptionStatus`, `subscription`, `subscriptions[]`, `subscriptionLastSyncedAt`)를 함께 반환하여 웹이 별도 호출 없이도 백엔드 기준 구독 상태를 즉시 비교 가능",
      "GET /api/iap/subscriptions (별칭 `/api/payments/subscriptions`, `/api/usage/subscriptions`): DB에 저장된 사용자 구독 현황 조회 및 `?refreshPlay=true` 실시간 Play 재검증 지원",
      "POST /api/iap/subscriptions/sync (별칭 `/api/payments/subscriptions/sync`, `/api/usage/subscriptions/sync`): 안드로이드 앱 실행 단계에서 조회한 활성 구독 목록(`purchases[]`, 빈 배열 `[]` 포함) 또는 단일 `purchaseToken`을 받아 Google Play `subscriptionsv2.get`으로 서버 재검증 후 `user_subscriptions` 및 `user_usage_quotas`(갱신 만료일 연장, 만료/보류/일시정지 시 무제한 해제, 해지 예정은 만료일까지 유지)를 동기화하고 `changed`, `changes[]` 반환",
      "RTDN 및 `purchases/sync` 구독 수명주기 보강: 해지 예정(`SUBSCRIPTION_STATE_CANCELED` + 미래 `expiryTime`)을 즉시 취소로 오인하지 않고 만료일까지 권한 유지, 동일 토큰 갱신 시 `unlimited_expires_at` 연장, `ON_HOLD`/`PAUSED`/`REVOKED`/`EXPIRED` 수신 시 무제한 권한 자동 회수",
    ],
  },
  {
    version: "1.91.0",
    date: "2027-01-02",
    summary: "사용자 구매 목록 환불 가능 여부(`refundEligible`, `isUsed`) 조회 및 미사용 결제 환불 요청 API(`POST /api/iap/purchases/refund`) 추가",
    changes: [
      "GET /api/iap/purchases: 각 구매 항목에 사용 여부 및 환불 가능 여부 필드(`refundEligible`, `canRefund`, `isUsed`, `usedCountAfterPurchase`, `refundStatus`, `refundIneligibleReason`, `refundMessage`, `grantedCount`, `grantType`, `quotaKey`, `alreadyGranted`, `grantLogId`, `refundedAt`)와 `summary.refundableCount` 포함",
      "POST /api/iap/purchases/refund (별칭: `/api/payments/refund`, `/api/usage/refund`): 본인 소유 구매 건에 대해 미사용·잔여 횟수 충족 여부를 검증한 뒤 Google Play 환불/회수(`orders/{orderId}:refund?revoke=true` 또는 구독 `:revoke`)를 요청하고, 지급된 이용 권한(횟수/무제한)을 원자적으로 회수 및 환불 로그(`action='refund'`) 기록 (이미 이용한 상품은 409 `ALREADY_USED`로 차단)",
    ],
  },
  {
    version: "1.90.0",
    date: "2027-01-01",
    summary: "관리자 체크박스 일괄 정리 API(`/api/admin/iap/purchases/cleanup`) 추가 및 횟수 미지급 단독 소비(`consumeOnly`)·취소 건 소비 시도(`consumeCanceled`) 옵션 지원",
    changes: [
      "POST /api/admin/iap/purchases/cleanup: 체크박스로 선택한 결제(`logIds`, `pendingIds`, `purchaseIds`, `purchaseTokens`, `orderId`)를 일괄 정리. 기본값 `consumeOnly=true`로 횟수 지급 없이 Google Play `:consume`만 단독 실행하고, `consumeCanceled=true` 시 취소·환불(`CANCELED`) 건도 Play `:consume`을 먼저 시도한 뒤 Play 거부(400/404/410) 시 `dbActionOnCanceledFail`('delete' | 'mark_canceled')에 따라 D1 정리",
      "POST /api/admin/iap/purchases/consume: `consumeOnly`(횟수 미지급 단독 소비), `consumeCanceled`(취소 건도 Play `:consume` 시도), `purchaseIds`, `purchaseTokens` 파라미터 추가 및 `already_consumed` 분기에서 `iap_purchases` 원장 동기화 보완",
      "DELETE /api/admin/iap/purchases 및 POST /api/admin/iap/purchases/delete: `purchaseIds` 대상 지정과 `consumeOnPlay`(DB 삭제 전 Play `:consume` 실행), `consumeCanceled` 옵션 추가, 미소비 건이 Play 소비 없이 삭제될 때 `stillUnconsumedCount`/`unconsumedWarning` 반환",
      "GET /api/admin/iap/purchases 및 GET /api/admin/iap/purchases/unconsumed: 각 항목에 `testPurchase`, `canConsume`, `consumedWithoutGrant` 및 `summary.testPurchaseCount` 포함",
    ],
  },
  {
    version: "1.89.0",
    date: "2027-01-01",
    summary: "스토어 캐시 동기화 및 일반 결제 검증의 `iap_purchases` 단일 원장 통합 및 관리자 조회 데이터 소스 일치화",
    changes: [
      "POST /api/iap/verify, POST /api/iap/purchases/unconsumed, POST /api/iap/purchases/sync, POST /api/iap/quota/grant: 스토어 캐시 동기화(`reason: 'query' | 'item_already_owned' | 'resume_sync'`)를 포함해 모든 검증·지급·미소비 조회 건을 `purchase_token` (또는 `order_id` fallback) 기준으로 메인 원장 `iap_purchases`에 즉시 Upsert 저장",
      "GET /api/admin/iap/purchases 및 GET /api/admin/iap/purchases/unconsumed: 사용자 조회(`GET /api/iap/purchases`)와 동일하게 `iap_purchases` 메인 원장을 기본 데이터 소스로 조회(`pending_payment`, `completed`, `canceled` 상태 필터 및 기존 지급 로그 자동 백필 지원)",
    ],
  },
  {
    version: "1.88.0",
    date: "2026-12-31",
    summary: "Google Play 결제 승인 대기(PENDING) 상태 안전 처리 및 실시간 개발자 알림(RTDN) 자동 지급 연동",
    changes: [
      "POST /api/iap/quota/grant: Google Play 검증 결과 purchaseState가 PENDING인 경우 불필요한 4xx 오류나 premature 확정(:consume / acknowledge)을 발생시키지 않고 200 OK(isPending: true, message: '결제 승인 대기 중입니다. 완료되면 자동 반영됩니다.') 반환 및 iap_pending_purchases에 pending_payment 상태로 보관",
      "POST /api/iap/purchases/unconsumed: PENDING 건은 needsGrant: false, userMessage를 반환하며, CANCELED/환불 건은 iap_pending_purchases 및 활성 미소비 목록에서 자동 청소",
      "POST /api/iap/rtdn (별칭: /api/iap/webhook, /api/webhooks/google-play): Google Cloud Pub/Sub RTDN 메시지 수신 시 testNotification 자동 승인, ONE_TIME_PRODUCT_PURCHASED/구독 승인 확인 시 유저에게 권한 즉시 지급 및 Google Play :consume/확정 자동 완료 후 200 OK 기록",
      "POST /api/admin/iap/purchases/consume: PENDING 상태의 결제 건은 구글 플레이 오류를 방지하기 위해 소비/확정 시도를 건너뛰고 안내 메시지 반환",
    ],
  },
  {
    version: "1.87.0",
    date: "2026-12-31",
    summary: "미지급(alreadyGranted: false) Google Play 결제 건의 서버 자동 동기화 및 관리자 조회/처리 지원",
    changes: [
      "POST /api/iap/purchases/unconsumed: Google Play 실시간 검증에서 DB 미지급(`alreadyGranted: false`) 미소비·미확정 결제가 발견되면 `iap_pending_purchases` 테이블에 자동 동기화(`pendingSynced: true`, `pendingId` 반환)",
      "POST /api/iap/quota/grant: 지급 규칙 미등록(`RULE_NOT_CONFIGURED`)·검증 실패 등으로 지급이 완료되지 못한 경우에도 `grant_failed` 상태로 자동 기록하여 관리자 화면에서 원인(`lastErrorCode`, `lastError`) 확인 가능 (지급 완료 시 자동 제거)",
      "GET /api/admin/iap/purchases 및 GET /api/admin/iap/purchases/unconsumed: `alreadyGranted: false`, `recordType: 'pending_grant'` 항목(음수 `id`, `pendingId`)을 함께 조회하며 `status=pending_grant` 필터와 `includePendingGrant` 파라미터 지원",
      "POST /api/admin/iap/purchases/consume 및 DELETE /api/admin/iap/purchases*: `grantPending: true` 옵션으로 미지급 건 일괄 지급+소비/확정 처리 및 음수 `logId`/`pendingIds` 기반 삭제 지원",
    ],
  },
  {
    version: "1.86.0",
    date: "2026-12-31",
    summary: "관리자 결제/구매 내역 전체 조회 및 삭제 API 추가",
    changes: [
      "GET /api/admin/iap/purchases: 관리자용 전체 결제 내역 조회(`status: all | unconsumed | consumed | unacknowledged | failed`, `productType`, `userKey`, `refreshPlay=true`, 페이지네이션 `limit`/`offset` 지원)",
      "DELETE /api/admin/iap/purchases/{logId} (별칭: DELETE /api/admin/iap/purchases/unconsumed/{logId}): 관리자 결제 내역 단건 삭제 (`?adjustQuota=true`로 지급되었던 횟수/무제한 회수 옵션 지원)",
      "DELETE /api/admin/iap/purchases 및 POST /api/admin/iap/purchases/delete: `logIds[]`, `purchaseTokens[]`, `orderId` 기준 관리자 결제 내역 선택/일괄 삭제",
    ],
  },
  {
    version: "1.85.0",
    date: "2026-12-31",
    summary: "Google Play productsv2 응답의 productOfferDetails.consumptionState 파싱 보강 및 관리자 조회 refreshPlay=true 추가",
    changes: [
      "verifyGooglePlayPurchase (productsv2): `ProductPurchaseV2`의 `productLineItem[].productOfferDetails.consumptionState`를 정확히 파싱하도록 보강해 이미 소비(`CONSUMED`)된 일회성 상품이 `UNKNOWN`으로 오인되어 미소비 목록에 남지 않도록 수정",
      "GET /api/admin/iap/purchases/unconsumed: `?refreshPlay=true` 파라미터를 추가해 관리자도 Google Play 최신 소비/확정 상태를 최대 20건까지 즉시 동기화 가능",
    ],
  },
  {
    version: "1.84.0",
    date: "2026-12-31",
    summary: "POST /api/iap/quota/grant 지급 직후 Google Play 자동 소비(consume)·확정(acknowledge) 및 실패 건 재시도 상태 기록 추가",
    changes: [
      "POST /api/iap/quota/grant (별칭: /api/payments/complete, /api/usage/grant): D1에 purchaseToken과 함께 횟수 지급을 마친 직후 자동으로 Google Play에 소비(`inapp` → `:consume`, 미확정 시 `:acknowledge` 보강) 또는 확정(`subscription` → `:acknowledge`)을 호출하고 `playFinalize` 결과를 반환 (`autoFinalize: false`로 생략 가능)",
      "자동 처리 중 Google Play 오류가 발생해도 지급된 횟수는 보존하고 `meta_json`에 `playFinalizeStatus: 'failed'`, `playFinalizeError`, `playFinalizeRetryCount`를 저장해 추후 재시도(`/api/iap/quota/grant` 재호출, `/api/iap/purchases/consume`, `/api/admin/iap/purchases/consume`) 가능",
      "GET /api/iap/purchases/unconsumed 및 /api/admin/iap/purchases/unconsumed: `needsRetry`, `playFinalizeStatus`, `playFinalizeError`, `playFinalizeRetryCount`, `summary.failedCount`를 포함해 실패 건을 즉시 식별",
    ],
  },
  {
    version: "1.83.0",
    date: "2026-12-31",
    summary: "Google Play 소비(consume)·확정(acknowledge) API 및 관리자 일괄 처리 API 추가",
    changes: [
      "POST /api/iap/purchases/consume (별칭: /api/payments/consume, /api/usage/purchase/consume): 로그인 사용자의 일회성 결제 건을 Google Play에 소비(`:consume`) 요청하고 DB `meta_json`의 소비/확정 상태를 갱신 (이미 소비된 건은 상태 동기화 후 성공 반환)",
      "POST /api/iap/purchases/acknowledge (별칭: /api/payments/acknowledge): 로그인 사용자의 결제 건(일회성/구독)을 Google Play에 확정(`:acknowledge`) 요청하고 DB 상태 갱신",
      "POST /api/admin/iap/purchases/consume: 관리자용 미소비 결제 일괄 소비/확정 처리 (`mode: 'consume' | 'acknowledge'`, `dryRun: true` 미리보기, `logIds[]`/`userKey`/`limit` 지원)",
    ],
  },
  {
    version: "1.82.0",
    date: "2026-12-31",
    summary: "미소비 결제 내역 조회 API 추가 (DB 기록 조회·Play 실시간 상태 갱신 및 토큰 일괄 검증)",
    changes: [
      "GET /api/iap/purchases/unconsumed (별칭: /api/payments/unconsumed, /api/usage/unconsumed): 로그인 사용자의 미소비 결제 내역 목록(`purchases[]`), 요약(`summary`), 잔여 쿼터(`quotas[]`)를 반환 (`?refreshPlay=true`로 Google Play 실시간 `consumptionState` 조회 및 DB 갱신 지원, 최대 20건)",
      "POST /api/iap/purchases/unconsumed (별칭: /api/payments/unconsumed, /api/usage/unconsumed): 앱(Play Billing `queryPurchasesAsync`)에서 전달한 `purchaseTokens`/`purchases` 목록(최대 20건)을 Google Play API로 실시간 검증하고 DB 지급 여부(`alreadyGranted`, `needsGrant`), 적용 규칙(`usageLimit`)을 일괄 반환",
      "GET /api/admin/iap/purchases/unconsumed: 관리자용 전체/특정 사용자 미소비 결제 내역 조회 (기본 토큰 마스킹)",
      "POST /api/iap/quota/grant: 결제 반영 시 Google Play의 `consumptionState`, `acknowledgementState`, `purchaseState`, `playCheckedAt`를 원장 `meta_json`에 함께 저장",
    ],
  },
  {
    version: "1.81.0",
    date: "2026-12-30",
    summary: "구매 옵션 ID 접미사 규칙을 -숫자(`-<number>`) 형식으로 분리 적용 (상품 ID는 `_숫자`, 옵션 ID는 `-숫자`)",
    changes: [
      "일회성(inapp) 상품의 구매 옵션(purchaseOptionId) 접미사 자동 규칙 파싱을 `_숫자`에서 `-숫자`(`extractOptionTrailingCount`)로 변경하여 Google Play Console 옵션 ID 규격(`opt-5`, `quiz-10` 등)에 맞추고, 상품 ID(`sku`)는 기존 `_숫자`(`extractSkuTrailingCount`) 유지",
      "상품 동기화(`upsertIapProductsInDb`), 규칙 해석(`resolveEffectiveIapProductRuleFromDb` / `iap.js`), 초기 최소 횟수 계산(`resolveMinInitialQuotaCountFromDb`) 모두 옵션 `-숫자`와 상품 `_숫자`를 구분해 처리하며, 구독(`subscription`) basePlanId에는 `-숫자` 자동 횟수 규칙을 적용하지 않도록 `productType` 전달",
    ],
  },
  {
    version: "1.80.0",
    date: "2026-12-30",
    summary: "구매 상품 옵션 유무에 따른 SKU 규칙 조회 우선순위 적용 (옵션 있음 → 옵션 ID 기준, 옵션 없음 → 상품 ID 기준)",
    changes: [
      "POST /api/iap/quota/grant 및 POST /api/iap/verify: Google Play 검증 결과에 구매 옵션(purchaseOptionId 또는 basePlanId)이 존재하면 옵션 ID(`상품ID:옵션ID` → `옵션ID` → 옵션 `-숫자` 접미사)로 지급 규칙을 우선 조회하고, 옵션이 없거나 옵션 전용 규칙이 없는 단일 상품은 상품 ID(`sku`)로 규칙을 조회 (`rule.matchedBy`, `rule.matchedKey` 반환)",
      "GET /api/iap/products, GET /api/iap/products/{sku}, GET /api/iap/rules, GET /api/iap/quota: 상품 내 `purchaseOptions[]` 및 `basePlans[]` 각 항목마다 해당 옵션에 매칭된 `usageLimit` / `grantRule`을 함께 내려주며, 동기화 시 `-숫자` 접미사를 가진 활성 `purchaseOptionId`도 자동 규칙 등록",
    ],
  },
  {
    version: "1.79.0",
    date: "2026-12-30",
    summary: "Google Play purchaseToken 서버 검증·옵션 조회 API(POST /api/iap/verify) 추가 및 결제 상세(purchaseOptionId, basePlanId, offerId) 반환",
    changes: [
      "POST /api/iap/verify (별칭: /api/iap/purchase/verify, /api/payments/verify, /api/usage/verify) 신규 추가: 프론트엔드가 전달한 purchaseToken(선택: sku/productId, productType)으로 Google Play Developer API(productsv2 / subscriptionsv2 / products)를 조회해 실제 결제된 purchaseOptionId, basePlanId, offerId, offerTags, quantity, orderId, 만료일, 선택된 옵션(selectedOption), 적용 규칙(usageLimit)을 반환",
      "POST /api/iap/quota/grant (별칭: /api/payments/complete, /api/usage/grant): 일회성 상품 검증 시 purchases.productsv2.get 우선 조회(미지원 시 legacy products 폴백) 및 구독 subscriptionsv2 offerDetails 추출로 purchaseDetails(purchaseOptionId, basePlanId, offerId, selectedOption 등)를 함께 반환하고 sku 생략 시 purchaseToken으로부터 자동 식별",
    ],
  },
  {
    version: "1.78.0",
    date: "2026-12-30",
    summary: "일반 사용자용 이용상품 및 제한 횟수·초기 기본 한도 조회 기능 확장",
    changes: [
      "GET /api/iap/products (별칭: /api/payments/products, /api/store/products, /api/usage/products) 및 /api/iap/products/{sku}: 각 상품에 사용자 친화적인 usageLimit(limitCount, grantCount, unlimitedDays, isUnlimited, label, quotaKey, grantType) 및 grantRule을 포함하고, 목록 응답에 defaultInitialQuota 및 ?quotaKey 필터 추가",
      "GET /api/iap/rules (별칭: /api/usage/rules) 신규 추가: 일반 사용자도 인증 없이 활성 이용상품별 제한 횟수/무제한 기간 규칙 및 초기 기본 한도(defaultInitialQuota)를 조회 가능",
      "GET /api/iap/quota (별칭: /api/usage/quota): 사용자 잔여 횟수 응답의 quotas[]에 initialLimitCount, limitCount, availableProducts[]를 추가하고 최상위 products[] 및 defaultInitialQuota를 함께 반환 (?includeProducts=false로 생략 가능)",
    ],
  },
  {
    version: "1.77.0",
    date: "2026-12-30",
    summary: "SKU에 지정된 규칙(iap_product_rules.grant_count 및 _숫자 패턴)을 초기 지급·결제 지급·상품 조회 전반에 통합 활용",
    changes: [
      "초기 기본 이용 횟수 계산(resolveMinInitialQuotaCountFromDb) 시 활성 iap_product_rules(grant_type='count')에 설정된 grant_count를 우선 사용하도록 개선 (_숫자 SKU 우선, 없으면 전체 활성 count 규칙 중 최소 grant_count 사용 후 iap_products 폴백)",
      "POST /api/admin/iap/sync 및 기동 워밍업에서 활성 일회성(inapp) 상품 중 SKU가 _숫자로 끝나는 경우 iap_product_rules에 기본 count 규칙을 자동 등록(INSERT OR IGNORE, 관리자 수정 규칙 보존)",
      "POST /api/iap/quota/grant (별칭: /api/payments/complete, /api/usage/grant)는 DB 등록 규칙(db_rule)을 우선 적용하고, 미등록 SKU가 _숫자로 끝나면 자동으로 해당 횟수(sku_suffix) 규칙을 적용(비활성화된 DB 규칙은 차단 유지)",
      "GET /api/iap/products, GET /api/iap/products/{sku}, GET /api/admin/iap/products 응답에 각 상품의 적용 지급 규칙(grantRule) 포함 및 관리자 규칙 수정·삭제 시 메모리 캐시 즉시 갱신",
    ],
  },
  {
    version: "1.76.0",
    date: "2026-12-30",
    summary: "사용자 생성 기본 지급 횟수를 _숫자 로 끝나는 상품 ID의 최소 카운트로 변경",
    changes: [
      "고정 1회 지급 대신 활성 iap_product_rules(grant_type='count') → 활성 iap_products(product_type='inapp') 순으로 아이디가 `_숫자`로 끝나는 상품의 최소 숫자를 계산해 최초 1회 자동 지급 (예: quiz_5, quiz_10, quiz_30 → 5회 지급)",
      "해당 패턴의 상품이 전혀 없을 때만 기존 기본값 1회로 폴백하며, 지급 이력 meta에 source 및 matchedSku를 기록",
    ],
  },
  {
    version: "1.75.0",
    date: "2026-12-30",
    summary: "사용자 생성(및 최초 이용 횟수 조회/사용) 시 횟수형 일회성 상품 기본 1회 자동 지급",
    changes: [
      "신규 사용자 프로필 생성(닉네임 설정/소셜 동기화/학습 시작일 생성) 및 최초 /api/iap/quota 조회·차감·결제 지급 시점에 활성 횟수형 규칙(grant_type='count')의 quotaKey별(미등록 시 'default') 기본 1회를 1회 한정(initial_signup:<quotaKey> 멱등 보장)으로 자동 지급",
      "기본 1회 소진 후에는 재지급되지 않으며, 결제 시 기존 잔여 1회 + 구매 수량이 누적 반영됨",
    ],
  },
  {
    version: "1.74.0",
    date: "2026-12-30",
    summary: "인앱결제 상품 응답에 일회성 상품 purchaseOptions 및 구독 basePlans 옵션 필드 추가",
    changes: [
      "GET /api/iap/products, GET /api/iap/products/{sku}: rawDetails에서 추출한 활성 purchaseOptions[](purchaseOptionId, state, type, buy/rent 옵션, KRW 가격, availability, offerTags), defaultPurchaseOptionId, 구독 basePlans[] 포함",
      "GET /api/admin/iap/products, POST /api/admin/iap/sync: 비활성 옵션을 포함한 전체 purchaseOptions[] 및 basePlans[] 포함",
    ],
  },
  {
    version: "1.73.0",
    date: "2026-12-30",
    summary: "결제 완료 이용 횟수 지급·차감·조회 API 및 상품별 지급 규칙 관리 API 추가",
    changes: [
      "POST /api/iap/quota/grant (별칭: /api/payments/complete, /api/usage/grant): 로그인 사용자의 Google Play 결제 토큰을 서버에서 검증하고 D1 iap_product_rules 규칙에 따라 횟수 증가 또는 무제한 기간 부여 (purchaseToken 중복 지급 방지)",
      "POST /api/iap/quota/consume (별칭: /api/usage/consume): 조건부 원자적 UPDATE로 이용 횟수 차감 (무제한 활성 시 차감 생략, idempotencyKey 중복 차감 방지, 잔여 부족 시 409 INSUFFICIENT_QUOTA)",
      "GET /api/iap/quota (별칭: /api/usage/quota): 현재 로그인 사용자의 잔여 횟수/무제한 만료일/이력 조회",
      "GET / PUT / DELETE /api/admin/iap/rules 및 /api/admin/iap/rules/{sku}: 관리자 전용 SKU별 지급 규칙(count, unlimited_days, unlimited_forever) 관리",
    ],
  },
  {
    version: "1.72.0",
    date: "2026-12-30",
    summary: "Google Play 신규 일회성 상품 API(oneTimeProducts) 동기화 지원 및 KR/KRW 가격 우선 추출",
    changes: [
      "POST /api/admin/iap/sync 및 기동 워밍업에서 신규 Google Play Monetization API(/oneTimeProducts, pageToken 페이지네이션)를 우선 조회하고 기존 /inappproducts 및 /subscriptions와 병합(SKU 기준 중복 제거, 응답에 sources 포함)",
      "purchaseOptions[].regionalPricingAndAvailabilityConfigs[]에서 KR/KRW 가격과 ACTIVE 상태를 우선 추출하도록 개선",
    ],
  },
  {
    version: "1.71.0",
    date: "2026-12-29",
    summary: "Google Play 인앱결제(IAP) 상품 정보 캐시(DB + 메모리) 조회 및 관리자 동기화 API 추가",
    changes: [
      "서버 기동 시점(로컬 Express 기동 및 Worker 콜드 스타트)에 D1 iap_products 또는 Google Play Developer API(androidpublisher v3)에서 인앱/구독 상품을 메모리 캐시로 로드",
      "GET /api/iap/products (별칭: /api/payments/products, /api/store/products) 및 GET /api/iap/products/{sku}: 메모리 캐시에서 활성 상품 목록/상세를 즉시 반환 (?type=inapp|subscription, ?lang=ko-KR)",
      "GET /api/admin/iap/status, GET /api/admin/iap/products, POST /api/admin/iap/sync, POST /api/admin/iap/cache/reload: 관리자 전용 상태 확인, Google Play 콘솔 최신 상품 수동 동기화(D1·KV 미러·메모리 즉시 갱신 및 누락 상품 비활성화 옵션), DB→메모리 캐시 재로드",
    ],
  },
  {
    version: "1.70.0",
    date: "2026-12-27",
    summary: "Play Console(Google Groups) 테스터 이메일 등록·삭제·트랙 그룹 연결 관리자 API 추가",
    changes: [
      "GET /api/admin/play-testers/status: Google 서비스 계정, 대상 Google Group 이메일(GOOGLE_PLAY_TESTER_GROUP_EMAIL), Play 패키지명(GOOGLE_PLAY_PACKAGE_NAME), 트랙(GOOGLE_PLAY_TRACK), Workspace 관리자 위임(GOOGLE_WORKSPACE_ADMIN_EMAIL) 연동 준비 상태 조회",
      "GET / POST / DELETE /api/admin/play-testers: Google Workspace/Cloud Identity 그룹에 테스터 이메일 추가(단건/배치 최대 50개)·제거 및 D1 play_tester_registrations 이력 관리(?live=true로 실시간 그룹 멤버 조회 지원)",
      "GET / PUT / PATCH /api/admin/play-testers/track-groups: Google Play Developer API(androidpublisher v3 edits.testers)를 통해 테스트 트랙에 연결된 Google Groups 조회 및 연결(merge/replace)",
    ],
  },
  {
    version: "1.69.0",
    date: "2026-12-27",
    summary: "학습 진단 화면용 권리 카테고리(topic)별 일일 문제 HIT/MISS 집계 API 추가",
    changes: [
      "GET /api/stats/diagnosis (별칭: /api/me/diagnosis, /api/stats/hit-miss/topics) 추가: user_question_point_logs의 최초 제출 정오답(initial_is_correct)과 KV 문제 번들(누락 시 D1 부분 조회)을 매핑해 essential(일일 문제)의 권리 카테고리(topic)별 정답수(hitCount)·오답수(missCount)·풀이수(totalCount) 원본 숫자만 반환 (practice·anyone 및 복습/다시풀기 제외, 취약/강점 판단은 프론트에서 계산)",
      "GET /api/stats/hit-miss에 선택 쿼리 파라미터 byTopic=true(별칭 includeTopics=true) 지원 추가",
    ],
  },
  {
    version: "1.68.0",
    date: "2026-12-27",
    summary: "티어 승급 점수 구간을 1.3배 지수 성장 곡선(Lv1 100P 시작, 1P 반올림)으로 개편",
    changes: [
      "RANK_TIERS 구간 폭을 기존 고정 1,000P 간격에서 Lv1 100P(0~99P) 시작, 레벨당 1.3배 증가(Math.round(100 * 1.3^index), 1P 반올림) 방식으로 변경 (예: Lv1 0~99P, Lv2 100~229P, Lv3 230~398P, Lv10 3,202~4,261P, Lv15 12,792~16,728P, Lv20 48,398~63,016P, Lv23 106,728P+)",
      "GET /api/rank/tiers, GET /api/rank/me, GET /api/rank/leaderboard의 minPoints/maxPoints/progressPercent/nextTier.pointsNeeded 및 티어별 난이도 매칭 기준이 단일 RANK_TIERS 소스에서 동적으로 계산되어 기존 사용자 누적 점수 기준 티어가 별도 DB 마이그레이션 없이 즉시 자동 반영됨",
    ],
  },
  {
    version: "1.67.0",
    date: "2026-12-27",
    summary: "문제 카테고리 3종(일일/연습/누구나) 확장 및 일일 문제 최초 제출 전용 HIT/MISS 집계 API 추가",
    changes: [
      "문항 카테고리를 essential('일일 문제', 기존 필수 문제), practice('연습 문제', AI 등록용), anyone('누구나 문제', 사용자 등록용) 3종으로 확장하고 모든 조회·필터·번들·수정·AI 생성(POST /api/admin/questions/ai-generate, ai-auto-config) API에서 practice를 지원(별칭: 일일/일일문제/daily, 연습/연습문제/practice, 누구나/누구나문제/anyone)",
      "user_category_hit_miss 테이블을 연동해 최초 문제 제출(classification='first', 복습/다시풀기 제외) 중 essential('일일 문제') 문항의 HIT/MISS만 집계(practice·anyone 제외)",
      "GET /api/stats/hit-miss (별칭: /api/me/hit-miss, /api/progress/hit-miss) 엔드포인트 추가 및 GET /api/rank/me 응답(rank.hitMiss) 확장",
      "사용자 계정 삭제(DELETE /api/me) 및 익명→정식 병합 시 user_category_hit_miss 데이터를 함께 삭제·합산하며, 일반 풀이 초기화(/api/submissions/reset)에서는 최초 HIT/MISS 이력을 유지",
      "좋아요 100개 자동 승격 대상은 anyone('누구나 문제') → essential('일일 문제')로만 유지(practice는 자동 승격 제외)",
    ],
  },
  {
    version: "1.66.0",
    date: "2026-12-26",
    summary: "questions·glossary_terms 테이블 version_no 컬럼·복합 인덱스 도입 및 KV 증분 동기화 조건 전환",
    changes: [
      "questions(idx_questions_version_no ON (version_no, no, id)) 및 glossary_terms(idx_glossary_terms_version_no ON (version_no, id)) 테이블에 단조 증가 정수 버전 컬럼 version_no와 복합 인덱스를 추가하고, 모든 생성·수정·시드·리셋·보기섞기·댓글플래그 갱신 경로에서 version_no를 자동 갱신(단순 용어 조회 lookup_count 증가는 제외)",
      "POST /api/admin/cache/sync-kv 실행 시 questions_bundle·glossary_bundle에 syncedVersionNo를, cache_meta에 syncedQuestionsVersionNo·syncedGlossaryVersionNo를 저장",
      "getQuestionsKvWithUnsyncedDelta·getGlossaryKvWithUnsyncedDelta의 D1 증분 조회를 비인덱스/문자열 시각 비교(updated_at >= ?1)에서 인덱스 범위 스캔(WHERE version_no > ?1 ORDER BY version_no ASC, ...)으로 전환(기존 syncedVersionNo 미보유 번들은 차기 sync-kv 전까지 updated_at 폴백 호환)",
    ],
  },
  {
    version: "1.65.0",
    date: "2026-12-26",
    summary: "백엔드 점수 조작 방지 및 다시풀기(0점)·복습(1/10 점수=2점) 티어 점수 정책 적용",
    changes: [
      "POST /api/submit 도 POST /api/grade 와 동일하게 클라이언트의 isCorrect 값을 신뢰하지 않고 서버에서 실제 문항 정답(메모리·KV 번들 우선 조회 후 D1 부분 조회)과 대조해 채점하며, 존재하지 않는 questionId 제출 시 404 반환",
      "user_question_point_logs 테이블을 도입해 사용자별 문항 최초 점수 적립 이력을 영구 보관(POST/DELETE /api/submissions/reset 및 DELETE /api/submissions 로 풀이 기록을 초기화해도 최초 적립 이력은 유지)",
      "다시풀기(mode='retry' 또는 isRetry=true, 또는 normal 요청이라도 이미 푼 문항 재제출 시 백엔드 자동 판정): submissions 저장 및 UI 진행도 반영은 정상 동작하지만 티어 점수 0점(일일 목표 5문제·연속 학습 보너스에도 미반영)",
      "복습(mode='review' 또는 isReview=true): 이전에 푼 적이 있는 문항을 서버 채점 기준 정답으로 맞혔을 때만 정상 정답(20점)의 1/10인 2점 부여(오답·미풀이 문항 복습은 0점), 문항당 KST 1일 1회·일일 최대 20문항(40점) 한도 제한, 일일 목표/연속 학습 보너스 미반영",
      "GET /api/rank/tiers 규칙(reviewCorrectPoints: 2, reviewWrongPoints: 0, retryPoints: 0, maxDailyReviewRewardCount: 20) 및 GET /api/rank/me 오늘 요약(today.reviewCount, today.reviewPoints, today.maxDailyReviewRewardCount) 확장",
    ],
  },
  {
    version: "1.64.0",
    date: "2026-12-26",
    summary: "최근 이용시간 1주일 이상 경과 익명 사용자 배치 정리(Cron + 환경변수 제어 + 관리자 수동 실행 API) 추가",
    changes: [
      "환경변수 IS_ANONYMOUS_CLEANUP_ENABLED ('true'/'false', 기본 false)로 Cron 자동 정리 배치 활성 여부를 제어하며, D1 anonymous_cleanup_auto_config 테이블로 주기(intervalMinutes)·미이용 기준일(inactiveDays, 기본 7일)·회당 처리 한도(batchSize, 기본 20)·DB 활성(enabled) 설정을 함께 관리",
      "Supabase Auth Admin API를 통해 엄격한 익명 계정(is_anonymous/provider=anonymous, 이메일·전화번호·외부연동 없음, 비관리자) 중 최근 이용시간(last_sign_in_at/updated_at/created_at 및 D1 활동 이력 교차 확인)이 inactiveDays 이상 지난 계정의 Supabase Auth 계정과 D1 전체 데이터를 함께 삭제하고 관련 인메모리 캐시(광고 모드, 댓글 플래그)를 동기화",
      "관리자 API 추가: GET / PUT / PATCH / POST /api/admin/users/anonymous-cleanup-config (별칭 /api/admin/anonymous-cleanup/config), POST /api/admin/users/anonymous-cleanup/run-now (별칭 /api/admin/anonymous-cleanup/run-now, /api/admin/users/cleanup-anonymous — dryRun 사전 점검 지원, 환경변수 비활성 상태에서도 관리자 직접 호출 가능)",
    ],
  },
  {
    version: "1.63.0",
    date: "2026-12-26",
    summary: "일괄 채점 API(POST /api/grade) 메모리·KV 번들 우선 조회 및 누락 ID만 D1 부분 조회로 전환",
    changes: [
      "POST /api/grade (gradeQuizSetInDb)에서 매 호출마다 D1 questions 테이블 전체를 읽던 풀스캔 쿼리(SELECT id, no, category, options, answer FROM questions)를 제거",
      "워커 인메모리 및 KV questions_bundle을 우선 조회하여 채점(정상 적중 시 D1 questions 읽기 0건)하고, 번들에 없는 신규 문항이 포함된 경우에만 해당 questionId/no만 WHERE id IN (...) / WHERE no IN (...)으로 부분 조회",
    ],
  },
  {
    version: "1.62.0",
    date: "2026-12-26",
    summary: "내 제출 이력 조회 API(GET /api/submissions) 추가",
    changes: [
      "GET /api/submissions (Authorization: Bearer <Supabase JWT> 필수): 본인 제출 이력을 submissions 단일 테이블 인덱스 조회로 반환 (questions 조인 없음)",
      "선택 쿼리 파라미터 day(1~365), category(essential/anyone/all), onlyWrong(true/false) 필터 지원 및 (day, questionId) 기준 최신 제출 1건씩 반환",
      "각 항목에 questionId, day, category, selectedOptionIndex(KV/메모리 번들 우선 매핑), isCorrect, submittedAt 반환",
    ],
  },
  {
    version: "1.61.0",
    date: "2026-12-26",
    summary: "회원 탈퇴 API(DELETE /api/me, 별칭 /api/auth/me) 추가",
    changes: [
      "DELETE /api/me (별칭 /api/auth/me): 로그인된 사용자 본인(Authorization: Bearer <Supabase JWT>)의 D1 전체 데이터(submissions, user_ranks, user_daily_progress, favorites, question_reactions, question_comments, user_profiles, user_notification_settings, user_fcm_tokens, fcm_reminder_logs)를 일괄 삭제하고, 관련 인메모리 캐시(광고 모드, 문제 댓글 플래그)를 무효화·동기화",
      "Workers 시크릿 SUPABASE_SERVICE_ROLE_KEY 설정 시 Supabase Auth 계정도 함께 삭제하며, 응답에 supabaseAccountDeleted 및 미삭제 사유(supabaseDeleteReason)를 포함",
      "보안 정책: 비인증 요청 401 차단, 쿼리/본문 userKey는 무시하고 JWT sub 본인 계정만 삭제, 관리자 계정(ADMIN_USER_IDS) 자가 탈퇴는 403 차단",
    ],
  },
  {
    version: "1.60.0",
    date: "2026-12-25",
    summary: "submissions.category 컬럼 및 복합 인덱스 추가를 통한 일차별 진행도·초기화 쿼리의 questions 조인 제거",
    changes: [
      "submissions 테이블에 category(TEXT NOT NULL DEFAULT 'essential') 컬럼 및 idx_submissions_user_category_day(user_key, category, quiz_day, id DESC) 복합 인덱스를 추가하고, 최초 마이그레이션 시 기존 submissions 행의 category를 questions 기준으로 1회 백필",
      "POST /api/submit, POST /api/grade 및 문항 카테고리 변경(updateQuestionInDb) 시 submissions.category를 함께 저장·동기화",
      "GET /api/quiz/days/progress(/api/submissions/days) 및 POST/DELETE /api/submissions/reset 실행 시 questions INNER JOIN·서브쿼리를 제거하고 submissions 단일 테이블 인덱스 조회/삭제만 수행하도록 최적화",
    ],
  },
  {
    version: "1.59.0",
    date: "2026-12-25",
    summary: "questions.is_comment 컬럼 저장으로 question_comments DISTINCT 조회 제거 및 기동 시 KV 동기화 환경변수(IS_START_SYNC_TO_KV) 제어 추가",
    changes: [
      "questions 테이블에 is_comment(INTEGER NOT NULL DEFAULT 0) 컬럼과 idx_questions_is_comment 인덱스를 추가하고, 최초 마이그레이션 시 기존 댓글 보유 문항을 1회 백필하도록 개선",
      "문제 조회 및 댓글 플래그 보강(getQuestionsFromDb, getQuestionByIdFromDb, getQuestionCommentFlagsFromDb) 시 question_comments SELECT DISTINCT 조회를 완전히 제거하고 questions.is_comment(및 KV 번들의 isComment)만 사용하도록 전환",
      "댓글 생성·삭제(마지막 댓글·대댓글 삭제 포함)·사용자 초기화/삭제 시 questions.is_comment와 인메모리 캐시를 즉시 동기화",
      "시스템 재시작(콜드 스타트) 시 D1을 읽어 KV 번들을 동기화하는 작업은 환경변수 IS_START_SYNC_TO_KV가 'true'일 때만 수행하도록 제어(기본값 false, false일 때는 POST /api/admin/cache/sync-kv 수동 실행 사용)",
      "GET /api/admin/cache/status 응답에 startSyncToKvEnabled 필드 추가",
    ],
  },
  {
    version: "1.58.0",
    date: "2026-12-25",
    summary: "문제 조회 시 의견(댓글) 존재 여부 플래그(isComment) 반환 및 댓글 변경 시 인메모리 캐시 무효화·동기화",
    changes: [
      "문제 목록·단건·번들·관리자 조회 응답의 각 문항에 의견/댓글 존재 여부 플래그(isComment: boolean)를 추가 (요청/반환 문항 ID 기준 청크 단위 IN (...) 인덱스 조회)",
      "인메모리 문항별 댓글 플래그 캐시와 기존 번들 캐시를 연동해 반복 조회 시 D1 추가 읽기 없이 메모리에서 isComment를 반환",
      "댓글 생성(POST /api/questions/{id}/comments) 및 삭제(DELETE /api/comments/{id}, 마지막 댓글·대댓글 삭제 포함) 시 해당 questionId 캐시를 즉시 무효화하고 최신 isComment 상태를 반환·동기화",
    ],
  },
  {
    version: "1.57.0",
    date: "2026-12-25",
    summary: "사용자별 광고 모드(user_profiles.ad_mode_enabled, 기본 false) 및 관리자 On/Off 제어 API 추가",
    changes: [
      "user_profiles 테이블에 ad_mode_enabled(INTEGER NOT NULL DEFAULT 0, 기본값 false) 컬럼 추가 (기존 DB 자동 마이그레이션 포함)",
      "관리자 사용자별 광고 모드 제어 API 추가: GET/PUT/PATCH/POST /api/admin/users/{userKey}/ad-mode (별칭 /api/admin/users/ad-mode) — 변경 시 D1과 인메모리 캐시에 동시 반영",
      "GET /api/me에 adModeEnabled(개인), globalAdModeEnabled(전체), effectiveAdModeEnabled(전체 && 개인) 반환 추가",
      "GET /api/ad-mode에 Authorization Bearer 또는 ?userKey= 전달 시 userAdModeEnabled·effectiveEnabled(전체 && 개인)·유형별 effectiveAdTypes(전체 && 개인) 결합 반환 추가 (인메모리 캐시 우선)",
    ],
  },
  {
    version: "1.56.0",
    date: "2026-12-25",
    summary: "광고 모드(전체 On/Off·테스트 모드·광고 유형별 제어) D1 저장 및 인메모리 캐시 API 추가",
    changes: [
      "ad_mode_config 테이블(D1 싱글톤 id=1)을 추가해 전체 광고 모드(enabled), 테스트 모드(testMode), 안드로이드 구글 광고 유형별(banner, interstitial, rewarded, rewarded_interstitial, native, app_open) 활성 상태를 저장",
      "공개 조회 GET /api/ad-mode (별칭 /api/ads/config, /api/ad-config) 추가: 인메모리 캐시(5분 TTL, ?fresh=true 지원)로 D1 읽기를 최소화하고, enabled=false 시 모든 유형이 false로 계산된 effectiveAdTypes를 함께 반환",
      "관리자 제어 GET/PUT/PATCH/POST /api/admin/ad-mode (별칭 /api/admin/ads/config, /api/admin/ad-config) 추가: 변경 즉시 D1과 인메모리 캐시에 동시 반영",
    ],
  },
  {
    version: "1.55.0",
    date: "2026-12-25",
    summary: "학습정보(has_study_info)·용어설명(has_glossary_desc) 플래그 컬럼 및 복합 인덱스 도입",
    changes: [
      "questions 테이블에 has_study_info(0/1) 컬럼과 idx_questions_has_study_info(has_study_info, no, id) 복합 인덱스를 추가해 TRIM/COALESCE 기반 조건·집계 쿼리 제거",
      "glossary_terms 테이블에 has_glossary_desc(0/1) 컬럼과 idx_glossary_terms_has_desc(has_glossary_desc, lookup_count DESC, id ASC) 복합 인덱스를 추가해 summary/meaning 비어있음 판별·통계·정렬 쿼리를 인덱스 탐색으로 전환",
      "모든 문제·용어 INSERT/UPDATE/SEED 경로에서 플래그 값을 자동 동기화하며, 스키마 초기화 시 기존 행 백필 UPDATE는 컬럼 최초 추가 시점에만 1회 실행되도록 제한",
    ],
  },
  {
    version: "1.54.0",
    date: "2026-12-24",
    summary: "문제·학습정보·용어 3대 데이터 쓰기 D1 전용화(KV 쓰기는 수동 sync-kv 전용) 및 스케줄 정보 D1->메모리 상주 전환",
    changes: [
      "문제·학습정보(study_info)·용어(glossary_terms) 추가/수정/삭제/AI 생성/배치 처리 및 읽기 캐시 미스 시 KV 쓰기(kv.put)를 전면 제거하고 D1에만 저장하도록 변경 (KV 쓰기는 관리자의 POST /api/admin/cache/sync-kv 실행 시에만 수행)",
      "POST /api/admin/cache/sync-kv 실행 시 이전 KV questions_bundle 대비 D1에서 삭제된 문항을 자동 감지해 questions_deleted_log를 함께 갱신하며, questions_bundle·glossary_bundle·cache_meta에 동기화 기준 시각(syncedAtSqlite)을 기록",
      "배치/AI 작업(중복 출제 방지, 학습정보 누락 탐색·통계, 용어 추출·미설명 탐색)은 KV 번들과 D1 인덱스 증분(updated_at >= syncedAtSqlite)을 메모리에서 병합 조회하여 KV 쓰기 0건과 D1 풀스캔 0건을 동시에 달성",
      "매분 Cron(scheduled) 및 관리자 자동화 설정(ai/study-info/glossary)은 KV(auto_configs_bundle) 대신 워커 가동 시 D1에서 메모리에 적재해 사용하고, 변경 시 D1과 메모리에 동시 반영",
    ],
  },
  {
    version: "1.53.0",
    date: "2026-12-24",
    summary: "스케줄 배치 작업 및 questions·study_info·glossary_terms 존재/누락/통계 확인 전면 KV 우선화",
    changes: [
      "매분 실행되는 Cron 스케줄러(scheduled)가 실행 대상이 없는 유휴 분(minute)에는 D1 스키마 점검 및 대량 조회 쿼리를 0건으로 유지",
      "AI 문제 생성 중복 방지 문맥, 학습 정보(study_info) 누락 문항 탐색/통계, 용어 사전 미설명 항목 탐색, 문제·해설 내 용어 추출(extract-from-questions) 및 기존 용어 존재 여부 확인을 모두 KV(questions_bundle, glossary_bundle)에서 선행 처리",
      "GET /api/admin/questions/ai-auto-config, GET /api/admin/questions/study-info-auto-config, GET /api/admin/glossary/auto-config에 ?fresh=true 지원",
    ],
  },
  {
    version: "1.52.0",
    date: "2026-12-24",
    summary: "용어 사전 목록·단건·관리자·자동화 통계 조회 KV(glossary_bundle) 우선 서빙으로 D1 glossary_terms 읽기·집계 스캔 제거",
    changes: [
      "GET /api/glossary(목록·검색·단건 ?term=), GET /api/glossary/{term}, POST /api/glossary/lookup 및 GET /api/admin/glossary가 KV glossary_bundle(60초 워커 인메모리 캐시 포함)을 우선 조회하도록 전환해 매 호출마다 실행되던 D1 glossary_terms COUNT/SUM 집계 쿼리 제거 (직접 D1 조회가 필요하면 ?fresh=true 지원)",
      "GET /api/admin/glossary/auto-config 통계(stats) 역시 KV glossary_bundle·questions_bundle에서 계산하며, KV 적재(sync-kv) 시에도 페이지별 불필요한 SUM(CASE ...) 통계 쿼리를 생략",
      "용어 추가·수정·삭제·추출·AI 자동 생성 및 문제 등록 시 KV glossary_bundle과 cache_meta(glossaryCount, glossaryServerUpdatedAt)를 즉시 갱신",
    ],
  },
  {
    version: "1.51.0",
    date: "2026-12-24",
    summary: "모든 문제 조회(검색·필터·정렬·통계 포함, 단건 조회, 관리자 목록/통계) KV 우선 서빙으로 D1 questions 읽기 완전 제거",
    changes: [
      "GET /api/db/questions(및 /api/questions)에서 category뿐만 아니라 search, topic, level, authorKey, sort, includeStats=true 조건까지 모두 KV questions_bundle(60초 인메모리 캐시 포함)에서 메모리 필터·정렬 처리(includeStats=true 시에도 submissions 집계만 D1 조회)",
      "GET /api/admin/questions 및 GET /api/admin/questions/stats 역시 관리자 동기화(POST /api/admin/cache/sync-kv 및 변경 자동 반영)와 연동된 KV 번들을 우선 사용하도록 전환 (D1 직접 조회가 필요한 경우에만 ?fresh=true 지원)",
      "GET /api/questions/{id}(및 /api/db/questions/{id}) 단건 조회도 KV 번들 캐시 우선 조회로 D1 읽기 절감",
      "POST /api/admin/cache/sync-kv 및 문제 추가·수정·삭제 후 워커 인메모리 번들 스냅샷 즉시 갱신",
    ],
  },
  {
    version: "1.50.0",
    date: "2026-12-24",
    summary: "POST /api/account/merge-guest 완료 시 이전 Supabase 익명 계정(auth.users) 자동 삭제 연동 및 관리자 제거 API deleteAuthUser 옵션 추가",
    changes: [
      "SUPABASE_SERVICE_ROLE_KEY(Cloudflare Workers 시크릿) 설정 시, POST /api/account/merge-guest D1 병합 완료 후 Supabase Admin API로 이전 익명 계정을 자동 삭제(GET 검증을 통해 is_anonymous === true이고 이메일 없는 비관리자 UUID만 삭제)",
      "POST /api/account/merge-guest 응답에 supabaseAccountDeleted 및 미삭제 사유(supabaseDeleteReason) 필드 추가 (시크릿 미설정·삭제 실패 시에도 D1 병합 결과는 정상 200 반환)",
      "관리자 사용자 제거 API(POST /api/admin/users/delete, DELETE /api/admin/users/{userKey})에 선택 옵션 deleteAuthUser=true 지원 추가",
    ],
  },
  {
    version: "1.49.0",
    date: "2026-12-24",
    summary: "단순 GET 조회 시 0점 유령 user_ranks 생성 차단, 미활동 0점 행 랭킹 필터링(?includeInactive=true), u_ 비인증 키 guest 구분 표시",
    changes: [
      "GET /api/db/questions(및 /api/rank/me, /api/rank/leaderboard, /api/quiz/days/progress, /api/me)에서 존재하지 않는 userKey로 조회 시 user_ranks에 0점 행을 생성하지 않도록 수정(ensureUserStartDayInDb 기본 읽기 전용 + recordRankActivityInDb에서 최초 활동 시 start_day 저장)",
      "GET /api/rank/leaderboard 및 순위 계산에서 totalPoints === 0 && totalAnswered === 0이며 닉네임·표시명도 없는 미활동 행을 기본 제외하고, 관리자 확인용 ?includeInactive=true 옵션 추가(응답에 includeInactive 포함)",
      "GET /api/rank/me, GET /api/rank/leaderboard에서 프로필이 없는 u_... 비인증 임시 키를 provider: \"guest\", isAnonymous: true로 반환해 정식 회원과 명확히 구분",
    ],
  },
  {
    version: "1.48.0",
    date: "2026-12-24",
    summary: "비로그인(익명) 사용자 Supabase 익명 JWT(is_anonymous: true) 연동, 랭킹/프로필 isAnonymous 구분, 비인증 폴백 nickname 및 POST /api/account/merge-guest 추가",
    changes: [
      "익명 Supabase JWT(is_anonymous: true)를 /api/me, /api/profile, /api/profile/nickname, /api/grade, /api/rank/me, /api/rank/leaderboard에서 정식 JWT와 동일하게 수용하고 isAnonymous: true, provider: \"anonymous\"로 구분 반환",
      "보안 정책 강화: 익명 JWT(is_anonymous: true)는 ADMIN_USER_IDS 포함 여부와 관계없이 항상 isAdmin: false로 고정되며 /api/admin/* 및 POST /api/account/merge-guest는 403 차단",
      "익명 정책 명시: GET /api/nicknames/check는 비인증 공개 유지, PUT /api/profile/nickname은 user_ranks·question_comments 동기화 유지, 댓글 작성(POST /api/questions/{id}/comments)은 익명 JWT 허용, 누구나 문제 등록(POST /api/questions)은 익명·비인증 허용",
      "비인증 폴백 지원: POST /api/submit, POST /api/grade에 선택 필드 nickname 허용(비인증 userKey 요청이면서 user_ranks.display_name이 비어 있을 때만 최초 저장, 기존 표시명·등록 닉네임 덮어쓰기 방지)",
      "POST /api/account/merge-guest 추가: 정식(비익명) 로그인 전환 시 이전 익명/게스트 userKey의 submissions, favorites, question_reactions, question_comments, user_ranks, user_daily_progress, 알림 설정/토큰 및 미설정 닉네임을 안전하게 이관 (정식·이메일 연결·관리자 계정 병합 차단)",
      "운영 선행 설정 안내: Supabase 프로젝트(glbthfxfitadxwimmdat.supabase.co) 대시보드 → Authentication → Providers → Anonymous 활성화 필요 (현재 external.anonymous_users: false)",
      "관리자 사용자 제거 API 추가: DELETE /api/admin/users/{userKey} (및 POST /api/admin/users/delete, DELETE /api/admin/users)로 랭킹 초기화 옆에서 사용자 프로필·닉네임·랭킹·풀이 이력·댓글·알림 설정/토큰·리마인더 로그를 일괄 삭제 (관리자 계정 제거 403 차단)",
    ],
  },
  {
    version: "1.47.0",
    date: "2026-12-24",
    summary: "D1·KV 읽기 최소화 캐싱(공개 메타 /api/cache/meta, 경량 공용 번들 /api/questions/bundle, ETag/304, 증분 동기화 sinceUpdatedAt + deletedIds) 추가",
    changes: [
      "GET /api/cache/meta 추가: D1 읽기 없이 KV cache_meta(인메모리 60초 캐시)에서 version, serverUpdatedAt, questionsServerUpdatedAt, glossaryServerUpdatedAt, lastDeletedAt, questionsCount, glossaryCount, etag를 공개 반환 (ETag/If-None-Match 304 지원)",
      "GET /api/questions/bundle 추가: 사용자 제출 필드(isSubmitted, selectedOption*, submittedAt, submissionIsCorrect)를 제외한 순수 공용 문항 번들 제공. category(all/essential/anyone), sinceUpdatedAt(별칭 since, modifiedAfter) 증분 동기화, deletedIds, ETag/If-None-Match(304) 및 Cache-Control 지원",
      "CORS 응답 헤더에 Access-Control-Allow-Headers: ..., If-None-Match 및 Access-Control-Expose-Headers: ETag 추가",
      "GET /api/db/questions(및 /api/questions)에 비인증 표준 조회 시 fast-path ETag/304, Cache-Control, sinceUpdatedAt(별칭 since, modifiedAfter) + deletedIds 증분 동기화 지원",
      "문항 추가·수정·삭제·시드·리셋·보기 섞기·AI 출제·학습 정보 생성 및 POST /api/admin/cache/sync-kv 실행 시 questionsServerUpdatedAt, version, etag, questions_deleted_log를 일관되게 갱신",
    ],
  },
  {
    version: "1.46.0",
    date: "2026-12-24",
    summary: "관리자 KV 캐시 수동 적재 API(POST /api/admin/cache/sync-kv) 및 상태 조회 API(GET /api/admin/cache/status) 문서화·보강",
    changes: [
      "POST /api/admin/cache/sync-kv (관리자 Bearer JWT 필수): D1의 전체 퀴즈 문제 및 전체 용어 사전(200건 초과 페이지네이션 포함)을 Cloudflare KV(CACHE_KV 등 자동 감지)에 questions_bundle, glossary_bundle, cache_meta 키로 적재",
      "GET /api/admin/cache/status (관리자 Bearer JWT 필수): KV 바인딩 연결 여부, 바인딩 이름, 마지막 적재 시각 및 건수(cache_meta)를 D1 읽기 없이 조회",
      "GET /api/db/questions 응답에 serverUpdatedAt 필드를 포함하고, KV 캐시 적중/미스 여부에 따라 dataSource(kv/db)를 정확히 반환하도록 개선",
    ],
  },
  {
    version: "1.45.0",
    date: "2026-12-23",
    summary: "관리자 문항 용어 추출 API(/api/admin/glossary/extract-from-questions) 범위 지정·소량 단위(기본 5건) 순차 처리 지원",
    changes: [
      "POST /api/admin/glossary/extract-from-questions 에서 단일 문항(questionId, no), 문제 번호 범위(fromNo~toNo), 카테고리(category), 소량 단위(limit=1, 5 등, 기본값 5) 및 offset 기반 순차 추출 지원",
      "응답에 totalTargetQuestions, processedNos, processedQuestionIds, nextOffset, hasMore, remainingQuestions, skippedExistingCount 반환",
    ],
  },
  {
    version: "1.44.0",
    date: "2026-12-23",
    summary: "FCM HTTP v1 실제 발송(의견 답변 1:1 알림 & KST 저녁 미풀이 리마인더) 및 단건 문제 조회 API(GET /api/questions/{id}) 추가",
    changes: [
      "케이스 A: POST /api/questions/{id}/comments 에서 대댓글(parentId) 등록 시 원댓글 작성자의 comment 알림 동의 및 활성 FCM 토큰을 확인해 1:1 FCM HTTP v1 푸시 발송(문자열 data + targetUrl + notification 동시 포함, 본인 답글 제외)",
      "케이스 B: Cron 스케줄러에서 KST 저녁 시간대(기본 19시~22시)에 오늘 제출 0건이고 today_question 알림 동의 상태인 사용자에게 1일 1회 리마인더 FCM 선별 발송 (fcm_reminder_logs로 중복 방지)",
      "GET /api/questions/{id} (별칭 GET /api/db/questions/{id}) 단건 문제 조회 API 추가 (푸시 알림 딥링크 진입 최적화)",
      "GET /api/admin/fcm/status 및 POST /api/admin/fcm/run-reminders 관리자 FCM 상태·즉시 실행/미리보기 엔드포인트 추가",
    ],
  },
  {
    version: "1.43.0",
    date: "2026-12-23",
    summary: "일차별 퀴즈 풀이 진행도 조회 API(GET /api/quiz/days/progress) 추가 및 D1 인덱스 최적화",
    changes: [
      "GET /api/quiz/days/progress (별칭 GET /api/submissions/days): Bearer JWT 또는 userKey 기반으로 일차별 풀이 현황(solvedDays, completedDays, days[day].answeredCount/correctCount/totalCount/completed/scoreRate) 반환 (기본 category=essential, anyone/all 지원)",
      "submissions 테이블 복합 인덱스(idx_submissions_user_day) 추가로 전체 스캔 없이 사용자별 일차 집계 고속화",
      "POST/DELETE /api/submissions/reset 에서 선택적 category 파라미터 필터링 지원",
    ],
  },
  {
    version: "1.42.0",
    date: "2026-12-23",
    summary: "웹앱 버전 등록(관리자) 및 전체 공개 버전 조회 API 추가",
    changes: [
      "GET /api/app-version (별칭 /api/version, /api/app/version): 로그인 없이 누구나 현재 웹앱 버전(version), 최소 필수 버전(minVersion), 강제 업데이트 여부(forceUpdate), 릴리스 노트(releaseNotes), 앱 URL, 버전 히스토리(history=true) 조회",
      "GET / POST / PUT / PATCH /api/admin/app-version (별칭 /api/admin/version) 및 DELETE /api/admin/app-version/{id}: 관리자가 새로운 웹앱 버전을 등록(version, title, releaseNotes, minVersion, forceUpdate, appUrl, isCurrent)하거나 기존 버전 수정·삭제 지원",
      "D1 app_versions 테이블 구축 및 앱 초기화 시 기본 1.0.0 버전 자동 시딩",
    ],
  },
  {
    version: "1.41.0",
    date: "2026-12-22",
    summary: "모든 자동화 설정 API의 최소 분 단위 주기(intervalMinutes)를 5분으로 상향",
    changes: [
      "ai-auto-config, study-info-auto-config, glossary/auto-config의 intervalMinutes 허용 범위를 1~10080분에서 5~10080분으로 변경",
      "기존 DB에 5분 미만으로 저장된 설정값이 있을 경우 조회 시 최소 5분으로 자동 보정",
    ],
  },
  {
    version: "1.40.0",
    date: "2026-12-22",
    summary: "용어 수집·해설 자동화(/api/admin/glossary/auto-config) 회당 처리 한도를 최대 50건으로 증설",
    changes: [
      "GET / PUT / PATCH / POST /api/admin/glossary/auto-config 및 /run-now의 batchSize/count 허용 범위를 1~20에서 1~50으로 증설",
      "대량(최대 50건) 용어 해설 생성 시 타임아웃·토큰 잘림 방지를 위해 내부적으로 10건 단위 청크로 분할 호출 및 순차 저장하도록 개선",
    ],
  },
  {
    version: "1.39.0",
    date: "2026-12-22",
    summary: "용어 수집·해설 AI 자동화 스케줄러 설정 및 즉시 실행 API(/api/admin/glossary/auto-config) 추가",
    changes: [
      "glossary_auto_config 테이블 및 Cron Trigger(scheduled) 독립 작업 추가 (문제 자동 출제 및 학습 정보 자동 업데이트와 동일한 ON/OFF, 주기 분/시간, 회당 처리 개수 batchSize/count, AI 모델 설정 구조)",
      "GET / PUT / PATCH / POST /api/admin/glossary/auto-config (별칭 /api/admin/questions/glossary-auto-config) 엔드포인트 추가: 전체/누락/완료 용어 통계(stats)와 사용 가능한 모델 목록(availableModels) 반환 및 runImmediately 지원",
      "POST /api/admin/glossary/auto-config/run-now (별칭 /api/admin/questions/glossary-auto-config/run-now) 추가: 문항 용어 추출 후 설명이 비어 있는 term_only 용어에 대해 AI 해설을 일괄 생성·저장",
    ],
  },
  {
    version: "1.38.0",
    date: "2026-12-22",
    summary: "문제·학습 설명(studyInfo) 등록/수정 시 경매 용어명 자동 추출 및 용어 사전 선등록(term_only) 지원",
    changes: [
      "문제 등록·수정(POST /api/questions, POST/PATCH/PUT /api/admin/questions), 시드, AI 문제 생성 및 학습 설명(studyInfo) 저장 시 본문·주제·보기·해설·학습정보에서 핵심 경매·법률 용어를 자동 추출해 glossary_terms에 설명 없는 용어명(status: 'term_only', source: 'extracted')으로 선등록(기존 설명 보유 용어는 유지)",
      "선등록된 용어(hasDescription: false)를 /api/glossary 또는 /api/glossary/lookup으로 조회 시 설명이 비어 있으면 즉시 Gemini AI로 상세 해설을 생성·저장해 반환",
      "GET /api/glossary 및 GET /api/admin/glossary에 status(ready/term_only)·hasDescription 필터와 stats(total/readyCount/termOnlyCount) 추가",
      "POST /api/admin/glossary에서 termOnly/terms 배열 선등록 지원 및 POST /api/admin/glossary/extract-from-questions 기존 문항 일괄 추출 엔드포인트 추가",
    ],
  },
  {
    version: "1.37.1",
    date: "2026-12-22",
    summary: "지원 종료된 Gemini 2.5 모델 참조 제거 및 gemini-3.5-flash-lite 기본 모델 자동 마이그레이션 적용",
    changes: [
      "학습 정보 자동 업데이트(study_info_auto_config) 및 AI 자동 출제(ai_auto_config) 기본 모델을 gemini-3.5-flash-lite로 통일",
      "DB에 이미 저장된 구형 모델(gemini-2.5-flash 등)을 스키마 초기화·조회·실행 시 gemini-3.5-flash-lite로 자동 보정 및 마이그레이션",
    ],
  },
  {
    version: "1.37.0",
    date: "2026-12-22",
    summary: "경매·법률 용어 사전 조회 및 미등록 용어 AI 자동 생성·DB 캐싱 API(/api/glossary) 추가",
    changes: [
      "D1 glossary_terms 테이블 및 기본 필수 경매 용어 20종 시드 데이터(말소기준권리, 대항력, 우선변제권, 유치권, 법정지상권 등) 자동 구축",
      "GET /api/glossary, GET /api/glossary/{term}, POST /api/glossary/lookup 추가: 저장된 용어는 DB에서 즉시 반환(cached: true), 미보유 용어는 Gemini AI로 학습용 해설(쉬운 풀이·실전 포인트·사례·연관 용어)을 생성해 DB 저장 후 즉시 반환(generated: true)하고 이후 동일 용어 요청 시 저장된 결과 재사용",
      "GET/POST /api/admin/glossary 및 PUT/PATCH/DELETE /api/admin/glossary/{term} 관리자용 용어 관리 API 추가",
    ],
  },
  {
    version: "1.36.0",
    date: "2026-12-22",
    summary: "사용자 알림 설정 및 FCM 토큰 저장·조회·삭제 API(/api/fcm/settings, /api/fcm/tokens) 추가",
    changes: [
      "D1 user_notification_settings 및 user_fcm_tokens 테이블 자동 생성 지원",
      "PUT/POST/PATCH /api/fcm/settings (별칭 /api/notifications/settings) 엔드포인트 추가: 웹/앱에서 알림 허용 시 전달된 fcmToken 저장과 토픽별 수신 동의(comment, today_question)·전체 알림 활성화 상태를 동시에 업데이트",
      "GET /api/fcm/settings 엔드포인트 추가: 현재 로그인 사용자의 전체 알림 상태, 토픽별 동의 내역(topicDetails), 등록된 FCM 토큰 목록 조회",
      "POST/DELETE /api/fcm/tokens (별칭 /api/notifications/tokens) 엔드포인트 추가: FCM 토큰 단독 등록/갱신 및 로그아웃·권한 철회 시 토큰 삭제",
    ],
  },
  {
    version: "1.35.0",
    date: "2026-12-22",
    summary: "FCM 메시지 토픽 코드 조회 API(GET /api/fcm/topics) 추가",
    changes: [
      "FCM 토픽 명세 단일 소스(FCM_TOPICS) 정의: comment(의견·답변 알림), today_question(오늘의 문제 알림)",
      "GET /api/fcm/topics 엔드포인트 추가 (프론트엔드 알림 동의·구독 설정 화면용 코드성 조회 API, activeOnly·category 필터 지원)",
      "GET /api/fcm/topics/{code} 단건 조회 엔드포인트 추가",
    ],
  },
  {
    version: "1.34.0",
    date: "2026-12-22",
    summary: "다시 풀기 시 본인 제출 답안 초기화 API(POST/DELETE /api/submissions/reset) 추가",
    changes: [
      "POST 및 DELETE /api/submissions/reset 엔드포인트 추가 (day 일차 전체 또는 특정 questionIds 목록에 대해 본인이 제출한 정답·오답 기록을 초기화)",
      "초기화 후 GET /api/db/questions?day=N 호출 시 isSubmitted: false 상태로 다시 풀기 가능 (랭크·포인트·댓글·즐겨찾기는 유지)",
      "Bearer JWT 인증 시 토큰의 sub 기준으로만 본인 기록을 삭제하도록 소유권 검증 적용",
    ],
  },
  {
    version: "1.33.0",
    date: "2026-12-21",
    summary: "학습 정보(studyInfo) AI 주기적 자동 업데이트 스케줄러 및 관리자 설정 API 추가",
    changes: [
      "study_info_auto_config 테이블 및 Cron Trigger(scheduled) 독립 작업 추가 (자동 문제 출제 설정과 별도로 주기·배치 수·AI 모델 설정 가능)",
      "GET / PUT / PATCH / POST /api/admin/questions/study-info-auto-config 엔드포인트 추가 (ON/OFF, 주기 분/시간, 회당 처리 수 batchSize/count, 모델, 전체/누락/완료 stats 반환)",
      "POST /api/admin/questions/study-info-auto-config/run-now 엔드포인트 추가 (저장된 설정으로 즉시 1회 실행)",
    ],
  },
  {
    version: "1.32.0",
    date: "2026-12-21",
    summary: "사용자 닉네임 등록·중복 검사·소셜 로그인 자동 연동 및 전 화면 닉네임 표시 지원",
    changes: [
      "GET /api/nicknames/check 엔드포인트 추가 (가입 및 닉네임 변경 시 실시간 유효성·중복 검사 지원)",
      "GET /api/profile 및 PUT/POST/PATCH /api/profile/nickname 엔드포인트 추가 (로그인 사용자 닉네임 조회 및 중복 확인 후 저장)",
      "GET /api/me 호출 시 소셜 로그인 기본 닉네임이 중복되지 않으면 자동 등록(AUTO_ASSIGNED)하고, 중복/불가 시 CONFLICT(needsNickname: true)로 변경 유도, 기본 닉네임이 없으면 REQUIRED(needsNickname: true) 반환",
      "랭킹 보드, 내 랭크, 문항별 질문·의견(댓글) 응답에 등록된 nickname을 우선 표시하도록 개선",
    ],
  },
  {
    version: "1.31.0",
    date: "2026-12-21",
    summary: "학습 정보(studyInfo) 누락 시 AI 즉시 자동 생성·DB 저장 및 온디맨드/일괄 생성 API 추가",
    changes: [
      "GET /api/db/questions?day=N(또는 limit 지정) 조회 시 studyInfo가 비어 있는 문항이 있으면 즉시 Gemini AI로 학습 정보를 생성해 D1 DB에 저장 후 바로 반환 (?autoStudyInfo=false로 비활성화 가능)",
      "POST /api/questions/{id}/study-info 엔드포인트 추가 (특정 문항의 studyInfo가 없을 때 즉시 AI로 생성·저장하고, 이미 존재하면 저장된 캐시를 즉시 반환)",
      "POST /api/admin/questions/generate-study-info 엔드포인트 추가 (관리자용 studyInfo 누락 문항 일괄 생성·보강)",
    ],
  },
  {
    version: "1.30.0",
    date: "2026-12-21",
    summary: "퀴즈 문항별 학습하기 정보(studyInfo) 필드 추가 및 AI 자동 생성 연동",
    changes: [
      "questions 테이블 및 API 응답에 studyInfo 필드 추가 (문항별 핵심 학습 가이드 및 법리 요약 제공)",
      "관리자 수동 생성/수정 및 Gemini AI 자동 생성 시 studyInfo 필드를 함께 생성·저장하도록 개선",
    ],
  },
  {
    version: "1.29.0",
    date: "2026-12-21",
    summary: "모든 문제 풀이 완료 시 중복 재출제 중단 및 '신규 문제가 없습니다' 상태·메시지 반환",
    changes: [
      "GET /api/db/questions?day=N 호출 시 미풀이 신규 문제가 모두 소진된 경우 기존 문제를 중복 출제하지 않고 questions: [], limit: 0 반환",
      "응답 및 rankDifficulty에 hasNewQuestions, allSolved, unsolvedCount, message('신규 문제가 없습니다. 현재 등록된 모든 문제를 이미 풀었습니다.') 필드 추가",
    ],
  },
  {
    version: "1.28.0",
    date: "2026-12-21",
    summary: "excludeSolved 쿼리 파라미터 제거 및 제출 day(quiz_day) 기준 일차별 풀이 상태·재풀이 판정 일원화",
    changes: [
      "GET /api/db/questions의 excludeSolved 쿼리 파라미터 및 rankDifficulty.excludeSolved 필드 제거",
      "제출(POST /api/grade, POST /api/submit)의 day(quiz_day) 값을 기준으로 해당 일차에 제출 이력이 있으면 그 일차는 풀었다고 간주해 제출된 문항·답안(isSubmitted: true)을 그대로 반환(다시 풀기/복습용)",
      "해당 일차에 제출 이력이 없는 날은 미풀이(isSubmitted: false)로 처리하고 다른 일차에서 풀지 않은 문제를 우선 자동 배분",
    ],
  },
  {
    version: "1.27.0",
    date: "2026-12-20",
    summary: "AI 문제 자동 생성 및 즉시 생성 시 AI 모델 선택 기능 추가 (GET /api/admin/questions/ai-models, ai_auto_config.model)",
    changes: [
      "AI 문제 자동 출제 설정(ai_auto_config)에 model 필드 추가 (기본값: 'gemini-2.5-flash')",
      "GET /api/admin/questions/ai-models 엔드포인트 추가 (사용 가능한 Gemini AI 모델 목록 및 기본 모델 반환)",
      "GET /api/admin/questions/ai-auto-config 응답에 availableModels 배열 및 config.model 포함",
      "PUT/PATCH/POST /api/admin/questions/ai-auto-config 및 run-now, POST /api/admin/questions/ai-generate에서 model 지정 지원",
      "스케줄러(cron) 및 즉시 실행 시 저장된 model(예: gemini-2.5-flash, gemini-2.5-pro, gemini-flash-latest 등)로 Google GenAI 호출",
    ],
  },
  {
    version: "1.26.0",
    date: "2026-12-20",
    summary: "365일 수건 돌리기 순환 오프셋 및 일차별 점진 난이도 상승 적용 (오늘=가장 쉬움, 어제=365일차 가장 어려움)",
    changes: [
      "GET /api/db/questions?day=N 호출 시 미풀이 문제를 풀기 전에도 dayOffset = (day - startDay + 365) % 365 만큼 이동해 오늘·내일·모레 문제가 항상 서로 다르게 반환되도록 수정",
      "사용자별 시작 일차(user_ranks.start_day, 기본값 첫 접속 KST 연중 일차)를 기준으로 1일차(Lv1)부터 365일차(Lv23)에 해당하는 권리 티어 난이도까지 점진적으로 상승하도록 적용",
      "startDay(1~365) 테스트/미리보기 파라미터 및 rankDifficulty 내 startDay·dayOffset·cycleDay·userTier·cycleTier 메타 추가",
    ],
  },
  {
    version: "1.25.0",
    date: "2026-12-20",
    summary: "풀이 이력(submissions) 기반 중복 문제 자동 제외 및 티어 전환 시 비중복 출제 적용",
    changes: [
      "GET /api/db/questions?day=N 호출 시 로그인 토큰(JWT) 또는 userKey가 있으면 이미 푼 문제를 자동 제외하고 티어 난이도 비율에 맞춰 미풀이 문제를 우선 출제",
      "권리 티어 승급에 따라 난이도 비율이 바뀌어도 기존에 푼 문제가 다시 나오지 않으며, 전체 문제를 모두 푼 경우 가장 오래전에 푼 문제부터 순환 재출제",
      "excludeSolved 쿼리 파라미터(기본 true, false로 해제 가능) 및 rankDifficulty 내 unsolvedCount·reusedCount 메타 추가",
    ],
  },
  {
    version: "1.24.0",
    date: "2026-12-20",
    summary: "랭크·점수 기반 맞춤형 문제 난이도 자동 배분 및 난이도 정렬 추가",
    changes: [
      "GET /api/rank/tiers 각 권리 티어에 난이도 배분 비율(difficultyProfile) 포함 (Lv1~Lv6: 기초 중심 → Lv23: 최상 난이도)",
      "GET /api/db/questions?day=N 호출 시 Bearer JWT 또는 userKey가 있으면 현재 랭크·점수에 맞춰 난이도 비율이 자동 배분되고 rankDifficulty 메타 반환 (matchRank=false로 해제 가능)",
      "GET /api/db/questions에 tier(특정 티어 미리보기), matchRank(true/false), sort=difficulty_asc/difficulty_desc 지원",
    ],
  },
  {
    version: "1.23.0",
    date: "2026-12-20",
    summary: "관리자 문제 관리 및 문항 조회 검색·필터링 기능 추가 (GET /api/admin/questions, search/topic/level/authorKey/sort)",
    changes: [
      "GET /api/admin/questions 엔드포인트 추가 (관리자 인증 필요, 검색·필터·정렬 및 includeStats 지원)",
      "GET /api/admin/questions/stats 및 GET /api/db/questions에 search(또는 q/keyword), topic, level, authorKey, sort(no_asc/no_desc/newest) 쿼리 파라미터 추가",
      "search 파라미터로 ID, 번호(no), 문제 본문, 주제, 보기, 해설, 작성자(authorKey) 통합 검색 지원",
    ],
  },
  {
    version: "1.22.0",
    date: "2026-12-20",
    summary: "권리 랭크 티어(Lv1~Lv23) 및 일일 5문제 연속 학습 보너스 기능 추가",
    changes: [
      "D1 user_ranks 및 user_daily_progress 테이블 자동 생성 지원 (KST 일일 기준)",
      "POST /api/grade 및 POST /api/submit 호출 시 기본 점수(정답 20점, 오답 5점), 일일 5문제 달성 보너스(+30점), 연속 학습 보너스(연속일수 × 10점, 최대 +100점) 자동 적립 및 rank 요약 반환",
      "POST /api/questions/{id}/comments 호출 시 의견·답변 작성 점수(+10점, 하루 최대 5회) 자동 적립 및 rank 요약 반환",
      "GET /api/rank/tiers 엔드포인트 추가 (티어 기준표 및 점수 규칙 조회)",
      "GET /api/rank/me 엔드포인트 추가 (내 랭크·티어·연속 학습일·오늘의 목표 진행도 조회)",
      "GET /api/rank/leaderboard 엔드포인트 추가 (상위 랭킹 보드 및 내 순위 조회)",
    ],
  },
  {
    version: "1.21.0",
    date: "2026-12-20",
    summary: "문항별 질문·의견 및 답변(대댓글) 기능 추가 (question_comments 테이블, GET/POST /api/questions/{id}/comments, DELETE /api/comments/{id})",
    changes: [
      "D1 question_comments 테이블 자동 생성 지원 (질문 및 답변 계층 구조 지원)",
      "GET /api/questions/{id}/comments 엔드포인트 추가 (문항별 질문/의견 및 하위 답변 목록 조회)",
      "POST /api/questions/{id}/comments 엔드포인트 추가 (새 질문/의견 또는 답변 등록)",
      "DELETE /api/comments/{id} 엔드포인트 추가 (작성자 또는 관리자 권한으로 질문/답변 삭제)",
    ],
  },
  {
    version: "1.20.0",
    date: "2026-12-20",
    summary: "세트 일괄 채점 및 답안 저장 API(POST /api/grade) 추가",
    changes: [
      "POST /api/grade 엔드포인트 추가 (선택 인증: Bearer JWT 또는 userKey 사용, D1 questions 테이블 실제 정답과 대조해 서버에서 일괄 채점하고 submissions 테이블에 일괄 저장)",
    ],
  },
  {
    version: "1.19.0",
    date: "2026-12-20",
    summary: "관심 문제(즐겨찾기) 기능 추가 (favorites 테이블, GET /api/favorites, POST /api/questions/{id}/favorite, favoriteCount)",
    changes: [
      "D1 favorites 테이블(user_key, question_id 유니크 키) 자동 생성 지원",
      "GET /api/favorites 엔드포인트 추가 (로그인 사용자의 관심 문제 ID 목록 조회)",
      "POST /api/questions/{id}/favorite 엔드포인트 추가 (관심 문제 등록/해제 및 전체 favoriteCount 반환)",
      "GET /api/db/questions 응답 각 문항에 favoriteCount 필드 포함 (비로그인 조회 시에도 포함)",
    ],
  },
  {
    version: "1.18.0",
    date: "2026-12-19",
    summary: "서버 자동 AI 문제 생성 스케줄러(Cron Trigger) 및 관리자 설정 API(/api/admin/questions/ai-auto-config) 추가",
    changes: [
      "Cloudflare Workers Cron Trigger(`0 * * * *`) 및 `scheduled` 핸들러 추가 (관리자가 프론트엔드에 접속하지 않아도 설정된 주기마다 서버가 자동으로 5문제씩 AI 생성·등록)",
      "GET / PUT / PATCH /api/admin/questions/ai-auto-config 엔드포인트 추가 (자동 등록 모드 ON/OFF, 실행 주기 시간 `intervalHours`, 회당 생성 수 `count`, 분류, 주제/난이도 힌트 설정 및 상태 조회)",
      "POST /api/admin/questions/ai-auto-config/run-now 엔드포인트 추가 (현재 저장된 자동 등록 설정으로 즉시 1회 실행)",
    ],
  },
  {
    version: "1.17.0",
    date: "2026-12-19",
    summary: "정적 시드 파일(src/question.json) 제거 및 관리자 일괄 보기·정답 재배치 API(POST /api/admin/questions/shuffle-answers) 추가",
    changes: [
      "정적 파일 src/question.json 제거 (모든 문제는 D1 DB 단일 소스로만 관리)",
      "POST /api/admin/questions/shuffle-answers 엔드포인트 추가 (기존 D1 DB 내 정답이 1번(0)인 문항들의 보기를 섞어 2~4번(1~3)으로 균등 재배치)",
      "AI 문제 생성 시에도 보기 순서를 무작위로 섞어 정답 번호가 1~4번에 고르게 분포되도록 개선",
    ],
  },
  {
    version: "1.16.0",
    date: "2026-12-19",
    summary: "[관리자] 제미나이 AI 기반 퀴즈 문항 5개씩 일괄 자동 생성 및 등록 API(POST /api/admin/questions/ai-generate) 추가",
    changes: [
      "POST /api/admin/questions/ai-generate 엔드포인트 추가 (기존 문항 목록을 참조하여 중복 없는 새 경매 퀴즈 문항을 기본 5개씩 Google Gemini AI로 일괄 자동 생성하고 D1 DB에 등록)",
    ],
  },
  {
    version: "1.15.0",
    date: "2026-12-19",
    summary: "관리자 전용 문제 삭제 API(DELETE /api/admin/questions/{id}) 추가",
    changes: [
      "DELETE /api/admin/questions/{id} 엔드포인트 추가 (지정된 문항 ID를 D1 questions 테이블에서 관리자 권한으로 영구 삭제)",
    ],
  },
  {
    version: "1.14.0",
    date: "2026-12-18",
    summary: "Supabase JWT 서명 검증·sub 클레임 파싱 기반 사용자 기록 및 관리자(sub) 권한 인가 적용",
    changes: [
      "Authorization: Bearer <Supabase JWT> 토큰을 JWKS(ES256)/Supabase Auth로 검증하고 payload의 sub(사용자 UUID)를 파싱하여 답안 제출(/api/submit), 문제 등록(/api/questions), 피드백(/api/feedback)에 자동 기록",
      "관리자 API(/api/admin/*) 접근 시 파싱된 토큰의 sub가 지정된 관리자 UUID(ADMIN_USER_IDS)와 일치하는지 검증 (미인증 401, 일반 사용자 403 반환)",
      "GET /api/me 엔드포인트 추가 (현재 토큰의 로그인 여부, sub, email, isAdmin 권한 확인)",
      "CORS Access-Control-Allow-Headers에 X-User-Key 추가",
    ],
  },
  {
    version: "1.13.0",
    date: "2026-12-17",
    summary: "요청 헤더(Authorization Bearer 토큰 및 X-User-Key) 자동 파싱을 통한 사용자 식별 지원",
    changes: [
      "POST /api/questions, POST /api/feedback, POST /api/submit 에서 요청 본문에 userKey/authorKey가 없을 경우 Authorization: Bearer <token> 또는 X-User-Key 헤더를 자동 파싱하여 작성자/사용자 식별 키로 기록",
    ],
  },
  {
    version: "1.12.0",
    date: "2026-12-15",
    summary: "문제 피드백(좋아요/나빠요) 기능 및 좋아요 100개 달성 시 '누구나 문제' 자동 승격(필수 문제 전환) 기능 추가",
    changes: [
      "POST /api/questions/{id}/feedback 및 POST /api/feedback 엔드포인트 추가 (좋아요 'like' / 나빠요 'dislike' 반응 누적 기록)",
      "자동 승격 규칙 적용: '누구나 문제'(anyone)가 누적 좋아요 100개 이상을 달성하면 자동으로 '필수 문제'(essential)로 승격",
      "모든 문제 조회 응답에 feedback({ likes, dislikes }) 및 question_reactions 테이블 자동 생성 지원",
    ],
  },
  {
    version: "1.11.0",
    date: "2026-12-15",
    summary: "문제 2분류(필수 문제: essential / 누구나 문제: anyone) 도입 및 사용자 누구나 문제 등록 API(POST /api/questions) 추가",
    changes: [
      "모든 문항에 category('essential' | 'anyone'), categoryLabel('필수 문제' | '누구나 문제'), authorKey 필드 추가 (기존 D1 테이블 자동 ALTER MIGRATION 지원)",
      "POST /api/questions 엔드포인트 추가 (일반 사용자가 '누구나 문제'를 직접 등록, category는 서버에서 'anyone'으로 고정)",
      "GET /api/db/questions 및 GET /api/admin/questions/stats 에 ?category=essential|anyone|all 필터 지원 및 categoryCounts 요약 추가",
      "PATCH / PUT /api/admin/questions/{id} 를 통해 관리자가 '누구나 문제'를 검토 후 '필수 문제'로 승격 가능",
    ],
  },
  {
    version: "1.10.0",
    date: "2026-12-15",
    summary: "문항별·보기별 답변 선택 카운트 통계 API 추가 (GET /api/admin/questions/stats 및 ?includeStats=true)",
    changes: [
      "GET /api/admin/questions/stats 엔드포인트 추가 (전체 문제 목록과 각 보기별 선택 횟수·비율·정답률 통계 반환, ?source=web|android 필터 지원)",
      "GET /api/db/questions 에 선택 쿼리 ?includeStats=true(&source=web|android) 지원 추가",
      "submissions 테이블 스키마 자동 생성(CREATE TABLE IF NOT EXISTS) 및 보기 텍스트/인덱스 자동 매칭 집계 지원",
    ],
  },
  {
    version: "1.9.0",
    date: "2026-12-15",
    summary: "정적 JSON 파일 기반 문제 조회 API(GET /api/questions) 제거 및 D1 DB 단일화",
    changes: [
      "GET /api/questions 엔드포인트 제거 (프론트엔드 D1 DB 전환 완료에 따른 정리)",
      "문제 조회는 GET /api/db/questions 단일 경로로 제공 (src/question.json은 관리자 초기화/복구 시드 용도로만 내부 사용)",
    ],
  },
  {
    version: "1.8.0",
    date: "2026-12-15",
    summary: "사용자용 API(/api/*)와 관리자용 API(/api/admin/*) 경로 구조 정리",
    changes: [
      "문항 추가 API 경로 정리: POST /api/admin/questions",
      "문항 수정 API 경로 정리: PATCH / PUT /api/admin/questions/{id}",
      "전체 문항 초기화 API 경로 정리: POST /api/admin/questions/reset",
      "사용자용 조회/제출 API(/api/questions, /api/db/questions, /api/submit)와 관리자용 API(/api/admin/*) 태그 및 경로 분리",
    ],
  },
  {
    version: "1.7.0",
    date: "2026-12-15",
    summary: "D1 DB 전체 문항 초기화 API(POST /api/db/questions/reset) 추가",
    changes: [
      "POST /api/db/questions/reset 엔드포인트 추가 (DB의 모든 문항을 삭제 후 기본 60문항 복구 또는 0건으로 비우기, submissions 테이블에는 영향 없음)",
    ],
  },
  {
    version: "1.6.0",
    date: "2026-12-15",
    summary: "D1 DB 문제 수정 API(PATCH / PUT /api/db/questions/{id}) 추가 및 CORS 메서드 확장",
    changes: [
      "PATCH /api/db/questions/{id} 및 PUT /api/db/questions/{id} 엔드포인트 추가 (질문, 보기, 정답, 해설, 난이도 등 부분/전체 수정)",
      "CORS Access-Control-Allow-Methods에 PUT, PATCH 추가",
    ],
  },
  {
    version: "1.5.0",
    date: "2026-12-15",
    summary: "D1 DB 문제 추가 API(POST /api/db/questions) 추가",
    changes: [
      "POST /api/db/questions 엔드포인트 추가 (프론트엔드에서 새 문항 등록 시 D1 questions 테이블에 저장, id/no 자동 부여)",
    ],
  },
  {
    version: "1.4.0",
    date: "2026-12-15",
    summary: "문제 조회 API를 JSON 파일 기반(GET /api/questions)과 D1 DB 기반(GET /api/db/questions)으로 분리 제공",
    changes: [
      "GET /api/db/questions 엔드포인트 추가 (Cloudflare D1 questions 테이블 조회)",
      "GET /api/questions 는 기존 src/question.json 파일 기반 조회로 유지 및 dataSource 필드('json' | 'db') 추가",
    ],
  },
  {
    version: "1.3.0",
    date: "2026-12-15",
    summary: "D1(SQLite) questions 테이블 자동 생성 및 API 기반 스키마 초기화/상태 확인 엔드포인트 추가",
    changes: [
      "Worker `/api/*` 요청 시 D1 `questions` 테이블 스키마 자동 생성(`CREATE TABLE IF NOT EXISTS`)",
      "POST /api/admin/init-questions 엔드포인트 추가 (테이블 생성 및 선택적 60문항 시드 적재)",
      "GET /api/admin/schema-status 엔드포인트 추가 (테이블 존재 여부, 컬럼 구조, 행 수 조회)",
    ],
  },
  {
    version: "1.2.0",
    date: "2026-12-15",
    summary: "퀴즈 문제은행 조회 API(GET /api/questions) 추가",
    changes: [
      "GET /api/questions 엔드포인트 추가 (60문항 전체 반환 및 id: q_1..q_60, no: 1..60 부여)",
      "선택 쿼리 파라미터 ?day=1..365&limit=5 기반 365일 순환 문항 슬라이싱 지원",
    ],
  },
  {
    version: "1.1.0",
    date: "2026-12-15",
    summary: "OpenAPI 3.1 명세서(/openapi.json) 및 인터랙티브 API 문서(/, /docs) 노출 추가",
    changes: [
      "GET /openapi.json (및 /api/openapi.json) 엔드포인트 추가",
      "GET / 및 GET /docs 인터랙티브 API 명세서 페이지 추가",
    ],
  },
  {
    version: "1.0.0",
    date: "2026-04-01",
    summary: "초기 퀴즈 제출 및 헬스 체크 API 구성",
    changes: [
      "GET /health 서비스 상태 확인 엔드포인트 추가",
      "POST /api/submit D1 submissions 테이블 저장 엔드포인트 추가",
    ],
  },
];

export function getOpenApiSpec(serverOrigin = "") {
  const servers = serverOrigin
    ? [
        {
          url: serverOrigin,
          description: "현재 연결된 API 서버",
        },
      ]
    : [];

  return {
    openapi: "3.1.0",
    info: {
      title: "auction-quiz-api",
      version: API_VERSION,
      summary: "경매 퀴즈 앱(웹/안드로이드)용 Cloudflare Worker 백엔드 API",
      description:
        "프론트엔드(웹 및 Android 클라이언트)가 참조하는 공식 API 명세서입니다. 모든 엔드포인트는 CORS(`Access-Control-Allow-Origin: *`)를 지원하며 JSON 형식으로 통신합니다.",
    },
    servers,
    tags: [
      {
        name: "User",
        description: "일반 사용자 클라이언트(웹/안드로이드)가 호출하는 문제 조회 및 답안 제출 API",
      },
      {
        name: "Admin",
        description: "관리자 전용 문항 등록·수정·초기화 및 D1 스키마 관리 API (/api/admin/*)",
      },
      {
        name: "System",
        description: "서비스 상태 및 API 명세 확인 엔드포인트",
      },
    ],
    "x-changelog": API_CHANGELOG,
    paths: {
      "/api/ad-mode": {
        get: {
          tags: ["System"],
          operationId: "getAdModeConfig",
          summary: "광고 모드 및 광고 유형별 활성 상태 조회 (전체 공개·인메모리 캐시)",
          description:
            "로그인 없이 프론트엔드·안드로이드 앱이 백엔드의 광고 모드 설정(`enabled`, `testMode`, `adTypes`, `effectiveAdTypes`)을 조회합니다. D1 `ad_mode_config`에서 1회 로드 후 워커 인메모리 캐시(5분 TTL)에서 우선 서빙합니다. (`?fresh=true` 시 D1 직접 조회, `/api/ads/config`·`/api/ad-config` 별칭 동일 지원)",
          parameters: [
            {
              name: "fresh",
              in: "query",
              required: false,
              schema: { type: "boolean", default: false },
              description: "true 전달 시 메모리 캐시를 우회해 D1에서 최신 설정 조회",
            },
          ],
          responses: {
            200: {
              description: "광고 모드 설정 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    apiVersion: "1.56.0",
                    source: "memory",
                    enabled: true,
                    testMode: false,
                    adTypes: {
                      banner: true,
                      interstitial: true,
                      rewarded: true,
                      rewarded_interstitial: false,
                      native: true,
                      app_open: false,
                    },
                    effectiveAdTypes: {
                      banner: true,
                      interstitial: true,
                      rewarded: true,
                      rewarded_interstitial: false,
                      native: true,
                      app_open: false,
                    },
                    updatedBy: "admin",
                    updatedAt: "2026-12-25 00:55:00",
                  },
                },
              },
            },
          },
        },
      },
      "/api/app-version": {
        get: {
          tags: ["System"],
          operationId: "getAppVersion",
          summary: "현재 웹앱 버전 및 릴리스 정보 조회 (전체 공개)",
          description:
            "로그인 없이 누구나 현재 활성화된 웹앱 버전(`version`), 제목(`title`), 릴리스 노트(`releaseNotes`), 최소 지원 버전(`minVersion`), 강제 업데이트 여부(`forceUpdate`), 앱 URL(`appUrl`)을 조회할 수 있습니다. `history=true` 쿼리 파라미터 전달 시 최근 버전 변경 이력 목록도 함께 반환합니다. (`/api/version`, `/api/app/version` 별칭 동일 지원)",
          parameters: [
            {
              name: "history",
              in: "query",
              required: false,
              schema: { type: "boolean", default: false },
              description: "true 전달 시 이전 버전 릴리스 히스토리 목록 포함",
            },
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 50, default: 10 },
              description: "히스토리 조회 시 최대 항목 수",
            },
          ],
          responses: {
            200: {
              description: "웹앱 버전 조회 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/AppVersionPublicResponse" },
                  example: {
                    ok: true,
                    apiVersion: "1.42.0",
                    id: 1,
                    version: "1.0.0",
                    title: "365 퀴즈 · 주택 경매 권리분석 웹앱",
                    releaseNotes: "365 퀴즈 및 경매 용어 사전 공식 웹앱 릴리스",
                    minVersion: "1.0.0",
                    forceUpdate: false,
                    appUrl: null,
                    isCurrent: true,
                    createdBy: "system",
                    createdAt: "2026-12-22T05:00:00.000Z",
                    updatedAt: "2026-12-22T05:00:00.000Z",
                  },
                },
              },
            },
          },
        },
      },
      "/health": {
        get: {
          tags: ["System"],
          operationId: "getHealth",
          summary: "서비스 상태 확인",
          description: "API 워커의 정상 동작 여부를 확인합니다.",
          responses: {
            200: {
              description: "서비스 정상 동작",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/HealthResponse" },
                  example: {
                    ok: true,
                    service: "auction-quiz-api",
                  },
                },
              },
            },
          },
        },
      },
      "/api/me": {
        get: {
          tags: ["User"],
          operationId: "getCurrentUser",
          summary: "현재 로그인 사용자(JWT sub), 닉네임 설정 상태 및 관리자 여부 확인",
          description:
            "`Authorization: Bearer <Supabase JWT>` 헤더를 검증·파싱하여 사용자의 `sub`, `email`, `provider`, `isAnonymous`, `nickname`, `needsNickname`, `nicknameStatus`, `isAdmin`을 반환합니다. Supabase 익명 JWT(`is_anonymous: true`)도 정상 수용하며 이 경우 `isAnonymous: true`, `provider: \"anonymous\"`, **`isAdmin: false`(항상 강제)**로 응답합니다. 소셜 로그인 또는 익명 가입 시 `user_metadata.nickname`이 있고 중복되지 않으면 자동 등록(`AUTO_ASSIGNED`)하고, 이미 사용 중이거나 유효하지 않으면 `needsNickname: true`와 `nicknameStatus: 'CONFLICT'`(또는 `'INVALID_SUGGESTION'`)를 반환해 변경을 유도합니다. 닉네임이 없는 가입자도 `needsNickname: true`, `nicknameStatus: 'REQUIRED'`를 반환합니다.\n\n**운영 참고**: 실제 익명 JWT 발급을 사용하려면 Supabase 대시보드(`glbthfxfitadxwimmdat.supabase.co`) → Authentication → Providers → **Anonymous**를 활성화해야 합니다.",
          responses: {
            200: {
              description: "사용자 상태 조회 성공 (비로그인 시 authenticated: false 반환)",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/AuthMeResponse" },
                  example: {
                    ok: true,
                    authenticated: true,
                    sub: "ee449ea3-1621-440e-b9df-05f8a213ef02",
                    userKey: "ee449ea3-1621-440e-b9df-05f8a213ef02",
                    email: "admin@example.com",
                    provider: "google",
                    isAnonymous: false,
                    nickname: "경매고수",
                    displayName: "경매고수",
                    needsNickname: false,
                    nicknameStatus: "SET",
                    autoAssignedNickname: false,
                    suggestedNickname: null,
                    nicknameMessage: null,
                    isAdmin: true,
                    role: "admin",
                  },
                },
              },
            },
            401: {
              description: "전달된 JWT 토큰이 유효하지 않거나 만료됨",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
        delete: {
          tags: ["User"],
          operationId: "deleteCurrentUser",
          summary: "회원 탈퇴 (본인 계정 및 모든 데이터 삭제)",
          description:
            "로그인된 사용자 본인(`Authorization: Bearer <Supabase JWT>`)의 D1 모든 데이터(`submissions`, `user_ranks`, `user_daily_progress`, `favorites`, `question_reactions`, `question_comments`, `user_profiles`, `user_notification_settings`, `user_fcm_tokens`, `fcm_reminder_logs`)를 삭제하고 관련 캐시 및 `questions.is_comment` 플래그를 동기화합니다.\n\nWorkers 시크릿 `SUPABASE_SERVICE_ROLE_KEY`가 설정되어 있으면 Supabase Auth 계정도 함께 삭제됩니다. (별칭: `DELETE /api/auth/me`)\n\n보안상 쿼리/본문의 `userKey`는 무시하고 반드시 JWT의 `sub` 본인 계정만 삭제하며, 관리자 계정(`ADMIN_USER_IDS`)은 탈퇴가 차단됩니다(`403`).",
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: "회원 탈퇴 완료",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    deleted: true,
                    withdrawn: true,
                    userKey: "22222222-2222-4222-8222-222222222222",
                    sub: "22222222-2222-4222-8222-222222222222",
                    deletedCount: 15,
                    deletedByTable: {
                      submissions: 8,
                      user_ranks: 1,
                      user_daily_progress: 2,
                      favorites: 1,
                      question_reactions: 0,
                      question_comments: 1,
                      user_profiles: 1,
                      user_notification_settings: 1,
                      user_fcm_tokens: 0,
                      fcm_reminder_logs: 0,
                    },
                    supabaseAccountDeleted: true,
                    message: "회원 탈퇴가 완료되었습니다. 모든 서비스 데이터와 계정이 삭제되었습니다.",
                  },
                },
              },
            },
            401: {
              description: "인증 토큰 누락, 만료 또는 유효하지 않음",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            403: {
              description: "관리자 계정은 자가 탈퇴 불가",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            500: {
              description: "서버 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/nicknames/check": {
        get: {
          tags: ["User"],
          operationId: "checkNicknameAvailability",
          summary: "닉네임 유효성 및 중복 여부 검사",
          description:
            "회원가입 또는 소셜 로그인 후 닉네임 입력 화면에서 사용할 닉네임의 형식(2~20자, 이메일 형식 제외)과 중복 여부를 검사합니다. 로그인 토큰이 함께 전달된 경우 본인이 현재 사용 중인 닉네임은 `available: true, isMine: true`로 응답합니다.",
          parameters: [
            {
              name: "nickname",
              in: "query",
              required: true,
              description: "중복 검사할 닉네임 (2~20자)",
              schema: { type: "string", example: "경매왕123" },
            },
          ],
          responses: {
            200: {
              description: "닉네임 검사 결과 반환",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    nickname: "경매왕123",
                    normalized: "경매왕123",
                    valid: true,
                    available: true,
                    isMine: false,
                    reason: null,
                    message: "사용 가능한 닉네임입니다.",
                  },
                },
              },
            },
          },
        },
      },
      "/api/profile": {
        get: {
          tags: ["User"],
          operationId: "getUserProfile",
          summary: "로그인 사용자 프로필 및 닉네임 상태 조회",
          description:
            "로그인 사용자(익명 JWT 포함)의 프로필과 닉네임 설정 필요 여부(`needsNickname`, `nicknameStatus`), `provider`, `isAnonymous`를 조회합니다. 기본 닉네임(`user_metadata.nickname`)이 중복되지 않으면 자동 반영됩니다.",
          responses: {
            200: {
              description: "프로필 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    userKey: "ee449ea3-1621-440e-b9df-05f8a213ef02",
                    nickname: null,
                    needsNickname: true,
                    nicknameStatus: "CONFLICT",
                    autoAssignedNickname: false,
                    suggestedNickname: "홍길동",
                    nicknameMessage: "기본 닉네임('홍길동')이 이미 사용 중입니다. 새 닉네임을 입력해 주세요.",
                    email: "user@example.com",
                    provider: "kakao",
                    isAnonymous: false,
                  },
                },
              },
            },
            401: {
              description: "로그인 인증 필요",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/profile/nickname": {
        put: {
          tags: ["User"],
          operationId: "updateUserNickname",
          summary: "닉네임 등록 및 변경 (중복 검사 포함)",
          description:
            "로그인 사용자의 닉네임을 유효성 검증 및 중복 검사 후 저장합니다. 저장 시 랭킹 보드(`user_ranks`)와 작성 댓글(`question_comments`)의 표시 이름도 함께 갱신됩니다. (POST/PATCH 메서드도 동일 지원)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["nickname"],
                  properties: {
                    nickname: {
                      type: "string",
                      minLength: 2,
                      maxLength: 20,
                      description: "등록 또는 변경할 닉네임 (2~20자, @ 불가)",
                      example: "낙찰마스터",
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "닉네임 저장 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    userKey: "ee449ea3-1621-440e-b9df-05f8a213ef02",
                    nickname: "낙찰마스터",
                    needsNickname: false,
                    nicknameStatus: "SET",
                    message: "닉네임이 저장되었습니다.",
                  },
                },
              },
            },
            400: {
              description: "유효하지 않은 닉네임 형식",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "로그인 인증 필요",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            409: {
              description: "이미 다른 사용자가 사용 중인 닉네임",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/cache/meta": {
        get: {
          tags: ["User"],
          operationId: "getPublicCacheMeta",
          summary: "공개 경량 캐시 메타 조회 (D1 읽기 없음, ETag/304 지원)",
          description:
            "프론트엔드 일 1회 자동 동기화 전 변경 여부를 초경량(수백 바이트)으로 확인하는 공개 API입니다. D1을 전혀 읽지 않으며, KV `cache_meta`(isolate 메모리 60초 TTL 캐시)에서 `version`, `serverUpdatedAt`, `questionsServerUpdatedAt`, `glossaryServerUpdatedAt`, `lastDeletedAt`, `questionsCount`, `glossaryCount`, `etag`를 반환합니다. 변경이 없으면 `GET /api/questions/bundle` 전체 다운로드를 건너뛰세요. `If-None-Match` 헤더가 일치하면 본문 없이 `304 Not Modified`를 반환합니다.",
          parameters: [
            {
              name: "If-None-Match",
              in: "header",
              required: false,
              description: "이전 응답에서 받은 ETag 값. 일치하면 304 Not Modified 반환",
              schema: { type: "string", example: "\"a1b2c3d4e5f60718\"" },
            },
          ],
          responses: {
            200: {
              description: "캐시 메타 조회 성공 (ETag, Cache-Control: public, max-age=30, stale-while-revalidate=60 포함)",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    kvBound: true,
                    synced: true,
                    version: "v_1766576400000",
                    serverUpdatedAt: "2026-12-24T09:00:00.000Z",
                    questionsServerUpdatedAt: "2026-12-24T09:00:00.000Z",
                    glossaryServerUpdatedAt: "2026-12-24T08:45:00.000Z",
                    lastDeletedAt: "2026-12-24T08:55:00.000Z",
                    questionsCount: 2000,
                    glossaryCount: 350,
                    updatedAt: "2026-12-24T09:00:00.000Z",
                    etag: "\"a1b2c3d4e5f60718\"",
                  },
                },
              },
            },
            304: { description: "Not Modified — 변경 사항 없음 (본문 없음, ETag 헤더 유지)" },
            500: { description: "캐시 메타 조회 오류" },
          },
        },
      },
      "/api/questions/bundle": {
        get: {
          tags: ["User"],
          operationId: "getPublicQuestionsBundle",
          summary: "경량 공용 퀴즈 문제 번들 조회 (사용자 제출 필드 제외, 증분 동기화 및 ETag/304 지원)",
          description:
            "프론트엔드 로컬 캐싱(IndexedDB/localStorage)에 최적화된 공개 공용 번들 API입니다. 사용자별 제출 필드(`isSubmitted`, `selectedOption`, `selectedOptionIndex`, `submittedAt`, `submissionIsCorrect`)를 모두 제외하고 사용자 관련 D1 테이블을 전혀 조회하지 않습니다.\n\n**권장 동기화 흐름**:\n1. 먼저 `GET /api/cache/meta`로 `serverUpdatedAt`/`version`을 확인합니다.\n2. 변경이 없으면 다운로드 자체를 건너뜁니다.\n3. 변경이 있고 로컬 캐시가 있다면 `?sinceUpdatedAt=<이전 serverUpdatedAt>`로 변경된 문항 + `deletedIds`만 수 KB로 받아 병합(upsert/delete)하세요.\n4. 최초 적재이거나 전체 갱신이 필요하면 `If-None-Match` 헤더와 함께 호출해 변경 없을 시 `304 Not Modified`를 받으세요. (`Access-Control-Expose-Headers: ETag` 지원)",
          parameters: [
            {
              name: "category",
              in: "query",
              required: false,
              description: "문제 분류 필터: all(전체, 기본값), essential(필수 문제), anyone(누구나 문제)",
              schema: {
                type: "string",
                enum: ["all", "essential", "anyone"],
                default: "all",
              },
            },
            {
              name: "sinceUpdatedAt",
              in: "query",
              required: false,
              description: "증분 동기화 기준 시각(ISO-8601, 예: 2026-12-24T00:00:00Z). 전달 시 해당 시각 이후 변경·추가된 문항과 삭제된 ID(`deletedIds`)만 반환합니다. 별칭: `since`, `modifiedAfter`",
              schema: { type: "string", format: "date-time", example: "2026-12-24T00:00:00.000Z" },
            },
            {
              name: "If-None-Match",
              in: "header",
              required: false,
              description: "전체 번들 조회 시 이전 응답 ETag 값. KV `cache_meta` 기준으로 일치하면 대용량 번들을 읽지 않고 즉시 `304 Not Modified` 반환",
              schema: { type: "string", example: "\"a1b2c3d4e5f60718\"" },
            },
          ],
          responses: {
            200: {
              description: "공용 번들 또는 증분 델타 조회 성공 (`ETag`, `Cache-Control` 포함)",
              content: {
                "application/json": {
                  examples: {
                    fullBundle: {
                      summary: "전체 공용 번들 응답",
                      value: {
                        ok: true,
                        dataSource: "kv",
                        version: "v_1766576400000",
                        serverUpdatedAt: "2026-12-24T09:00:00.000Z",
                        category: "all",
                        incremental: false,
                        total: 2000,
                        count: 2000,
                        deletedIds: [],
                        questions: [
                          {
                            id: "q_1",
                            no: 1,
                            category: "essential",
                            categoryLabel: "필수 문제",
                            authorKey: "admin",
                            level: "하",
                            topic: "말소기준권리",
                            q: "문제 본문",
                            options: ["보기 1", "보기 2", "보기 3", "보기 4"],
                            answer: 0,
                            explain: "해설",
                            studyInfo: "핵심 학습 정보",
                            updatedAt: "2026-12-24 09:00:00",
                            feedback: { likes: 3, dislikes: 0 },
                            favoriteCount: 5,
                          },
                        ],
                      },
                    },
                    incrementalDelta: {
                      summary: "sinceUpdatedAt 증분 응답 (변경분 + deletedIds)",
                      value: {
                        ok: true,
                        dataSource: "kv",
                        version: "q_1766576500000",
                        serverUpdatedAt: "2026-12-24T09:01:40.000Z",
                        sinceUpdatedAt: "2026-12-24T09:00:00.000Z",
                        category: "all",
                        incremental: true,
                        noChanges: false,
                        total: 2000,
                        count: 1,
                        deletedIds: ["q_99"],
                        questions: [],
                      },
                    },
                    noChanges: {
                      summary: "sinceUpdatedAt 이후 변경 없음 (대용량 KV 읽기 생략)",
                      value: {
                        ok: true,
                        dataSource: "kv",
                        version: "v_1766576400000",
                        serverUpdatedAt: "2026-12-24T09:00:00.000Z",
                        sinceUpdatedAt: "2026-12-24T09:00:00.000Z",
                        category: "all",
                        incremental: true,
                        noChanges: true,
                        total: 2000,
                        count: 0,
                        deletedIds: [],
                        questions: [],
                      },
                    },
                  },
                },
              },
            },
            304: { description: "Not Modified — ETag 일치 (본문 없음, D1/대용량 KV 읽기 0건)" },
            400: { description: "유효하지 않은 category 또는 sinceUpdatedAt 파라미터" },
            500: { description: "조회 오류" },
          },
        },
      },
      "/api/db/questions": {
        get: {
          tags: ["User"],
          operationId: "getQuizQuestionsFromDb",
          summary: "퀴즈 문제은행 조회 (KV 캐시 우선 + D1 fallback, ETag/304 및 증분 동기화 지원)",
          description:
            "KV 번들 캐시(`questions_bundle`, 60초 워커 인메모리 캐시 포함) 또는 Cloudflare D1 `questions` 테이블에서 문제를 조회합니다. `?category=all|essential|anyone`, `?search`, `?topic`, `?level`, `?authorKey`, `?sort`, `?includeStats=true`, `?sinceUpdatedAt=...` 등 모든 조회 조건을 KV 번들에서 우선 처리하므로 **D1 `questions` 테이블 읽기가 발생하지 않습니다**(`includeStats=true`일 때만 `submissions` 집계만 D1 조회, D1 원본 강제 조회 필요 시 `?fresh=true`). 비인증 표준 조회 시에는 `ETag`와 `Cache-Control` 헤더가 내려가며, `If-None-Match`가 일치하면 `304 Not Modified`를 반환합니다.",
          parameters: [
            {
              name: "category",
              in: "query",
              required: false,
              description: "문제 분류 필터: all(전체), essential(필수 문제 - 검증된 기본 문제), anyone(누구나 문제 - 사용자 등록 문제)",
              schema: {
                type: "string",
                enum: ["all", "essential", "anyone"],
                default: "all",
                example: "essential",
              },
            },
            {
              name: "sinceUpdatedAt",
              in: "query",
              required: false,
              description: "증분 동기화 기준 시각(ISO-8601). 전달 시 변경·추가 문항과 삭제 ID(`deletedIds`)만 반환합니다. 별칭: `since`, `modifiedAfter`",
              schema: { type: "string", format: "date-time", example: "2026-12-24T00:00:00.000Z" },
            },
            {
              name: "If-None-Match",
              in: "header",
              required: false,
              description: "비인증 표준 조회 시 이전 응답 ETag 값. 일치하면 `304 Not Modified` 반환",
              schema: { type: "string", example: "\"a1b2c3d4e5f60718\"" },
            },
            {
              name: "search",
              in: "query",
              required: false,
              description: "통합 검색어 (id, 번호, 문제 본문, 주제, 보기, 해설, 작성자 부분 일치 검색). q 또는 keyword 별칭 지원",
              schema: { type: "string", example: "말소기준" },
            },
            {
              name: "topic",
              in: "query",
              required: false,
              description: "주제 부분 일치 필터",
              schema: { type: "string", example: "권리분석" },
            },
            {
              name: "level",
              in: "query",
              required: false,
              description: "난이도 필터 (예: 초급, 중, 상)",
              schema: { type: "string", example: "중" },
            },
            {
              name: "authorKey",
              in: "query",
              required: false,
              description: "작성자 키 필터 (예: admin, ai-auto-scheduler)",
              schema: { type: "string", example: "admin" },
            },
            {
              name: "sort",
              in: "query",
              required: false,
              description: "정렬 방식: no_asc(기본), no_desc, newest, difficulty_asc(쉬운순), difficulty_desc(어려운순)",
              schema: { type: "string", enum: ["no_asc", "no_desc", "newest", "difficulty_asc", "difficulty_desc"], default: "no_asc" },
            },
            {
              name: "matchRank",
              in: "query",
              required: false,
              description: "랭크·점수 기반 맞춤형 난이도 자동 배분 사용 여부. day 조회 시 인증 토큰/userKey가 있으면 기본 자동 적용되며 false로 비활성화할 수 있습니다.",
              schema: { type: "boolean" },
            },
            {
              name: "tier",
              in: "query",
              required: false,
              description: "특정 권리 티어 난이도 비율로 직접 출제(미리보기/테스트용)",
              schema: { type: "string", enum: ["lv1", "lv2", "lv3", "lv4", "lv5", "lv6", "lv7", "lv8", "lv9", "lv10", "lv11", "lv12", "lv13", "lv14", "lv15", "lv16", "lv17", "lv18", "lv19", "lv20", "lv21", "lv22", "lv23"] },
            },
            {
              name: "userKey",
              in: "query",
              required: false,
              description: "비로그인 사용자의 현재 랭크·점수를 조회해 난이도를 맞출 때 사용 (Bearer JWT 전달 시 토큰 sub 우선 사용)",
              schema: { type: "string" },
            },
            {
              name: "startDay",
              in: "query",
              required: false,
              description: "365일 순환 사이클의 기준 시작 일차 (1~365, 선택). 생략 시 사용자별 최초 접속 KST 일차를 사용하며, startDay가 1일차(쉬움)이고 직전 날(startDay-1)이 365일차(가장 어려움)가 됩니다.",
              schema: { type: "integer", minimum: 1, maximum: 365, example: 354 },
            },
            {
              name: "day",
              in: "query",
              required: false,
              description: "조회할 연중 일차 (1~365). limit(기본값 5) 단위로 겹치지 않게 순환 슬라이싱합니다 (예: day=1은 1~5번, day=2는 6~10번).",
              schema: {
                type: "integer",
                minimum: 1,
                maximum: 365,
                example: 1,
              },
            },
            {
              name: "limit",
              in: "query",
              required: false,
              description: "반환할 문항 수 (1 이상). day와 함께 사용하거나 단독으로 사용할 수 있습니다.",
              schema: {
                type: "integer",
                minimum: 1,
                maximum: 60,
                default: 5,
                example: 5,
              },
            },
            {
              name: "includeStats",
              in: "query",
              required: false,
              description: "true 전달 시 각 문항의 보기별 답변 선택 카운트·정답률(stats)과 전체 summary를 함께 반환합니다.",
              schema: {
                type: "boolean",
                default: false,
                example: true,
              },
            },
            {
              name: "source",
              in: "query",
              required: false,
              description: "includeStats=true 일 때 통계를 필터링할 제출 출처 (all, web, android)",
              schema: {
                type: "string",
                enum: ["all", "web", "android"],
                default: "all",
                example: "all",
              },
            },
            {
              name: "autoStudyInfo",
              in: "query",
              required: false,
              description: "day 또는 limit 지정(또는 10문항 이하) 조회 시 studyInfo가 비어 있는 문항에 대해 AI로 학습 정보를 즉시 생성·저장해 함께 반환할지 여부 (기본값 true)",
              schema: {
                type: "boolean",
                default: true,
                example: true,
              },
            },
          ],
          responses: {
            200: {
              description: "D1 DB 문제은행 조회 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/QuestionsResponse" },
                  example: {
                    ok: true,
                    dataSource: "db",
                    title: "365 퀴즈 주택 경매 권리분석 문제은행",
                    mode: "365-day-cyclic-bank",
                    total: 60,
                    day: 1,
                    limit: 5,
                    questions: [
                      {
                        id: "q_1",
                        no: 1,
                        category: "essential",
                        categoryLabel: "필수 문제",
                        authorKey: "admin",
                        level: "하",
                        topic: "소유자 점유 · 말소기준권리",
                        q: "소유자 겸 채무자가 직접 거주 중인 주택 등기부 을구에 2022.04.12 근저당권, 갑구에 2023.09.01 임의경매개시결정 기입등기가 있다. 말소기준권리는?",
                        options: [
                          "2022.04.12 근저당권",
                          "2023.09.01 임의경매개시결정",
                          "소유자 전입일",
                          "말소기준권리 없음",
                        ],
                        answer: 0,
                        explain:
                          "저당권·근저당권·압류·가압류·담보가등기·경매개시결정 중 가장 빠른 2022.04.12 근저당권이 말소기준권리입니다.",
                        isSubmitted: true,
                        selectedOption: "2022.04.12 근저당권",
                        selectedOptionIndex: 0,
                        submittedAt: "2026-12-20 12:30:00",
                        submissionIsCorrect: true,
                      },
                    ],
                  },
                },
              },
            },
            304: {
              description: "Not Modified — 비인증 표준 조회 시 If-None-Match ETag 일치 (본문 없음)",
            },
            400: {
              description: "유효하지 않은 day, limit 또는 sinceUpdatedAt 쿼리 파라미터",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            500: {
              description: "D1 바인딩 누락 또는 DB 조회 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/questions/{id}": {
        get: {
          tags: ["User"],
          operationId: "getQuestionById",
          summary: "단건 문제 조회 (푸시 알림 딥링크 진입 최적화)",
          description:
            "문항 ID(`q_1` 등)로 D1 `questions` 테이블에서 단일 문항을 즉시 조회합니다. 선택 인증(`Authorization: Bearer <Supabase JWT>` 또는 `?userKey=...`)이 전달되면 해당 사용자의 최근 제출 상태(`isSubmitted`, `selectedOption`, `selectedOptionIndex`, `submissionIsCorrect`)도 함께 첨부해 반환합니다. (`/api/db/questions/{id}` 별칭 동일 지원)",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string", example: "q_1" },
              description: "문항 ID",
            },
            {
              name: "userKey",
              in: "query",
              required: false,
              schema: { type: "string" },
              description: "선택적 사용자 식별 키 (전달 시 해당 사용자의 제출 여부 포함)",
            },
          ],
          responses: {
            200: {
              description: "단건 문항 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    dataSource: "db",
                    question: {
                      id: "q_1",
                      no: 1,
                      category: "essential",
                      categoryLabel: "필수 문제",
                      level: "하",
                      topic: "말소기준권리",
                      q: "문제 본문",
                      options: ["보기 1", "보기 2", "보기 3", "보기 4"],
                      answer: 0,
                      explain: "해설",
                      studyInfo: "핵심 요약",
                    },
                  },
                },
              },
            },
            404: {
              description: "해당 ID의 문제를 찾을 수 없음",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
      },
      "/api/submissions": {
        get: {
          tags: ["User"],
          operationId: "getUserSubmissions",
          summary: "내 제출 이력 조회 (일차·카테고리·오답 필터)",
          description:
            "로그인된 사용자 본인(`Authorization: Bearer <Supabase JWT>`)의 제출 이력을 `submissions` 테이블의 복합 인덱스로 단일 조회해 반환합니다. (`questions` 조인 없음, `(day, questionId)` 기준 최신 제출 1건씩 반환)\n\n`selectedOptionIndex`는 메모리/KV `questions_bundle`에서 우선 매핑하며, 누락된 문항이 있을 때만 D1 `questions`에서 해당 ID만 조회합니다.",
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: "day",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 365 },
              description: "특정 일차(1~365)만 필터링",
            },
            {
              name: "category",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["essential", "practice", "anyone", "all"] },
              description: "카테고리 필터 (essential: 일일 문제, practice: 연습 문제, anyone: 누구나 문제, all)",
            },
            {
              name: "onlyWrong",
              in: "query",
              required: false,
              schema: { type: "boolean", default: false },
              description: "true일 경우 오답(isCorrect: false)인 최신 제출만 반환",
            },
          ],
          responses: {
            200: {
              description: "제출 이력 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    submissions: [
                      {
                        questionId: "q_1",
                        day: 1,
                        category: "essential",
                        selectedOptionIndex: 0,
                        isCorrect: true,
                        submittedAt: "2026-12-20 12:30:00",
                      },
                    ],
                  },
                },
              },
            },
            400: { description: "잘못된 쿼리 파라미터 (day 범위 또는 category 값 오류)" },
            401: { description: "인증 토큰 누락, 만료 또는 유효하지 않음" },
            500: { description: "서버 오류" },
          },
        },
        delete: {
          tags: ["User"],
          operationId: "clearWrongSubmissionQuestions",
          summary: "선택한 문항의 오답 기록 삭제",
          description:
            "오답노트에서 사용자가 선택한 문항들의 오답 기록만 삭제합니다. 전체 오답 기록을 일괄 초기화하는 동작이 아니며, 각 문항은 개별 선택/삭제할 수 있습니다.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["questionIds"],
                  properties: {
                    questionIds: {
                      type: "array",
                      items: { type: "string" },
                      description: "오답노트에서 선택한 문항 ID 목록",
                    },
                    userKey: { type: "string", description: "비로그인 사용자 식별 키" },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "선택한 문항의 오답 기록 삭제 성공",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      ok: { type: "boolean" },
                      deletedCount: { type: "integer" },
                      questionIds: { type: "array", items: { type: "string" } },
                    },
                  },
                },
              },
            },
            400: { description: "요청 본문 또는 문항 ID 목록 오류" },
            401: { description: "인증 오류" },
          },
        },
      },
      "/api/quiz/days/progress": {
        get: {
          tags: ["User"],
          operationId: "getQuizDaysProgress",
          summary: "일차별 퀴즈 풀이 진행도 조회 (푼 날 / 완료 / 정답률)",
          description:
            "사용자의 일차(1~365)별 퀴즈 풀이 진행도를 한 번의 요청으로 조회합니다. `Authorization: Bearer <Supabase JWT>` 또는 `?userKey=...` 선택 인증을 지원하며, `submissions` 테이블의 `(user_key, category, quiz_day)` 복합 인덱스를 단일 조회로 집계해 `solvedDays` 배열과 일차별 상세 통계(`answeredCount`, `correctCount`, `totalCount`, `completed`, `scoreRate`)를 반환합니다. (`/api/submissions/days` 별칭 동일 지원)",
          parameters: [
            {
              name: "userKey",
              in: "query",
              required: false,
              schema: { type: "string" },
              description: "비로그인 사용자 식별 키 (Authorization Bearer JWT가 없을 때 필수)",
            },
            {
              name: "category",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["essential", "practice", "anyone", "all"], default: "essential" },
              description: "집계 대상 문제 분류 (기본값: essential — 일일 문제)",
            },
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 50, default: 5 },
              description: "일차당 기준 문항 수 (기본값: 5)",
            },
          ],
          responses: {
            200: {
              description: "일차별 풀이 진행도 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    userKey: "guest_demo_user",
                    category: "essential",
                    categoryLabel: "필수 문제",
                    totalQuestionsPerDay: 5,
                    solvedDays: [1, 2, 5],
                    completedDays: [1, 2],
                    solvedDayCount: 3,
                    completedDayCount: 2,
                    days: {
                      1: { answeredCount: 5, correctCount: 4, totalCount: 5, completed: true, scoreRate: 80 },
                      2: { answeredCount: 5, correctCount: 5, totalCount: 5, completed: true, scoreRate: 100 },
                      5: { answeredCount: 2, correctCount: 2, totalCount: 5, completed: false, scoreRate: 100 },
                    },
                  },
                },
              },
            },
            400: {
              description: "userKey 누락 또는 잘못된 파라미터",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            401: {
              description: "유효하지 않은 인증 토큰",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
      },
      "/api/submissions/days": {
        get: {
          tags: ["User"],
          operationId: "getSubmissionDaysProgressAlias",
          summary: "일차별 퀴즈 풀이 진행도 조회 (`/api/quiz/days/progress` 별칭)",
          description: "`GET /api/quiz/days/progress` 와 완전히 동일하게 동작하는 별칭 엔드포인트입니다.",
          parameters: [
            {
              name: "userKey",
              in: "query",
              required: false,
              schema: { type: "string" },
            },
            {
              name: "category",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["essential", "practice", "anyone", "all"], default: "essential" },
            },
          ],
          responses: {
            200: { description: "일차별 풀이 진행도 조회 성공" },
            400: { description: "요청 파라미터 오류" },
            401: { description: "인증 오류" },
          },
        },
      },
      "/api/submissions/reset": {
        post: {
          tags: ["User"],
          operationId: "resetOwnSubmissions",
          summary: "다시 풀기를 위한 본인 제출 답안 초기화",
          description:
            "사용자가 화면에서 '다시 풀기'를 선택했을 때 본인이 제출했던 답안 기록(`submissions`)을 초기화합니다. `day`(1~365)를 지정하면 해당 일차의 제출 기록 전체(선택적으로 `category` 지정 시 해당 분류만)를, `questionIds`를 지정하면 해당 문항들의 제출 기록(정답·오답 모두)을 삭제하며, 둘 다 전달하면 해당 일차의 지정 문항만 삭제합니다. 랭크·점수·댓글·즐겨찾기 데이터는 유지됩니다. `DELETE` 메서드 및 쿼리 파라미터(`?day=1&category=essential&questionIds=q_1,q_2`)도 동일하게 지원합니다.",
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    day: {
                      type: "integer",
                      minimum: 1,
                      maximum: 365,
                      description: "초기화할 퀴즈 일차 (별칭: quizDay, quiz_day)",
                      example: 1,
                    },
                    category: {
                      type: "string",
                      enum: ["essential", "practice", "anyone", "all"],
                      description: "선택적 문제 분류 필터 (day 지정 시 해당 분류만 초기화)",
                      example: "essential",
                    },
                    questionIds: {
                      type: "array",
                      items: { type: "string" },
                      maxItems: 200,
                      description: "초기화할 문항 ID 목록 (최대 200개, 단건 questionId 별칭 지원)",
                      example: ["q_1", "q_2"],
                    },
                    userKey: {
                      type: "string",
                      description: "비로그인 사용자 식별 키 (Bearer JWT 전달 시 토큰 sub 우선 사용, 타인 기록 삭제 불가)",
                    },
                  },
                },
                examples: {
                  resetByDay: {
                    summary: "특정 일차 전체 다시 풀기",
                    value: { day: 1 },
                  },
                  resetByQuestions: {
                    summary: "특정 문항만 다시 풀기",
                    value: { day: 1, questionIds: ["q_1", "q_2"] },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "본인 제출 답안 초기화 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    reset: true,
                    userKey: "ee449ea3-1621-440e-b9df-05f8a213ef02",
                    day: 1,
                    deletedCount: 5,
                    questionIds: ["q_1", "q_2", "q_3", "q_4", "q_5"],
                    message: "제출한 답안이 초기화되었습니다. 문제를 다시 풀 수 있습니다.",
                  },
                },
              },
            },
            400: {
              description: "day/questionIds 모두 누락되었거나 유효하지 않은 파라미터",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            401: {
              description: "유효하지 않은 인증 토큰",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
        delete: {
          tags: ["User"],
          operationId: "deleteResetOwnSubmissions",
          summary: "다시 풀기를 위한 본인 제출 답안 초기화 (POST와 동일)",
          description: "`POST /api/submissions/reset` 와 동일하게 동작합니다. 요청 본문 또는 쿼리 파라미터(`?day=1&questionIds=q_1,q_2`)로 전달할 수 있습니다.",
          responses: {
            200: { description: "본인 제출 답안 초기화 성공" },
            400: { description: "요청 파라미터 오류" },
            401: { description: "인증 오류" },
          },
        },
      },
      "/api/submissions/{questionId}": {
        delete: {
          tags: ["User"],
          operationId: "clearOneWrongSubmissionQuestion",
          summary: "한 문항의 오답 기록 삭제",
          parameters: [
            {
              name: "questionId",
              in: "path",
              required: true,
              schema: { type: "string" },
            },
          ],
          responses: {
            200: {
              description: "해당 문항의 오답 기록 삭제 성공",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      ok: { type: "boolean" },
                      deletedCount: { type: "integer" },
                      questionIds: { type: "array", items: { type: "string" } },
                    },
                  },
                },
              },
            },
            400: { description: "문항 ID 누락 또는 오류" },
            401: { description: "인증 오류" },
          },
        },
      },
      "/api/submit": {
        post: {
          tags: ["User"],
          operationId: "submitQuizAnswer",
          summary: "퀴즈 답안 제출 저장 및 서버 채점·티어 점수 적립",
          description:
            "사용자의 퀴즈 선택 결과를 서버에서 실제 문항 정답과 대조해 채점한 뒤 Cloudflare D1 `submissions` 테이블에 기록합니다(클라이언트 전달 `isCorrect`는 무시). `mode`(`normal` | `retry` | `review`) 또는 `isRetry`/`isReview`를 지원하며, 이미 푼 문항을 재제출(초기화 후 재풀이 포함)하면 백엔드에서 자동으로 다시풀기(`0점`)로 판정해 점수 어뷰징을 차단합니다. 복습(`review`)은 이전 풀이 이력이 있는 문항을 맞혔을 때만 1/10 점수(`2점`, KST 문항당 1일 1회·일일 최대 20회)가 적립됩니다. 비인증(`userKey` 기반) 요청 시 선택 필드 `nickname`을 전달하면 `user_ranks.display_name`이 비어 있을 때만 폴백 표시 이름으로 저장합니다.",
          requestBody: {
            required: true,
            description:
              "camelCase(`userKey`, `questionId`, `selectedOption`, `selectedIndex`, `mode`, `isRetry`, `isReview`, `nickname`) 또는 snake_case(`user_key`, `question_id`, `selected_option`, `selected_index`, `solve_mode`, `is_retry`, `is_review`) 형식을 지원합니다.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SubmitRequest" },
                examples: {
                  webClient: {
                    summary: "웹 클라이언트 제출 예시",
                    value: {
                      userKey: "web-user-1024",
                      questionId: "q_1",
                      selectedIndex: 0,
                      selectedOption: "선순위 임차인",
                      mode: "normal",
                      source: "web",
                    },
                  },
                  reviewClient: {
                    summary: "복습 제출 예시 (정답 시 2점 적립)",
                    value: {
                      userKey: "web-user-1024",
                      questionId: "q_1",
                      selectedIndex: 0,
                      mode: "review",
                      source: "web",
                    },
                  },
                  androidSnakeCase: {
                    summary: "안드로이드(snake_case) 다시풀기 예시 (0점)",
                    value: {
                      user_key: "android-device-abc",
                      question_id: "q_5",
                      selected_option: "1",
                      mode: "retry",
                      source: "android",
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "제출 저장 및 서버 채점 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/SubmitSuccessResponse" },
                  example: {
                    ok: true,
                    id: 1,
                    userKey: "web-user-1024",
                    questionId: "q_1",
                    selectedIndex: 0,
                    correctIndex: 0,
                    isCorrect: true,
                    solveMode: "normal",
                  },
                },
              },
            },
            400: {
              description: "필수 파라미터 누락",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                  example: {
                    ok: false,
                    error: "userKey, questionId, selectedOption 값이 필요합니다.",
                  },
                },
              },
            },
            500: {
              description: "D1 바인딩 누락 또는 서버 내부 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                  example: {
                    ok: false,
                    error: "요청 처리 중 오류가 발생했습니다.",
                    detail: "Unexpected end of JSON input",
                  },
                },
              },
            },
          },
        },
      },
      "/api/grade": {
        post: {
          tags: ["User"],
          operationId: "gradeQuizSet",
          summary: "퀴즈 세트 일괄 채점 및 답안 저장",
          description:
            "프론트엔드에서 퀴즈 세트를 제출할 때 한 번에 호출하는 일괄 채점 API입니다. 선택 인증(`Authorization: Bearer <Supabase JWT>` — 익명 JWT 포함 — 또는 비로그인 시 `userKey`)을 지원하며, 실제 정답(`answer`)과 대조해 서버에서 채점 결과를 반환하고 `submissions` 테이블에 각 문항 기록을 한 번에 저장합니다. `mode`(`normal` | `retry` | `review`) 또는 `isRetry`/`isReview`를 지원하며, 이미 푼 문항 재제출(초기화 후 재풀이 포함)·요청 내 중복 문항은 다시풀기(`0점`)로 처리됩니다. 복습(`review`)은 기존 풀이 문항 정답 시에만 `2점`(정상 점수의 1/10, 문항당 KST 1일 1회·일일 최대 20회)을 부여합니다.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["answers"],
                  properties: {
                    userKey: {
                      type: "string",
                      description: "비로그인 사용자 식별 키 (JWT 전달 시 sub 자동 사용)",
                      example: "web-user-1024",
                    },
                    nickname: {
                      type: "string",
                      description: "비인증 폴백용 표시 이름 (선택, 최대 20자, 별칭: nickName). user_ranks.display_name이 비어 있을 때만 저장됨",
                      example: "학습자1024",
                    },
                    day: {
                      type: "integer",
                      description: "일차 정보 (선택)",
                      example: 1,
                    },
                    category: {
                      type: "string",
                      description: "카테고리 정보 (선택)",
                      example: "essential",
                    },
                    mode: {
                      type: "string",
                      enum: ["normal", "retry", "review"],
                      default: "normal",
                      description: "풀이 모드 (normal: 일반 첫 풀이, retry: 다시풀기 0점, review: 복습 정답 시 1/10 점수=2점). 별칭: solveMode, attemptMode, isRetry, isReview",
                      example: "normal",
                    },
                    isRetry: {
                      type: "boolean",
                      default: false,
                      description: "다시풀기 여부 (true 시 mode='retry'와 동일하게 0점 처리)",
                    },
                    isReview: {
                      type: "boolean",
                      default: false,
                      description: "복습 여부 (true 시 mode='review'와 동일하게 검증된 기존 풀이 문항 정답에만 2점 적립)",
                    },
                    source: {
                      type: "string",
                      enum: ["web", "android"],
                      default: "android",
                      example: "web",
                    },
                    answers: {
                      type: "array",
                      description: "채점할 답안 배열",
                      items: {
                        type: "object",
                        required: ["questionId"],
                        properties: {
                          questionId: { type: "string", example: "q_1" },
                          selectedIndex: { type: ["integer", "null"], example: 0 },
                          selectedOption: { type: "string", example: "선택한 보기 텍스트" },
                        },
                      },
                    },
                  },
                },
                example: {
                  userKey: "web-user-1024",
                  day: 1,
                  category: "essential",
                  mode: "normal",
                  source: "web",
                  answers: [
                    { questionId: "q_1", selectedIndex: 0, selectedOption: "선택한 보기 텍스트" },
                  ],
                },
              },
            },
          },
          responses: {
            200: {
              description: "일괄 채점 및 저장 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    userKey: "web-user-1024",
                    solveMode: "normal",
                    total: 5,
                    answeredCount: 5,
                    correctCount: 4,
                    wrongCount: 1,
                    scoreRate: 80,
                    results: [
                      { questionId: "q_1", selectedIndex: 0, correctIndex: 0, isCorrect: true },
                    ],
                  },
                },
              },
            },
            400: {
              description: "필수 필드 누락 또는 유효하지 않은 답안 인덱스",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "유효하지 않은 인증 토큰",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            404: {
              description: "존재하지 않는 문항 ID 포함",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/questions/{id}/comments": {
        get: {
          tags: ["User"],
          operationId: "getQuestionComments",
          summary: "특정 문항의 질문·의견 및 답변(대댓글) 목록 조회",
          description:
            "특정 문항(`id`)에 등록된 사용자들의 질문 및 의견 목록을 계층 구조(`replies` 배열 포함)로 조회합니다.",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              description: "문항 ID (예: q_1)",
              schema: {
                type: "string",
                example: "q_1",
              },
            },
          ],
          responses: {
            200: {
              description: "질문·의견 목록 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    questionId: "q_1",
                    comments: [
                      {
                        id: 1,
                        questionId: "q_1",
                        userKey: "ee449ea3-1621-440e-b9df-05f8a213ef02",
                        authorName: "admin@example.com",
                        content: "이 문제 해설 중 말소기준권리 설명이 이해가 잘 안 됩니다.",
                        parentId: null,
                        createdAt: "2026-12-20 04:00:00",
                        replies: [
                          {
                            id: 2,
                            questionId: "q_1",
                            userKey: "admin-sub",
                            authorName: "관리자",
                            content: "근저당권 설정 일자를 기준으로 가장 빠른 권리가 말소기준이 됩니다.",
                            parentId: 1,
                            createdAt: "2026-12-20 04:10:00",
                            replies: [],
                          },
                        ],
                      },
                    ],
                  },
                },
              },
            },
            404: {
              description: "해당 문항을 찾을 수 없음",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
        post: {
          tags: ["User"],
          operationId: "createQuestionComment",
          summary: "문항별 질문·의견 또는 답변 등록",
          description:
            "특정 문항에 새로운 질문·의견을 등록하거나, 기존 의견에 대한 답변(대댓글, `parentId` 지정)을 등록합니다. (`Authorization: Bearer <Supabase JWT>` 인증 필수 — **익명 Supabase JWT 포함 허용**, 비로그인 요청 시 401 반환). 작성 시 랭크 점수(+10점, 하루 최대 5회)가 자동 적립되며 응답에 `rank` 요약이 포함됩니다. 또한 `parentId`가 있고 본인 댓글이 아닌 경우, 원댓글 작성자의 `comment` 알림 동의 및 활성 FCM 토큰을 확인해 FCM HTTP v1 1:1 답변 알림 푸시를 비동기로 발송합니다.",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              description: "문항 ID (예: q_1)",
              schema: {
                type: "string",
                example: "q_1",
              },
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["content"],
                  properties: {
                    content: {
                      type: "string",
                      description: "질문, 의견 또는 답변 내용",
                      example: "이 부분 관련해서 추가 설명 부탁드립니다.",
                    },
                    parentId: {
                      type: ["integer", "null"],
                      description: "상위 댓글 ID (대댓글인 경우 지정, 최상위 질문이면 생략 또는 null)",
                      example: null,
                    },
                    authorName: {
                      type: "string",
                      description: "작성자 표시 이름 (선택, 미지정 시 토큰의 email 또는 sub 사용)",
                      example: "홍길동",
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: "질문·의견 등록 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    isComment: true,
                    comment: {
                      id: 3,
                      questionId: "q_1",
                      userKey: "user-1024",
                      authorName: "홍길동",
                      content: "이 부분 관련해서 추가 설명 부탁드립니다.",
                      parentId: null,
                      createdAt: "2026-12-20 04:20:00",
                    },
                  },
                },
              },
            },
            400: {
              description: "content 또는 필수 값 누락",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "로그인 인증 토큰 누락 또는 유효하지 않은 토큰",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            404: {
              description: "문항 또는 상위 부모 댓글이 존재하지 않음",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/comments/{id}": {
        delete: {
          tags: ["User"],
          operationId: "deleteQuestionComment",
          summary: "질문·의견 또는 답변 삭제",
          description:
            "작성자 본인 또는 관리자 권한으로 특정 질문/의견(또는 답변)을 삭제합니다. 하위 답변들도 함께 삭제되며, 삭제 후 해당 문항(`questionId`)의 남은 의견 유무(`isComment`)를 동기화하고 인메모리 캐시를 무효화합니다. (`Authorization: Bearer <Supabase JWT>` 필요)",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              description: "삭제할 댓글 ID",
              schema: {
                type: "integer",
                example: 3,
              },
            },
          ],
          responses: {
            200: {
              description: "댓글 삭제 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    deleted: true,
                    id: 3,
                    questionId: "q_1",
                    isComment: false,
                  },
                },
              },
            },
            401: {
              description: "로그인 인증 필요",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            403: {
              description: "삭제 권한 없음 (본인 글이 아님)",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            404: {
              description: "댓글을 찾을 수 없음",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/fcm/topics": {
        get: {
          tags: ["User"],
          operationId: "getFcmTopics",
          summary: "FCM 메시지 토픽 코드 목록 조회",
          description:
            "프론트엔드 알림 동의·구독 설정 화면과 백엔드 발송 로직이 공통으로 참조하는 FCM 메시지 토픽 코드 명세를 조회합니다. 현재 등록된 기본 토픽은 `comment`(의견·답변 알림), `today_question`(오늘의 문제 알림)이며, FCM 토픽 규칙상 공백 없이 영문·숫자·밑줄(_) 등을 사용합니다.",
          parameters: [
            {
              name: "activeOnly",
              in: "query",
              required: false,
              description: "활성화된 토픽만 조회할지 여부 (기본값 true)",
              schema: { type: "boolean", default: true, example: true },
            },
            {
              name: "category",
              in: "query",
              required: false,
              description: "토픽 분류 필터 (예: community, quiz)",
              schema: { type: "string", example: "community" },
            },
          ],
          responses: {
            200: {
              description: "FCM 토픽 코드 목록 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    topicRule: "FCM 토픽명은 공백 없이 영문·숫자·밑줄(_)·하이픈(-) 등([a-zA-Z0-9-_.~%]+)만 사용합니다.",
                    total: 2,
                    topics: [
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
                    ],
                  },
                },
              },
            },
          },
        },
      },
      "/api/fcm/topics/{code}": {
        get: {
          tags: ["User"],
          operationId: "getFcmTopicByCode",
          summary: "FCM 메시지 토픽 단건 조회",
          description: "지정된 토픽 코드(`comment`, `today_question` 등)의 명세 정보를 단건 조회합니다.",
          parameters: [
            {
              name: "code",
              in: "path",
              required: true,
              description: "FCM 토픽 코드 (예: comment, today_question)",
              schema: { type: "string", example: "comment" },
            },
          ],
          responses: {
            200: {
              description: "FCM 토픽 단건 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    topic: {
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
                  },
                },
              },
            },
            404: {
              description: "존재하지 않는 FCM 토픽 코드",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
      },
      "/api/fcm/settings": {
        get: {
          tags: ["User"],
          operationId: "getUserFcmSettings",
          summary: "로그인 사용자의 알림 설정 및 등록된 FCM 토큰 목록 조회",
          description:
            "`Authorization: Bearer <Supabase JWT>` 인증된 사용자의 전체 알림 활성화 상태(`enabled`), 권한 상태(`permissionStatus`), 토픽별 수신 동의(`topics`, `topicDetails`), 그리고 등록된 기기별 FCM 토큰 목록(`tokens`)을 조회합니다. (`/api/notifications/settings` 경로도 동일하게 동작)",
          responses: {
            200: {
              description: "알림 설정 및 FCM 토큰 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    userKey: "ee449ea3-1621-440e-b9df-05f8a213ef02",
                    enabled: true,
                    permissionStatus: "granted",
                    topics: { comment: true, today_question: true },
                    topicDetails: [
                      {
                        code: "comment",
                        fcmTopic: "comment",
                        label: "의견·답변 알림",
                        description: "문항에 새로운 의견·답변이 등록되었을 때 알림을 받습니다.",
                        category: "community",
                        defaultEnabled: true,
                        consentRequired: true,
                        enabled: true,
                      },
                      {
                        code: "today_question",
                        fcmTopic: "today_question",
                        label: "오늘의 문제 알림",
                        description: "새로운 오늘의 문제가 도착했을 때 알림을 받습니다. (FCM 토픽 규칙상 공백 없이 today_question 사용)",
                        category: "quiz",
                        defaultEnabled: true,
                        consentRequired: true,
                        enabled: true,
                      },
                    ],
                    tokenCount: 1,
                    totalTokenCount: 1,
                    tokens: [
                      {
                        id: 1,
                        fcmToken: "dA1b2C3d4E5f_sample_token_value",
                        tokenPreview: "dA1b2C3d..._value",
                        platform: "web",
                        deviceLabel: "Chrome / macOS",
                        isActive: true,
                        lastSeenAt: "2026-12-22 11:20:00",
                        createdAt: "2026-12-22 11:20:00",
                        updatedAt: "2026-12-22 11:20:00",
                      },
                    ],
                    updatedAt: "2026-12-22 11:20:00",
                  },
                },
              },
            },
            401: {
              description: "로그인 인증 필요",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
        put: {
          tags: ["User"],
          operationId: "updateUserFcmSettings",
          summary: "알림 허용·토픽 설정 업데이트 및 FCM 토큰 동시 저장",
          description:
            "사용자가 웹/앱에서 알림을 허용하거나 토픽별 수신 동의를 변경할 때 호출합니다. `fcmToken`(별칭: `token`, `fcm_token`)을 함께 전달하면 `user_fcm_tokens` 테이블에 해당 사용자의 기기 토큰을 저장/갱신함과 동시에 `user_notification_settings` 테이블의 알림 활성화(`enabled`) 및 토픽별 수신 동의(`topics`)를 한 번에 업데이트합니다. (`POST`, `PATCH` 메서드 및 `/api/notifications/settings` 경로도 동일 지원)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    fcmToken: {
                      type: "string",
                      description: "웹/앱에서 발급받은 Firebase Cloud Messaging 기기 토큰 (별칭: fcm_token, token). 전달 시 알림 허용 상태로 간주하여 함께 저장",
                      example: "dA1b2C3d4E5f_sample_web_fcm_token_xyz",
                    },
                    platform: {
                      type: "string",
                      enum: ["web", "android", "ios", "pwa"],
                      default: "web",
                      description: "토큰 발급 클라이언트 플랫폼",
                      example: "web",
                    },
                    deviceLabel: {
                      type: "string",
                      description: "기기/브라우저 식별용 라벨 (선택, 생략 시 User-Agent 자동 기록)",
                      example: "Chrome on Windows",
                    },
                    enabled: {
                      type: "boolean",
                      description: "전체 알림 활성화 여부 (fcmToken 전달 시 생략하면 자동으로 true)",
                      example: true,
                    },
                    permissionStatus: {
                      type: "string",
                      enum: ["granted", "denied", "default"],
                      description: "브라우저/OS 알림 권한 상태",
                      example: "granted",
                    },
                    topics: {
                      description: "수신 동의 토픽 맵({ comment: true, today_question: false }) 또는 동의한 토픽 코드 배열(['comment', 'today_question'])",
                      example: { comment: true, today_question: true },
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "알림 설정 및 FCM 토큰 저장 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    userKey: "ee449ea3-1621-440e-b9df-05f8a213ef02",
                    enabled: true,
                    permissionStatus: "granted",
                    topics: { comment: true, today_question: true },
                    tokenSaved: true,
                    tokenCount: 1,
                    message: "알림 설정과 FCM 토큰이 저장되었습니다.",
                  },
                },
              },
            },
            400: {
              description: "잘못된 FCM 토큰 형식 또는 지원하지 않는 토픽 코드",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            401: {
              description: "로그인 인증 필요",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
      },
      "/api/fcm/tokens": {
        post: {
          tags: ["User"],
          operationId: "registerUserFcmToken",
          summary: "FCM 토큰 등록 및 알림 허용 상태 반영",
          description:
            "로그인 사용자의 `fcmToken`을 필수 인자로 받아 백엔드에 저장(동일 토큰 재등록 시 현재 사용자로 소유권 갱신)하고, 알림 설정도 허용 상태로 업데이트합니다. (`/api/notifications/tokens` 경로도 동일 지원)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["fcmToken"],
                  properties: {
                    fcmToken: { type: "string", example: "dA1b2C3d4E5f_sample_web_fcm_token_xyz" },
                    platform: { type: "string", default: "web", example: "web" },
                    deviceLabel: { type: "string", example: "Chrome on macOS" },
                    topics: { example: { comment: true, today_question: true } },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "FCM 토큰 등록 및 알림 설정 저장 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    userKey: "ee449ea3-1621-440e-b9df-05f8a213ef02",
                    enabled: true,
                    permissionStatus: "granted",
                    tokenSaved: true,
                    tokenCount: 1,
                    message: "FCM 토큰과 알림 설정이 저장되었습니다.",
                  },
                },
              },
            },
            400: {
              description: "fcmToken 누락 또는 형식 오류",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            401: {
              description: "로그인 인증 필요",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
        delete: {
          tags: ["User"],
          operationId: "deleteUserFcmToken",
          summary: "등록된 FCM 토큰 삭제 (로그아웃·알림 해제 시)",
          description:
            "본인 계정에 등록된 특정 `fcmToken` 또는 전체 토큰(`all: true`)을 삭제합니다. `disableNotifications: true`를 함께 전달하면 알림 설정도 비활성화로 업데이트합니다. (`/api/notifications/tokens` 경로도 동일 지원)",
          parameters: [
            {
              name: "fcmToken",
              in: "query",
              required: false,
              description: "삭제할 FCM 토큰 (본문 JSON으로 전달 가능)",
              schema: { type: "string" },
            },
            {
              name: "all",
              in: "query",
              required: false,
              description: "true이면 해당 사용자의 모든 FCM 토큰 삭제",
              schema: { type: "boolean", default: false },
            },
          ],
          responses: {
            200: {
              description: "FCM 토큰 삭제 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    deletedCount: 1,
                    tokenCount: 0,
                    message: "FCM 토큰이 삭제되었습니다.",
                  },
                },
              },
            },
            400: {
              description: "삭제할 fcmToken 누락 (all=true가 아닌 경우)",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            401: {
              description: "로그인 인증 필요",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
      },
      "/api/rank/tiers": {
        get: {
          tags: ["User"],
          operationId: "getRankTiers",
          summary: "권리 티어 기준표(Lv1~Lv23) 및 점수 규칙 조회",
          description: "권리 티어 Lv1부터 Lv23까지의 승급 점수 구간과 기본 점수·일일 5문제 보너스·연속 학습 보너스 규칙을 조회합니다.",
          responses: {
            200: {
              description: "티어 기준표 및 규칙 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    tiers: [
                      { key: "lv1", label: "Lv1 임차인 (후순위)", minPoints: 0, maxPoints: 99 },
                      { key: "lv2", label: "Lv2 임차인 (소액우선변제)", minPoints: 100, maxPoints: 229 },
                      { key: "lv3", label: "Lv3 임차인 (대항력)", minPoints: 230, maxPoints: 398 },
                      { key: "lv4", label: "Lv4 임차인 (우선변제)", minPoints: 399, maxPoints: 618 },
                      { key: "lv5", label: "Lv5 임차인 (임차권 등기)", minPoints: 619, maxPoints: 904 },
                      { key: "lv6", label: "Lv6 임차인 (전세권 포함)", minPoints: 905, maxPoints: 1275 },
                      { key: "lv7", label: "Lv7 전세권자 (배당요구 X)", minPoints: 1276, maxPoints: 1758 },
                      { key: "lv8", label: "Lv8 전세권자 (선순위)", minPoints: 1759, maxPoints: 2385 },
                      { key: "lv9", label: "Lv9 전세권자 (배당요구 O)", minPoints: 2386, maxPoints: 3201 },
                      { key: "lv10", label: "Lv10 전세권자 (경매신청)", minPoints: 3202, maxPoints: 4261 },
                      { key: "lv11", label: "Lv11 소유권자 (지분소유자)", minPoints: 4262, maxPoints: 5640 },
                      { key: "lv12", label: "Lv12 소유권자 (가등기권자)", minPoints: 5641, maxPoints: 7432 },
                      { key: "lv13", label: "Lv13 소유권자 (공유물분할청구권자)", minPoints: 7433, maxPoints: 9762 },
                      { key: "lv14", label: "Lv14 소유권자 (경매신청인)", minPoints: 9763, maxPoints: 12791 },
                      { key: "lv15", label: "Lv15 소유권자 (가처분권자)", minPoints: 12792, maxPoints: 16728 },
                      { key: "lv16", label: "Lv16 유치권자 (유치권신고자)", minPoints: 16729, maxPoints: 21847 },
                      { key: "lv17", label: "Lv17 유치권자 (가짜 유치권자)", minPoints: 21848, maxPoints: 28501 },
                      { key: "lv18", label: "Lv18 유치권자 (일반 유치권자)", minPoints: 28502, maxPoints: 37151 },
                      { key: "lv19", label: "Lv19 근저당권자 (후순위)", minPoints: 37152, maxPoints: 48397 },
                      { key: "lv20", label: "Lv20 근저당권자 (선순위)", minPoints: 48398, maxPoints: 63016 },
                      { key: "lv21", label: "Lv21 임대인", minPoints: 63017, maxPoints: 82021 },
                      { key: "lv22", label: "Lv22 건물주", minPoints: 82022, maxPoints: 106727 },
                      { key: "lv23", label: "Lv23 당해세채권자 (국가)", minPoints: 106728, maxPoints: null },
                    ],
                    rules: {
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
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/api/rank/me": {
        get: {
          tags: ["User"],
          operationId: "getMyRank",
          summary: "내 랭크·티어·연속 학습일 및 오늘의 5문제 진행도 조회",
          description:
            "선택 인증(`Authorization: Bearer <Supabase JWT>` — 익명 JWT 포함 — 또는 `?userKey=...` 쿼리 파라미터)으로 사용자의 현재 순위, 티어, 누적 점수, 연속 학습일, 오늘의 5문제 달성 여부를 조회합니다. DB에 없는 `userKey`를 조회하더라도 `user_ranks` 행을 생성하지 않고 기본값(0P, Lv1, `position: null`)만 반환합니다. 응답의 `rank.provider` 및 `rank.isAnonymous`로 정식/익명/비인증 게스트(`u_...` → `provider: \"guest\"`, `isAnonymous: true`)를 구분할 수 있습니다. (`/api/rank` 경로도 동일하게 동작)",
          parameters: [
            {
              name: "userKey",
              in: "query",
              required: false,
              description: "비로그인 사용자 키 (Bearer JWT 전달 시 토큰 sub 우선 사용)",
              schema: { type: "string", example: "web-user-1024" },
            },
          ],
          responses: {
            200: {
              description: "내 랭크 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    userKey: "web-user-1024",
                    rank: {
                      position: 3,
                      totalUsers: 25,
                      displayName: "학습자1024",
                      provider: "anonymous",
                      isAnonymous: true,
                      totalPoints: 2340,
                      tier: {
                        key: "lv8",
                        label: "Lv8 전세권자 (선순위)",
                        minPoints: 1759,
                        maxPoints: 2385,
                        progressPercent: 93,
                        nextTier: { key: "lv9", label: "Lv9 전세권자 (배당요구 O)", minPoints: 2386, pointsNeeded: 46 },
                      },
                      currentStreak: 4,
                      longestStreak: 7,
                      totalAnswered: 25,
                      totalCorrect: 20,
                      accuracyRate: 80,
                      today: {
                        date: "2026-12-20",
                        answeredCount: 5,
                        correctCount: 4,
                        goalCount: 5,
                        goalCompleted: true,
                        basePoints: 85,
                        bonusPoints: 70,
                        reviewCount: 2,
                        reviewPoints: 4,
                        maxDailyReviewRewardCount: 20,
                      },
                    },
                  },
                },
              },
            },
            400: {
              description: "userKey 또는 인증 토큰 누락",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "유효하지 않은 인증 토큰",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/stats/hit-miss": {
        get: {
          tags: ["User"],
          operationId: "getUserHitMissStats",
          summary: "일일 문제 최초 제출 기준 HIT/MISS 통계 조회",
          description:
            "복습(review) 및 다시풀기(retry)를 제외한 최초 문제 제출(`classification: 'first'`) 중 `essential`(일일 문제) 카테고리 문항의 HIT(정답)/MISS(오답) 누계를 반환합니다. `practice`(연습 문제)와 `anyone`(누구나 문제)은 HIT/MISS에 반영되지 않습니다. (`/api/me/hit-miss`, `/api/progress/hit-miss` 별칭 동일 지원)",
          parameters: [
            {
              name: "userKey",
              in: "query",
              required: false,
              description: "비로그인 사용자 키 (Bearer JWT 전달 시 토큰 sub 우선 사용)",
              schema: { type: "string", example: "web-user-1024" },
            },
            {
              name: "byTopic",
              in: "query",
              required: false,
              description: "true 전달 시 권리 카테고리(topic)별 정답수/오답수 목록(topics)을 함께 포함",
              schema: { type: "boolean", example: true },
            },
          ],
          responses: {
            200: {
              description: "HIT/MISS 통계 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    userKey: "web-user-1024",
                    eligibleCategories: ["essential"],
                    excludedCategories: ["practice", "anyone"],
                    totalHit: 12,
                    totalMiss: 3,
                    totalAttempts: 15,
                    hitRate: 80,
                    byCategory: {
                      essential: {
                        category: "essential",
                        label: "일일 문제",
                        hitCount: 12,
                        missCount: 3,
                        totalCount: 15,
                        hitRate: 80,
                        updatedAt: "2026-12-27 00:00:00",
                      },
                    },
                  },
                },
              },
            },
            400: {
              description: "userKey 또는 인증 토큰 누락",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "유효하지 않은 인증 토큰",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/stats/diagnosis": {
        get: {
          tags: ["User"],
          operationId: "getUserDiagnosisStats",
          summary: "권리 카테고리(topic)별 일일 문제 최초 제출 정답수·오답수 조회",
          description:
            "학습 진단 화면에서 취약/강점 판단을 프론트엔드에서 직접 계산할 수 있도록, `user_question_point_logs`의 최초 제출 정오답 중 `essential`(일일 문제) 문항만 권리 카테고리(`topic`)별로 묶어 `hitCount`(정답수), `missCount`(오답수), `totalCount`(풀이수)를 반환합니다. `practice`(연습 문제), `anyone`(누구나 문제), 복습/다시풀기는 제외되며 기존 학습 기록도 즉시 반영됩니다. (`/api/me/diagnosis`, `/api/stats/hit-miss/topics` 별칭 동일 지원)",
          parameters: [
            {
              name: "userKey",
              in: "query",
              required: false,
              description: "비로그인 사용자 키 (Bearer JWT 전달 시 토큰 sub 우선 사용)",
              schema: { type: "string", example: "web-user-1024" },
            },
          ],
          responses: {
            200: {
              description: "권리 카테고리별 HIT/MISS 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    userKey: "web-user-1024",
                    eligibleCategories: ["essential"],
                    excludedCategories: ["practice", "anyone"],
                    totalHit: 12,
                    totalMiss: 3,
                    totalAttempts: 15,
                    topics: [
                      { topic: "임차인 대항력", hitCount: 4, missCount: 1, totalCount: 5 },
                      { topic: "근저당권", hitCount: 2, missCount: 2, totalCount: 4 },
                    ],
                  },
                },
              },
            },
            400: {
              description: "userKey 또는 인증 토큰 누락",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "유효하지 않은 인증 토큰",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/rank/leaderboard": {
        get: {
          tags: ["User"],
          operationId: "getRankLeaderboard",
          summary: "전체 랭킹 보드 조회",
          description:
            "누적 점수 기준 상위 사용자 목록과 티어, 연속 학습일, 정답률, `provider`, `isAnonymous` 플래그를 반환합니다. 기본값에서는 `totalPoints === 0 && totalAnswered === 0`이면서 닉네임·표시명도 없는 미활동 유령 행을 제외합니다(관리자 확인 시 `?includeInactive=true` 사용). 프로필이 없는 `u_...` 비인증 임시 키는 `provider: \"guest\"`, `isAnonymous: true`로 구분 반환됩니다. 인증 토큰(익명 JWT 포함) 또는 `userKey`를 전달하면 `myRank`도 함께 반환합니다. (`/api/leaderboard` 경로도 동일하게 동작)",
          parameters: [
            {
              name: "limit",
              in: "query",
              required: false,
              description: "조회할 상위 인원 수 (기본 20, 최대 100)",
              schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
            },
            {
              name: "userKey",
              in: "query",
              required: false,
              description: "내 순위(`myRank`)를 함께 조회할 사용자 키 (선택)",
              schema: { type: "string" },
            },
            {
              name: "includeInactive",
              in: "query",
              required: false,
              description: "0점·미활동·무닉네임 행 포함 여부 (기본 false, 관리자 확인용)",
              schema: { type: "boolean", default: false },
            },
          ],
          responses: {
            200: {
              description: "랭킹 보드 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    totalUsers: 25,
                    includeInactive: false,
                    leaderboard: [
                      {
                        position: 1,
                        userKey: "user-a",
                        displayName: "경매고수",
                        provider: "google",
                        isAnonymous: false,
                        totalPoints: 14160,
                        tier: {
                          key: "lv15",
                          label: "Lv15 소유권자 (가처분권자)",
                          minPoints: 12792,
                          maxPoints: 16728,
                          progressPercent: 35,
                          nextTier: { key: "lv16", label: "Lv16 유치권자 (유치권신고자)", minPoints: 16729, pointsNeeded: 2569 },
                        },
                        currentStreak: 9,
                        longestStreak: 12,
                        totalAnswered: 90,
                        totalCorrect: 78,
                        accuracyRate: 86.7,
                      },
                    ],
                    myRank: null,
                  },
                },
              },
            },
          },
        },
      },
      "/api/questions": {
        post: {
          tags: ["User"],
          operationId: "createAnyoneQuestion",
          summary: "사용자 '누구나 문제' 등록",
          description:
            "관리자 권한 없이 일반 사용자(익명 JWT 및 비인증 사용자 포함)가 직접 '누구나 문제'를 등록할 수 있는 API입니다(별도 인증 토큰 불필요). 등록된 문항은 서버에서 자동으로 `category: \"anyone\"`(`categoryLabel: \"누구나 문제\"`)과 순차 `id`/`no`를 부여해 저장하며, 사용자용 수정·삭제 API는 제공하지 않습니다.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateAnyoneQuestionRequest" },
                examples: {
                  userSubmittedQuestion: {
                    summary: "사용자가 '누구나 문제' 등록 예시",
                    value: {
                      userKey: "web-user-1024",
                      level: "중",
                      topic: "경매 실전 · 선순위 임차인",
                      q: "배당요구를 하지 않은 대항력 있는 선순위 임차인의 보증금은 누가 부담하나요?",
                      options: [
                        "낙찰자(매수인)가 인수한다",
                        "전 소유자가 계속 갚는다",
                        "법원이 전액 배당한다",
                        "자동 소멸한다",
                      ],
                      answer: 0,
                      explain: "배당요구를 하지 않은 대항력 있는 선순위 임차인의 보증금은 매각으로 소멸하지 않고 낙찰자가 인수합니다.",
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: "누구나 문제 등록 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CreateAnyoneQuestionResponse" },
                  example: {
                    ok: true,
                    dataSource: "db",
                    category: "anyone",
                    categoryLabel: "누구나 문제",
                    total: 61,
                    question: {
                      id: "q_61",
                      no: 61,
                      category: "anyone",
                      categoryLabel: "누구나 문제",
                      authorKey: "web-user-1024",
                      level: "중",
                      topic: "경매 실전 · 선순위 임차인",
                      q: "배당요구를 하지 않은 대항력 있는 선순위 임차인의 보증금은 누가 부담하나요?",
                      options: [
                        "낙찰자(매수인)가 인수한다",
                        "전 소유자가 계속 갚는다",
                        "법원이 전액 배당한다",
                        "자동 소멸한다",
                      ],
                      answer: 0,
                      explain: "배당요구를 하지 않은 대항력 있는 선순위 임차인의 보증금은 매각으로 소멸하지 않고 낙찰자가 인수합니다.",
                    },
                  },
                },
              },
            },
            400: {
              description: "필수 필드 누락 또는 보기/정답 인덱스 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            409: {
              description: "중복된 문항 ID 또는 번호(no)",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            500: {
              description: "D1 바인딩 누락 또는 저장 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/account/merge-guest": {
        post: {
          tags: ["User"],
          operationId: "mergeGuestAccount",
          summary: "익명/게스트 기록을 정식 로그인 계정으로 병합",
          description:
            "익명(또는 비인증 `userKey`) 사용자가 나중에 Google/카카오/이메일 등 **정식 계정**으로 전환할 때 호출합니다. 반드시 비익명 정식 Supabase JWT(`Authorization: Bearer <JWT>`)로 호출해야 하며, 익명 JWT(`is_anonymous: true`)로 호출 시 `403`을 반환합니다.\n\n이관 대상 테이블: `submissions`, `favorites`, `question_reactions`, `question_comments`(작성자명 포함), `user_ranks`(점수·풀이수·연속일 합산/최댓값), `user_daily_progress`, `user_notification_settings`, `user_fcm_tokens`. 정식 계정에 아직 닉네임이 없으면 익명 계정의 닉네임을 승계합니다.\n\nWorkers 시크릿 `SUPABASE_SERVICE_ROLE_KEY`가 설정되어 있으면 D1 병합 직후 Supabase Admin API로 `fromUserKey`의 이전 익명 Auth 계정을 자동 삭제합니다(삭제 전 `GET /auth/v1/admin/users/{id}`로 `is_anonymous === true`, 이메일 없음, 비관리자 UUID 여부를 반드시 검증). 시크릿 미설정 또는 Auth 삭제 실패 시에도 D1 병합 결과는 정상 반환되며 `supabaseAccountDeleted`, `supabaseDeleteReason`으로 결과를 알립니다.\n\n보안상 이미 정식(비익명) 계정이거나 이메일이 연결된 계정, 또는 관리자 계정(`ADMIN_USER_IDS`)은 병합 원본(`fromUserKey`)으로 지정할 수 없습니다(`403`).",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["fromUserKey"],
                  properties: {
                    fromUserKey: {
                      type: "string",
                      description: "이전 익명 JWT sub 또는 비인증 userKey (별칭: from_user_key, guestUserKey, guest_user_key, previousUserKey, previous_user_key)",
                      example: "anon-uuid-or-guest-key",
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "기록 병합 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    fromUserKey: "anon-uuid-or-guest-key",
                    toUserKey: "permanent-user-uuid",
                    merged: {
                      submissions: 12,
                      favorites: 3,
                      reactions: 2,
                      comments: 1,
                      rank: true,
                      dailyProgressDays: 3,
                      transferredNickname: "학습자1234",
                    },
                    rank: {
                      position: 5,
                      totalUsers: 25,
                      displayName: "학습자1234",
                      provider: "google",
                      isAnonymous: false,
                      totalPoints: 420,
                    },
                    supabaseAccountDeleted: true,
                  },
                },
              },
            },
            400: { description: "필수 필드 누락 또는 본인 계정과 동일한 키 전달" },
            401: { description: "정식 로그인 JWT 인증 필요" },
            403: { description: "익명 JWT 호출 또는 정식·이메일 연결·관리자 계정 병합 시도 차단" },
          },
        },
      },
      "/api/favorites": {
        get: {
          tags: ["User"],
          operationId: "getUserFavorites",
          summary: "현재 로그인 사용자의 관심 문제 ID 목록 조회",
          description:
            "`Authorization: Bearer <Supabase JWT>` 토큰으로 인증된 사용자가 관심(즐겨찾기) 체크한 문제 ID 배열을 반환합니다.",
          responses: {
            200: {
              description: "관심 문제 목록 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    favoriteIds: ["q_1", "q_5"],
                  },
                },
              },
            },
            401: {
              description: "인증 토큰 누락 또는 유효하지 않음",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/questions/{id}/favorite": {
        post: {
          tags: ["User"],
          operationId: "setQuestionFavorite",
          summary: "관심 문제 등록 및 해제",
          description:
            "`Authorization: Bearer <Supabase JWT>` 토큰으로 인증된 사용자가 특정 문제에 대해 관심 등록(`favorite: true`) 또는 해제(`favorite: false`)를 수행하고, 해당 문제의 전체 관심 사용자 수(`favoriteCount`)를 반환합니다.",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              description: "문항 ID (예: q_1)",
              schema: {
                type: "string",
                example: "q_1",
              },
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["favorite"],
                  properties: {
                    favorite: {
                      type: "boolean",
                      description: "true면 관심 문제 등록, false면 해제",
                      example: true,
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "관심 문제 상태 변경 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    questionId: "q_1",
                    isFavorite: true,
                    favoriteCount: 12,
                  },
                },
              },
            },
            400: {
              description: "favorite 필드 누락 또는 boolean 형식 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "인증 토큰 누락 또는 유효하지 않음",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            404: {
              description: "해당 ID의 문항이 존재하지 않음",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/questions/{id}/study-info": {
        post: {
          tags: ["User"],
          operationId: "ensureQuestionStudyInfo",
          summary: "문항별 학습하기 정보(studyInfo) 즉시 AI 생성 및 조회",
          description:
            "특정 문항의 학습하기 정보(`studyInfo`)가 비어 있으면 즉시 Gemini AI를 호출해 생성·D1 DB에 저장한 뒤 반환합니다. 이미 저장된 학습 정보가 있으면 AI를 다시 호출하지 않고 저장된 값을 즉시 반환합니다. (관리자가 `force: true` 전달 시 재생성 가능)",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              description: "문항 ID (예: q_1)",
              schema: {
                type: "string",
                example: "q_1",
              },
            },
          ],
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    model: {
                      type: "string",
                      description: "생성에 사용할 Gemini AI 모델 (선택, 미지정 시 서버 설정 모델 사용)",
                      example: "gemini-3.5-flash-lite",
                    },
                    force: {
                      type: "boolean",
                      default: false,
                      description: "관리자 인증 시 기존 studyInfo가 있어도 강제 재생성 여부",
                      example: false,
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "학습하기 정보 조회 또는 즉시 생성 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    id: "q_1",
                    studyInfo: "말소기준권리(저당권·근저당권·압류·가압류 등)보다 뒤에 등기된 권리는 경매 낙찰로 소멸합니다.",
                    generated: true,
                    cached: false,
                    model: "gemini-3.5-flash-lite",
                  },
                },
              },
            },
            401: {
              description: "유효하지 않은 인증 토큰",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            404: {
              description: "해당 ID의 문항을 찾을 수 없음",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            500: {
              description: "Gemini API 키 미설정 또는 AI 생성 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/glossary": {
        get: {
          tags: ["User"],
          operationId: "listOrLookupGlossary",
          summary: "경매·법률 용어 사전 목록 조회 또는 용어 단건 검색(KV 우선·미등록 시 AI 자동 생성·저장)",
          description:
            "기본적으로 KV `glossary_bundle`(워커 60초 인메모리 캐시 포함)에서 즉시 조회·검색·페이지네이션 및 상태 통계를 계산하므로 D1 `glossary_terms` 읽기 없이 응답합니다(`?fresh=true` 전달 시 D1 직접 조회). 쿼리 파라미터 `term`을 전달했을 때 저장된 설명이 없으면 Gemini AI로 해설을 생성해 D1과 KV 번들에 함께 저장한 뒤 반환합니다.",
          parameters: [
            {
              name: "term",
              in: "query",
              required: false,
              description: "단건 조회/생성할 용어명 (예: 대위변제, 말소기준권리). word 별칭 지원",
              schema: { type: "string", example: "말소기준권리" },
            },
            {
              name: "context",
              in: "query",
              required: false,
              description: "용어가 등장한 문제 본문 등 추가 문맥 (미등록 용어 AI 생성 시 정확도 향상)",
              schema: { type: "string" },
            },
            {
              name: "autoGenerate",
              in: "query",
              required: false,
              description: "미등록 용어일 때 Gemini AI로 자동 생성·저장할지 여부 (기본 true)",
              schema: { type: "boolean", default: true },
            },
            {
              name: "search",
              in: "query",
              required: false,
              description: "목록 검색어 (term 미지정 시 용어명·설명 부분 일치 검색, q/keyword 별칭 지원)",
              schema: { type: "string" },
            },
            {
              name: "category",
              in: "query",
              required: false,
              description: "분류 필터 (예: 권리분석, 임대차, 경매절차, 등기·물권)",
              schema: { type: "string" },
            },
            {
              name: "source",
              in: "query",
              required: false,
              description: "출처 필터 (seed, ai, admin, extracted)",
              schema: { type: "string", enum: ["seed", "ai", "admin", "extracted"] },
            },
            {
              name: "status",
              in: "query",
              required: false,
              description: "설명 보유 상태 필터 (ready: 설명 완료, term_only: 용어명만 선등록됨, all: 전체)",
              schema: { type: "string", enum: ["ready", "term_only", "all"] },
            },
            {
              name: "hasDescription",
              in: "query",
              required: false,
              description: "설명 보유 여부 불리언 필터 (true 또는 false)",
              schema: { type: "boolean" },
            },
            {
              name: "limit",
              in: "query",
              required: false,
              description: "목록 조회 개수 (기본 50, 최대 200)",
              schema: { type: "integer", default: 50, minimum: 1, maximum: 200 },
            },
            {
              name: "offset",
              in: "query",
              required: false,
              description: "목록 조회 시작 오프셋 (기본 0)",
              schema: { type: "integer", default: 0, minimum: 0 },
            },
            {
              name: "fresh",
              in: "query",
              required: false,
              description: "true 전달 시 KV 캐시를 건너뛰고 D1을 직접 조회합니다.",
              schema: { type: "boolean", default: false },
            },
          ],
          responses: {
            200: {
              description: "용어 사전 목록 또는 용어 단건 조회/생성 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    cached: true,
                    generated: false,
                    glossary: {
                      id: 1,
                      term: "말소기준권리",
                      normalizedTerm: "말소기준권리",
                      category: "권리분석",
                      summary: "경매 낙찰 시 등기부상 권리가 소멸되는지 인수되는지를 가르는 기준이 되는 최선순위 권리입니다.",
                      meaning: "부동산 경매에서 매각으로 소멸하는 권리와 매수인(낙찰자)이 떠안아야 하는 권리를 구분하는 기준 권리입니다...",
                      easyExplanation: "등기부에 줄지어 있는 여러 권리들 가운데 '여기서부터 아래는 경매로 다 지워집니다'라고 선을 그어주는 기준선입니다...",
                      auctionPoint: "말소기준권리보다 앞선 선순위 임차인, 선순위 가처분 등이 있는지 반드시 대조해야 합니다.",
                      example: "1순위 근저당(2021.3.1), 2순위 임차인 전입(2021.5.1)이라면 1순위 근저당이 말소기준권리입니다.",
                      relatedTerms: ["인수주의", "소멸주의", "대항력", "선순위임차인"],
                      source: "seed",
                      model: null,
                      lookupCount: 1,
                    },
                  },
                },
              },
            },
            400: {
              description: "유효하지 않은 용어 요청",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            404: {
              description: "autoGenerate=false 시 미등록 용어",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
      },
      "/api/glossary/lookup": {
        post: {
          tags: ["User"],
          operationId: "lookupOrGenerateGlossaryTerm",
          summary: "용어 사전 단건 조회 및 미등록 시 AI 생성·저장 (POST)",
          description:
            "요청한 `term`(공백·대소문자 무시 정규화 매칭)이 DB에 저장되어 있으면 저장된 용어 설명을 즉시 반환(`cached: true`)하고, 없으면 Gemini AI로 학습용 설명을 생성해 D1 DB에 저장한 뒤 즉시 반환(`generated: true`)합니다.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["term"],
                  properties: {
                    term: { type: "string", description: "조회할 용어", example: "대위변제" },
                    context: { type: "string", description: "선택적 문제·문맥 힌트" },
                    autoGenerate: { type: "boolean", default: true, description: "미보유 시 AI 자동 생성 여부" },
                    model: { type: "string", description: "사용할 Gemini 모델 (기본 gemini-helium)" },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "용어 조회 또는 AI 생성·저장 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    cached: false,
                    generated: true,
                    model: "gemini-helium",
                    glossary: {
                      id: 21,
                      term: "대위변제",
                      normalizedTerm: "대위변제",
                      category: "권리분석",
                      summary: "제3자나 공동채무자가 채무자를 대신해 빚을 갚고 기존 채권자의 권리를 넘겨받는 제도입니다.",
                      meaning: "변제할 정당한 이익이 있는 제3자 등이 채무자를 대신하여 변제함으로써 채권자의 권리를 법률상 당연히 승계하는 것입니다.",
                      easyExplanation: "후순위 은행이나 보증인이 선순위 빚을 대신 갚아주고, 그 선순위 채권자의 자리를 그대로 물려받는 것입니다.",
                      auctionPoint: "후순위 권리자가 선순위 근저당을 대위변제하면 말소기준권리와 배당 순위가 달라질 수 있습니다.",
                      example: "2순위 근저당권자가 선순위 임차인 배당 인수를 피하기 위해 등기상 소액 채권을 대신 갚는 경우가 있습니다.",
                      relatedTerms: ["말소기준권리", "선순위임차인", "근저당권"],
                      source: "ai",
                      model: "gemini-helium",
                      lookupCount: 1,
                    },
                  },
                },
              },
            },
            400: {
              description: "용어 입력 누락 또는 형식 오류",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            500: {
              description: "Gemini API 호출 또는 저장 오류",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
      },
      "/api/glossary/{term}": {
        get: {
          tags: ["User"],
          operationId: "getGlossaryTermByPath",
          summary: "경로 파라미터 기반 용어 사전 단건 조회 (미보유 시 AI 생성·저장)",
          description:
            "`/api/glossary/대항력` 또는 `/api/glossary/대위변제` 형태로 용어를 조회합니다. 저장된 용어는 DB 캐시에서 반환(`cached: true`)하고, 없는 용어는 즉시 Gemini AI로 생성·저장 후 반환(`generated: true`)합니다.",
          parameters: [
            {
              name: "term",
              in: "path",
              required: true,
              description: "조회할 용어명 (URL 인코딩)",
              schema: { type: "string", example: "대항력" },
            },
            {
              name: "autoGenerate",
              in: "query",
              required: false,
              description: "미보유 시 AI 자동 생성 여부 (기본 true)",
              schema: { type: "boolean", default: true },
            },
            {
              name: "context",
              in: "query",
              required: false,
              description: "선택적 문맥 힌트",
              schema: { type: "string" },
            },
          ],
          responses: {
            200: {
              description: "용어 조회 또는 AI 생성·저장 성공",
              content: { "application/json": { schema: { type: "object" } } },
            },
            400: {
              description: "유효하지 않은 용어",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            404: {
              description: "autoGenerate=false 시 미등록 용어",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
      },
      "/api/admin/app-version": {
        get: {
          tags: ["Admin"],
          operationId: "adminGetAppVersions",
          summary: "[관리자] 웹앱 버전 목록 및 현재 활성 버전 조회",
          description:
            "관리자가 등록된 전체 웹앱 버전 이력과 현재 활성화된 버전(`current`)을 조회합니다. (`/api/admin/version` 별칭 동일 지원, 관리자 인증 필요)",
          parameters: [
            { name: "limit", in: "query", required: false, schema: { type: "integer", default: 20 } },
            { name: "offset", in: "query", required: false, schema: { type: "integer", default: 0 } },
          ],
          responses: {
            200: {
              description: "버전 목록 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    apiVersion: "1.42.0",
                    current: {
                      id: 1,
                      version: "1.0.0",
                      title: "365 퀴즈 · 주택 경매 권리분석 웹앱",
                      releaseNotes: "365 퀴즈 및 경매 용어 사전 공식 웹앱 릴리스",
                      minVersion: "1.0.0",
                      forceUpdate: false,
                      appUrl: null,
                      isCurrent: true,
                      createdBy: "system",
                      createdAt: "2026-12-22T05:00:00.000Z",
                      updatedAt: "2026-12-22T05:00:00.000Z",
                    },
                    total: 1,
                    versions: [],
                    limit: 20,
                    offset: 0,
                  },
                },
              },
            },
            401: {
              description: "관리자 인증 실패",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
        post: {
          tags: ["Admin"],
          operationId: "adminRegisterAppVersion",
          summary: "[관리자] 새로운 웹앱 버전 등록",
          description:
            "새로운 웹앱 버전(`version`, 예: '1.2.0')을 등록합니다. `isCurrent: true`(기본값) 설정 시 기존 활성 버전을 비활성화하고 새 버전을 현재 활성 버전으로 지정합니다. (`/api/admin/version` 별칭 동일 지원, 관리자 인증 필요)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["version"],
                  properties: {
                    version: { type: "string", description: "웹앱 버전 문자열 (필수, 1~50자)", example: "1.2.0" },
                    title: { type: "string", description: "릴리스 제목 (선택)", example: "2026 연말 개편 업데이트" },
                    releaseNotes: { type: "string", description: "상세 변경사항 및 릴리스 노트", example: "용어 사전 및 북마크 개선" },
                    minVersion: { type: "string", description: "최소 지원 버전 (하위 호환 기준)", example: "1.0.0" },
                    forceUpdate: { type: "boolean", default: false, description: "클라이언트 강제 새로고침/업데이트 요구 여부" },
                    appUrl: { type: "string", description: "앱 접속 URL 또는 다운로드 링크" },
                    isCurrent: { type: "boolean", default: true, description: "현재 활성 버전으로 설정 여부" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "웹앱 버전 등록 성공" },
            400: {
              description: "유효하지 않은 입력 데이터",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            401: {
              description: "관리자 인증 실패",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
        put: {
          tags: ["Admin"],
          operationId: "adminUpdateAppVersion",
          summary: "[관리자] 현재 활성 버전 (또는 지정된 버전) 정보 수정",
          description:
            "현재 활성 버전(또는 요청 본문의 `id`에 해당하는 버전)의 제목, 릴리스 노트, 최소 버전, 강제 업데이트 플래그 등을 수정합니다.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    id: { type: "integer", description: "수정할 버전 ID (생략 시 현재 활성 버전 수정)" },
                    version: { type: "string", description: "버전 문자열" },
                    title: { type: "string", description: "릴리스 제목" },
                    releaseNotes: { type: "string", description: "릴리스 노트" },
                    minVersion: { type: "string", description: "최소 지원 버전" },
                    forceUpdate: { type: "boolean", description: "강제 업데이트 여부" },
                    appUrl: { type: "string", description: "앱 URL" },
                    isCurrent: { type: "boolean", description: "현재 활성 버전 여부" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "웹앱 버전 수정 성공" },
            400: {
              description: "유효하지 않은 입력 데이터",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            401: {
              description: "관리자 인증 실패",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
      },
      "/api/admin/play-testers/status": {
        get: {
          tags: ["Admin"],
          operationId: "adminGetPlayTestersStatus",
          summary: "[관리자] Play Console / Google Group 테스터 연동 상태 조회",
          description:
            "기존 Google/Firebase 서비스 계정 키 및 `GOOGLE_PLAY_TESTER_GROUP_EMAIL`, `GOOGLE_PLAY_PACKAGE_NAME`, `GOOGLE_PLAY_TRACK`, `GOOGLE_WORKSPACE_ADMIN_EMAIL` 설정 상태를 확인합니다.",
          security: [{ BearerAuth: [] }],
          responses: {
            200: { description: "연동 상태 조회 성공" },
            401: { description: "관리자 인증 실패", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },
      "/api/admin/play-testers": {
        get: {
          tags: ["Admin"],
          operationId: "adminListPlayTesters",
          summary: "[관리자] 등록된 Play 테스터 이력 및 Google Group 멤버 조회",
          description:
            "D1 `play_tester_registrations` 등록 이력을 반환하며, `?live=true` 전달 시 Google Admin SDK Directory API로 실제 그룹 멤버 목록(`liveGroup`)을 함께 조회합니다.",
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "groupEmail", in: "query", required: false, schema: { type: "string" } },
            { name: "status", in: "query", required: false, schema: { type: "string", enum: ["added", "already_member", "failed", "removed"] } },
            { name: "live", in: "query", required: false, schema: { type: "boolean", default: false } },
          ],
          responses: {
            200: { description: "테스터 목록 조회 성공" },
            401: { description: "관리자 인증 실패", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
        post: {
          tags: ["Admin"],
          operationId: "adminAddPlayTesters",
          summary: "[관리자] Play Console 연동 Google Group에 테스터 이메일 추가",
          description:
            "Google Workspace/Cloud Identity 그룹에 단건(`email`) 또는 다건(`emails`, 최대 50개)의 테스터 이메일을 추가하고 D1 이력에 저장합니다. (무료 개인 `@googlegroups.com` 그룹은 Google API 정책상 멤버 추가가 불가해 안내 메시지와 함께 실패 상태를 반환합니다.)",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    email: { type: "string", format: "email", example: "tester@gmail.com" },
                    emails: { type: "array", items: { type: "string", format: "email" } },
                    groupEmail: { type: "string", format: "email", description: "생략 시 GOOGLE_PLAY_TESTER_GROUP_EMAIL 사용" },
                    role: { type: "string", enum: ["MEMBER", "MANAGER", "OWNER"], default: "MEMBER" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "테스터 추가 성공" },
            207: { description: "배치 요청 중 일부 성공/일부 실패" },
            400: { description: "유효하지 않은 이메일/그룹 입력", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            401: { description: "관리자 인증 실패", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
        delete: {
          tags: ["Admin"],
          operationId: "adminRemovePlayTester",
          summary: "[관리자] Google Group에서 테스터 이메일 제거",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    email: { type: "string", format: "email" },
                    groupEmail: { type: "string", format: "email" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "테스터 제거 성공" },
            400: { description: "유효하지 않은 입력", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },
      "/api/admin/play-testers/track-groups": {
        get: {
          tags: ["Admin"],
          operationId: "adminGetPlayTrackTesterGroups",
          summary: "[관리자] Play Console 테스트 트랙에 연결된 Google Groups 조회",
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "packageName", in: "query", required: false, schema: { type: "string" } },
            { name: "track", in: "query", required: false, schema: { type: "string", example: "internal" } },
          ],
          responses: {
            200: { description: "트랙 그룹 조회 성공" },
          },
        },
        put: {
          tags: ["Admin"],
          operationId: "adminUpdatePlayTrackTesterGroups",
          summary: "[관리자] Play Console 테스트 트랙에 Google Group 연결·갱신",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    packageName: { type: "string", example: "com.example.auctionquiz" },
                    track: { type: "string", example: "internal" },
                    googleGroups: { type: "array", items: { type: "string", format: "email" } },
                    mode: { type: "string", enum: ["merge", "replace"], default: "merge" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "트랙 그룹 연결 성공" },
          },
        },
      },
      "/api/iap/products": {
        get: {
          tags: ["System"],
          operationId: "listIapProducts",
          summary: "인앱결제(IAP) 활성 상품 및 제한 횟수 목록 조회 (메모리 캐시)",
          description:
            "서버 기동 시점에 DB(`iap_products`) 및 Google Play 콘솔에서 적재된 인메모리 캐시에서 활성 이용상품 목록과 각 상품의 제한 횟수(`usageLimit`, `grantRule`), 초기 무료 한도(`defaultInitialQuota`)를 지연 없이 반환합니다. (`/api/payments/products`, `/api/store/products`, `/api/usage/products` 별칭 동일 지원)",
          parameters: [
            { name: "type", in: "query", required: false, schema: { type: "string", enum: ["inapp", "subscription"] } },
            { name: "quotaKey", in: "query", required: false, schema: { type: "string", example: "default" } },
            { name: "lang", in: "query", required: false, schema: { type: "string", example: "ko-KR" } },
          ],
          responses: {
            200: { description: "활성 상품 목록 및 제한 횟수 조회 성공 (source: memory)" },
          },
        },
      },
      "/api/iap/products/{sku}": {
        get: {
          tags: ["System"],
          operationId: "getIapProductBySku",
          summary: "인앱결제(IAP) 단건 상품 상세 및 제한 횟수 조회 (메모리 캐시)",
          description: "메모리 캐시에서 SKU에 해당하는 활성 상품 정보와 이용 제한 횟수(`usageLimit`, `grantRule`)를 반환합니다.",
          parameters: [
            { name: "sku", in: "path", required: true, schema: { type: "string", example: "remove_ads_forever" } },
            { name: "lang", in: "query", required: false, schema: { type: "string", example: "ko-KR" } },
          ],
          responses: {
            200: { description: "상품 상세 조회 성공" },
            404: { description: "상품 없음", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },
      "/api/iap/rules": {
        get: {
          tags: ["System"],
          operationId: "listPublicIapRules",
          summary: "사용자용 활성 이용상품 및 제한 횟수 규칙 목록 조회",
          description:
            "일반 사용자가 활성화된 이용상품별 제공 횟수(`limitCount`/`grantCount`), 무제한 기간(`unlimitedDays`, `isUnlimited`), 표시 라벨(`label`) 및 신규 기본 제공 횟수(`defaultInitialQuota`)를 조회합니다. (`/api/usage/rules` 별칭 지원)",
          parameters: [
            { name: "quotaKey", in: "query", required: false, schema: { type: "string", example: "default" } },
            { name: "lang", in: "query", required: false, schema: { type: "string", example: "ko-KR" } },
          ],
          responses: {
            200: { description: "활성 이용상품 규칙 목록 조회 성공" },
          },
        },
      },
      "/api/admin/iap/status": {
        get: {
          tags: ["Admin"],
          operationId: "adminGetIapStatus",
          summary: "[관리자] Google Play 인앱결제 연동 및 캐시 상태 조회",
          security: [{ BearerAuth: [] }],
          responses: {
            200: { description: "연동/DB/메모리 캐시 상태 조회 성공" },
            401: { description: "관리자 인증 실패" },
          },
        },
      },
      "/api/admin/iap/products": {
        get: {
          tags: ["Admin"],
          operationId: "adminListIapProducts",
          summary: "[관리자] 인앱결제 전체 상품 조회 (비활성 포함)",
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "source", in: "query", required: false, schema: { type: "string", enum: ["memory", "db"], default: "memory" } },
            { name: "includeInactive", in: "query", required: false, schema: { type: "boolean", default: true } },
            { name: "includeRaw", in: "query", required: false, schema: { type: "boolean", default: false } },
            { name: "type", in: "query", required: false, schema: { type: "string", enum: ["inapp", "subscription"] } },
          ],
          responses: {
            200: { description: "관리자 상품 목록 조회 성공" },
          },
        },
      },
      "/api/admin/iap/sync": {
        post: {
          tags: ["Admin"],
          operationId: "adminSyncIapProducts",
          summary: "[관리자] Google Play 콘솔 상품정보 동기화 (Google → DB + 메모리 + KV)",
          description:
            "Google Play Developer API(`oneTimeProducts`, `inappproducts`, `subscriptions`)에서 최신 상품 정보를 받아 D1 `iap_products`, KV 미러, 현재 인스턴스 메모리 캐시를 즉시 갱신합니다. 동기화 시 활성 정기결제 `basePlans[]`(요금제 ID 기준, `grantType: 'rtdn'`)와 일회성 카운트 옵션(`-숫자`/`_숫자` 접미사, `grantType: 'count'`)의 SKU 지급 규칙을 `iap_product_rules`에 자동 등록·갱신하며, 요금제가 없는 정기결제 상품은 비활성(`inactive`) 처리됩니다.",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    packageName: { type: "string", example: "com.example.auctionquiz" },
                    markMissingInactive: { type: "boolean", default: true },
                    overwriteExistingRules: {
                      type: "boolean",
                      default: false,
                      description: "true면 관리자가 수동 수정한 SKU 규칙도 Google Play 메타데이터 기준으로 강제 갱신",
                    },
                    includeRaw: { type: "boolean", default: false },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "동기화 성공" },
            400: { description: "설정 누락 또는 잘못된 패키지명" },
            502: { description: "Google Play API 오류" },
          },
        },
      },
      "/api/admin/iap/cache/reload": {
        post: {
          tags: ["Admin"],
          operationId: "adminReloadIapCacheFromDb",
          summary: "[관리자] DB(iap_products)에서 메모리 캐시 재로드",
          description: "Google API를 호출하지 않고 현재 DB에 저장된 상품 목록을 메모리 캐시로 다시 적재합니다.",
          security: [{ BearerAuth: [] }],
          responses: {
            200: { description: "재로드 성공" },
          },
        },
      },
      "/api/iap/quota": {
        get: {
          tags: ["System"],
          operationId: "getUserUsageQuota",
          summary: "내 이용 횟수·무제한 권한·저장된 구독 상태 및 구매 가능 상품 제한 횟수 조회",
          description:
            "로그인 사용자의 잔여/누적 이용 횟수(`quotas[]`)와 DB에 저장된 최신 구독 여부(`isSubscribed`, `subscriptionStatus`, `subscription`, `subscriptions[]`, `subscriptionLastSyncedAt`), 각 영역의 초기 무료 횟수(`initialLimitCount`), 구매 가능한 이용상품 목록(`products[]`, `availableProducts[]`) 및 상품별 제한 횟수(`usageLimit`)를 반환합니다. (`/api/usage/quota` 별칭 지원)",
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "quotaKey", in: "query", required: false, schema: { type: "string", example: "default" } },
            { name: "includeProducts", in: "query", required: false, schema: { type: "boolean", default: true } },
            { name: "includeLogs", in: "query", required: false, schema: { type: "boolean", default: false } },
            { name: "lang", in: "query", required: false, schema: { type: "string", example: "ko-KR" } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", default: 20 } },
          ],
          responses: {
            200: { description: "조회 성공 (`isSubscribed`, `subscriptionStatus`, `subscription`, `quotas[]` 포함)" },
            401: { description: "로그인 필요" },
          },
        },
      },
      "/api/iap/subscriptions": {
        get: {
          tags: ["System"],
          operationId: "getUserSubscriptions",
          summary: "DB에 저장된 내 구독 상태 조회 (선택적 Play 실시간 재검증)",
          description:
            "백엔드 `user_subscriptions` 테이블에 이미 저장된 로그인 사용자의 구독 상태(`isSubscribed`, `subscriptionStatus`: `none | active | canceled_active | in_grace_period | on_hold | paused | pending | expired`, `subscription`, `activeSubscriptions[]`, `subscriptions[]`, `lastSyncedAt`)와 현재 `quotas[]`를 반환합니다. 앱 실행 시 안드로이드가 조회한 구독 내역과 웹이 비교할 때 기준으로 사용할 수 있으며, `?refreshPlay=true` 전달 시 저장된 토큰을 Google Play `subscriptionsv2.get`으로 즉시 재조회하여 변경사항을 반영합니다. (`/api/payments/subscriptions`, `/api/usage/subscriptions` 별칭 지원)",
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "quotaKey", in: "query", required: false, schema: { type: "string", example: "default" } },
            { name: "refreshPlay", in: "query", required: false, schema: { type: "boolean", default: false } },
            { name: "includeToken", in: "query", required: false, schema: { type: "boolean", default: false } },
          ],
          responses: {
            200: { description: "구독 상태 조회 성공 (`isSubscribed`, `subscriptionStatus`, `subscription`, `subscriptions[]`, `changed`, `changes[]`, `quotas[]`)" },
            401: { description: "로그인 필요" },
          },
        },
      },
      "/api/iap/subscriptions/sync": {
        post: {
          tags: ["System"],
          operationId: "syncUserSubscriptions",
          summary: "앱 실행 시 감지된 구독 상태 변경 동기화 (Play 검증 + DB/권한 반영)",
          description:
            "안드로이드 앱 실행 단계에서 조회한 구독 구매 목록(`purchases[]` 또는 `purchaseTokens[]`)이나 변경이 감지된 단일 `purchaseToken`을 받아 Google Play `subscriptionsv2.get`으로 서버 재검증 후 `user_subscriptions`, `iap_purchases`, `user_usage_quotas`를 한 번에 동기화합니다. 활성 구독이 0건으로 변한 경우 빈 배열 `purchases: []`를 보내면 `reconcileMissing=true`(배열 입력 시 기본값)가 동작해 백엔드에 저장돼 있던 기존 활성 토큰을 Play API로 재확인한 뒤 만료·일시정지·보류·회수 시 `isSubscribed=false` 및 무제한 권한 해제를 반영합니다. 해지 예약(`SUBSCRIPTION_STATE_CANCELED` + 미래 `expiryTime`)은 `subscriptionStatus: 'canceled_active'`, `willCancelAtExpiry: true`로 만료 시각까지 권한을 유지하고, 미확정(`acknowledgementState != ACKNOWLEDGED`) 활성 구독은 자동 `acknowledge`를 수행합니다. (`/api/payments/subscriptions/sync`, `/api/usage/subscriptions/sync` 별칭 지원)",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    purchases: {
                      type: "array",
                      maxItems: 50,
                      description: "안드로이드 queryPurchasesAsync(SUBS) 결과 배열 (활성 구독 없음 시 빈 배열 [] 전달 가능)",
                      items: {
                        type: "object",
                        required: ["purchaseToken"],
                        properties: {
                          purchaseToken: { type: "string" },
                          sku: { type: "string" },
                          productId: { type: "string" },
                          orderId: { type: "string" },
                        },
                      },
                    },
                    purchaseTokens: {
                      type: "array",
                      maxItems: 50,
                      items: { type: "string" },
                    },
                    purchaseToken: { type: "string", description: "단일 구독 토큰 동기화 시 사용" },
                    sku: { type: "string" },
                    orderId: { type: "string" },
                    reconcileMissing: {
                      type: "boolean",
                      description: "배열(`purchases`/`purchaseTokens`) 전달 시 기본 true. 제출 목록에 없는 기존 DB 활성 토큰을 Google Play로 재검증해 만료/해지를 반영",
                    },
                    autoAcknowledge: { type: "boolean", default: true },
                    includeToken: { type: "boolean", default: false },
                    source: { type: "string", example: "app_launch_sync" },
                    reason: { type: "string", example: "web_state_change_detected" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "구독 동기화 완료 (`changed`, `changes[]`, `isSubscribed`, `subscriptionStatus`, `subscription`, `subscriptions[]`, `summary`, `results[]`, `quotas[]`)" },
            400: { description: "요청 형식 오류 또는 토큰 50건 초과" },
            401: { description: "로그인 필요" },
            409: { description: "다른 계정에 이미 귀속된 구독 결제 토큰 (`PURCHASE_TOKEN_OWNED_BY_OTHER_USER`)" },
          },
        },
      },
      "/api/iap/purchases": {
        get: {
          tags: ["System"],
          operationId: "listUserIapPurchases",
          summary: "내 전체 구매 원장 및 환불 가능 여부 조회",
          description:
            "로그인 사용자 본인의 `iap_purchases` 단일 구매 원장 내역을 조회합니다. 각 구매 건마다 상품 사용 여부(`isUsed`, `usedCountAfterPurchase`) 및 잔여 이용 횟수를 기준으로 계산된 환불 가능 여부(`refundEligible`, `canRefund`, `refundStatus`, `refundIneligibleReason`, `refundMessage`, `grantedCount`, `grantType`, `quotaKey`, `refundedAt`)와 `summary.refundableCount`를 함께 반환합니다.",
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: "status",
              in: "query",
              required: false,
              schema: {
                type: "string",
                enum: ["all", "completed", "pending_payment", "pending_grant", "grant_failed", "canceled"],
                default: "all",
              },
            },
            {
              name: "productType",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["all", "inapp", "subscription"], default: "all" },
            },
            { name: "includeToken", in: "query", required: false, schema: { type: "boolean", default: true } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", default: 50, minimum: 1, maximum: 100 } },
            { name: "offset", in: "query", required: false, schema: { type: "integer", default: 0, minimum: 0 } },
          ],
          responses: {
            200: { description: "조회 성공 (`total`, `count`, `summary` with `refundableCount`, `purchases[]` with `refundEligible`/`canRefund`/`isUsed`/`refundIneligibleReason`/`refundMessage`)" },
            401: { description: "로그인 필요" },
          },
        },
      },
      "/api/iap/purchases/unconsumed": {
        get: {
          tags: ["System"],
          operationId: "listUserUnconsumedPurchases",
          summary: "내 미소비 결제 내역 조회",
          description:
            "로그인 사용자의 결제 반영 기록 중 Google Play 소비(consume)가 완료되지 않은 내역을 조회합니다. `?refreshPlay=true` 전달 시 Google Play Developer API로 최대 20건의 `consumptionState`를 실시간 조회하여 DB에 갱신합니다. (`/api/payments/unconsumed`, `/api/usage/unconsumed` 별칭 지원)",
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "quotaKey", in: "query", required: false, schema: { type: "string", example: "default" } },
            { name: "productType", in: "query", required: false, schema: { type: "string", enum: ["inapp", "subscription", "all"], default: "inapp" } },
            { name: "includeConsumed", in: "query", required: false, schema: { type: "boolean", default: false } },
            { name: "includeToken", in: "query", required: false, schema: { type: "boolean", default: true } },
            { name: "refreshPlay", in: "query", required: false, schema: { type: "boolean", default: false } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", default: 50, minimum: 1, maximum: 100 } },
          ],
          responses: {
            200: { description: "조회 성공 (`summary`, `purchases[]`, `quotas[]`)" },
            401: { description: "로그인 필요" },
          },
        },
        post: {
          tags: ["System"],
          operationId: "checkUnconsumedPurchaseTokens",
          summary: "purchaseToken 목록 기반 Google Play 미소비 결제 일괄 조회 및 원장 동기화",
          description:
            "앱에서 `queryPurchasesAsync()` 등으로 획득한 `purchaseTokens` 또는 `purchases` 목록(최대 20건)을 전달받아 Google Play API로 실시간 검증하고, 스토어 캐시 동기화(`reason: 'query' | 'item_already_owned' | 'resume_sync'`) 여부를 포함한 모든 검증 결과를 `purchaseToken`/`orderId` 기준으로 메인 구매 원장(`iap_purchases`)에 Upsert 저장한 뒤 소비 여부(`isConsumed`, `consumptionStatus`), DB 지급 여부(`alreadyGranted`, `grantedToCurrentUser`, `needsGrant`), 적용 규칙(`usageLimit`)을 반환합니다. (`/api/payments/unconsumed`, `/api/usage/unconsumed` 별칭 지원)",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    purchaseTokens: { type: "array", items: { type: "string" }, maxItems: 20 },
                    purchases: {
                      type: "array",
                      maxItems: 20,
                      items: {
                        type: "object",
                        required: ["purchaseToken"],
                        properties: {
                          purchaseToken: { type: "string" },
                          sku: { type: "string" },
                          orderId: { type: "string" },
                          productType: { type: "string", enum: ["inapp", "subscription", "auto"] },
                          reason: { type: "string", enum: ["query", "item_already_owned", "resume_sync"] },
                          source: { type: "string" },
                        },
                      },
                    },
                    productType: { type: "string", enum: ["inapp", "subscription", "auto"], default: "inapp" },
                    reason: { type: "string", enum: ["query", "item_already_owned", "resume_sync"], description: "스토어 캐시 동기화 사유" },
                    source: { type: "string", description: "저장 출처 식별자(미지정 시 reason 기반 자동 생성)" },
                    includeConsumed: { type: "boolean", default: false },
                    includeRule: { type: "boolean", default: true },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "일괄 조회 성공 (`summary`, `purchases[]`)" },
            400: { description: "토큰 누락 또는 20건 초과" },
            401: { description: "로그인 필요" },
          },
        },
      },
      "/api/admin/iap/purchases": {
        get: {
          tags: ["System"],
          operationId: "adminListPurchaseHistory",
          summary: "[관리자] 전체 결제(구매) 내역 조회 (메인 원장 통합 조회)",
          description:
            "전체 또는 특정 사용자(`userKey`)의 메인 구매 원장(`iap_purchases`) 전체를 기준으로 지급 로그(`user_usage_quota_logs`)를 결합하여 일관되게 조회합니다. 스토어 캐시 동기화(`query`, `item_already_owned`, `resume_sync`), 일반 결제 검증, 지급 대기(`pending_grant`), 승인 대기(`pending_payment`), 지급 완료(`completed`), 취소(`canceled`) 건을 모두 포함하며 `testPurchase`, `canConsume`, `consumedWithoutGrant`, `summary.testPurchaseCount` 및 `refreshPlay=true`를 지원합니다.",
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "userKey", in: "query", required: false, schema: { type: "string" } },
            { name: "quotaKey", in: "query", required: false, schema: { type: "string" } },
            { name: "productType", in: "query", required: false, schema: { type: "string", enum: ["inapp", "subscription", "all"], default: "all" } },
            { name: "status", in: "query", required: false, schema: { type: "string", enum: ["all", "unconsumed", "consumed", "unacknowledged", "failed", "pending_grant", "pending_payment", "completed", "canceled"], default: "all" } },
            { name: "includePendingGrant", in: "query", required: false, schema: { type: "boolean", default: true } },
            { name: "includeToken", in: "query", required: false, schema: { type: "boolean", default: false } },
            { name: "refreshPlay", in: "query", required: false, schema: { type: "boolean", default: false } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", default: 50, minimum: 1, maximum: 100 } },
            { name: "offset", in: "query", required: false, schema: { type: "integer", default: 0, minimum: 0 } },
          ],
          responses: {
            200: { description: "조회 성공 (`summary` with `testPurchaseCount`, `hasMore`, `purchases[]`)" },
            400: { description: "잘못된 `quotaKey` 형식" },
            401: { description: "관리자 인증 필요" },
          },
        },
        delete: {
          tags: ["System"],
          operationId: "adminDeletePurchaseHistory",
          summary: "[관리자] 결제(구매) 내역 삭제 (단건/일괄, Play 소비 연동 옵션 지원)",
          description:
            "`logIds`(음수 ID는 `pending_grant`), `pendingIds`, `purchaseIds`(`iap_purchases.id`), `purchaseTokens`, `orderId` 조건으로 구매 내역을 삭제합니다. `consumeOnPlay=true`를 전달하면 D1 삭제 전에 Google Play `:consume`을 먼저 시도합니다(`consumeCanceled=true` 기본값으로 취소 건도 Play 소비 시도 후 거부 시 DB 삭제는 계속 진행). `consumeOnPlay=false` 상태에서 미소비 건을 삭제하면 응답에 `stillUnconsumedCount`와 `unconsumedWarning`을 반환합니다. `adjustQuota=true`를 전달하면 지급된 횟수도 함께 차감 롤백합니다.",
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "logId", in: "query", required: false, schema: { type: "integer" } },
            { name: "purchaseId", in: "query", required: false, schema: { type: "integer" } },
            { name: "purchaseToken", in: "query", required: false, schema: { type: "string" } },
            { name: "orderId", in: "query", required: false, schema: { type: "string" } },
            { name: "userKey", in: "query", required: false, schema: { type: "string" } },
            { name: "adjustQuota", in: "query", required: false, schema: { type: "boolean", default: false } },
            { name: "consumeOnPlay", in: "query", required: false, schema: { type: "boolean", default: false }, description: "true면 DB 삭제 전 Google Play :consume 선행 시도" },
            { name: "consumeCanceled", in: "query", required: false, schema: { type: "boolean", default: true }, description: "consumeOnPlay=true일 때 CANCELED 상태 건도 Play :consume 시도 여부" },
          ],
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    logIds: { type: "array", items: { type: "integer" } },
                    logId: { type: "integer" },
                    pendingIds: { type: "array", items: { type: "integer" } },
                    purchaseIds: { type: "array", items: { type: "integer" } },
                    purchaseTokens: { type: "array", items: { type: "string" } },
                    purchaseToken: { type: "string" },
                    orderId: { type: "string" },
                    userKey: { type: "string" },
                    adjustQuota: { type: "boolean", default: false },
                    consumeOnPlay: { type: "boolean", default: false },
                    consumeCanceled: { type: "boolean", default: true },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "삭제 성공 (`deletedCount`, `deletedIds`, `deletedPurchases`, `playConsumeResults`, `stillUnconsumedCount`, `unconsumedWarning`, `quotaAdjusted`, `adjustedQuotas`)" },
            400: { description: "삭제 대상 조건(`logIds`, `pendingIds`, `purchaseIds`, `purchaseTokens`, `orderId`) 누락" },
            401: { description: "관리자 인증 필요" },
            404: { description: "삭제할 결제 내역을 찾을 수 없음 (`PURCHASE_LOG_NOT_FOUND`)" },
          },
        },
      },
      "/api/admin/iap/purchases/delete": {
        post: {
          tags: ["System"],
          operationId: "adminDeletePurchaseHistoryPost",
          summary: "[관리자] 결제(구매) 내역 삭제 (POST 별칭)",
          description: "`DELETE /api/admin/iap/purchases`와 동일하게 동작하는 POST 별칭입니다. DELETE body 전송이 제한되는 클라이언트에서 사용합니다.",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    logIds: { type: "array", items: { type: "integer" } },
                    logId: { type: "integer" },
                    pendingIds: { type: "array", items: { type: "integer" } },
                    purchaseIds: { type: "array", items: { type: "integer" } },
                    purchaseTokens: { type: "array", items: { type: "string" } },
                    purchaseToken: { type: "string" },
                    orderId: { type: "string" },
                    userKey: { type: "string" },
                    adjustQuota: { type: "boolean", default: false },
                    consumeOnPlay: { type: "boolean", default: false },
                    consumeCanceled: { type: "boolean", default: true },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "삭제 성공" },
            400: { description: "삭제 대상 조건 누락" },
            401: { description: "관리자 인증 필요" },
            404: { description: "삭제할 결제 내역 없음" },
          },
        },
      },
      "/api/admin/iap/purchases/cleanup": {
        post: {
          tags: ["System"],
          operationId: "adminCleanupPurchases",
          summary: "[관리자] 체크박스 선택 결제 일괄 정리 (횟수 미지급 단독 소비 및 취소 건 Play 소비 시도 후 DB 정리)",
          description:
            "관리자 UI에서 체크박스로 선택한 결제 건(`logIds`, `pendingIds`, `purchaseIds`, `purchaseTokens`, `orderId`)을 일괄 정리합니다. 기본 동작(`consumeOnly=true`, `consumeCanceled=true`)은 이용 횟수를 지급하지 않고 Google Play `:consume`만 단독 실행하며, 이미 취소·환불(`CANCELED`)된 건도 먼저 Google Play `:consume`을 시도한 뒤 Google Play가 거부(400/404/410)하면 `dbActionOnCanceledFail`('delete' | 'mark_canceled') 설정에 따라 D1에서 안전하게 정리합니다. `PENDING` 상태 건은 자동 보호(skip)됩니다.",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    logIds: { type: "array", items: { type: "integer" }, maxItems: 50, description: "지급 로그 ID(양수) 또는 pending_grant 음수 ID" },
                    pendingIds: { type: "array", items: { type: "integer" }, maxItems: 50 },
                    purchaseIds: { type: "array", items: { type: "integer" }, maxItems: 50, description: "iap_purchases 테이블 PK ID" },
                    purchaseTokens: { type: "array", items: { type: "string" }, maxItems: 50 },
                    orderId: { type: "string" },
                    userKey: { type: "string" },
                    statusFilter: { type: "string", enum: ["all", "unconsumed", "pending_grant", "canceled"], default: "all", description: "명시적 ID/토큰 미지정 시 조회 대상 필터" },
                    consumeOnly: { type: "boolean", default: true, description: "true: 이용 횟수 지급 없이 Google Play :consume만 단독 실행" },
                    consumeCanceled: { type: "boolean", default: true, description: "true: CANCELED/환불 건도 먼저 Google Play :consume을 시도한 뒤 실패 시 DB 정리로 폴백 (별칭: attemptPlayConsumeOnCanceled, attemptCanceledConsume)" },
                    deleteOnPlaySuccess: { type: "boolean", default: false, description: "true: Play :consume 성공 후 D1 기록까지 함께 삭제 (false면 CONSUMED 상태로 D1 동기화 유지)" },
                    dbActionOnCanceledFail: { type: "string", enum: ["delete", "mark_canceled"], default: "delete", description: "취소 건 Play :consume 거부 시 D1 처리 방식 ('delete': DB 삭제, 'mark_canceled': status='canceled'로 유지)" },
                    adjustQuota: { type: "boolean", default: false, description: "D1 삭제 시 이미 지급된 이용 횟수가 있다면 함께 차감 롤백할지 여부" },
                    limit: { type: "integer", default: 20, minimum: 1, maximum: 50 },
                    dryRun: { type: "boolean", default: false },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "정리 결과 반환 (`summary`, `results[]`, `playErrors[]`, `deletedCount`, `deletedIds`, `quotaAdjusted`)" },
            400: { description: "잘못된 옵션" },
            401: { description: "관리자 인증 필요" },
          },
        },
      },
      "/api/admin/iap/purchases/{logId}": {
        delete: {
          tags: ["System"],
          operationId: "adminDeletePurchaseHistoryById",
          summary: "[관리자] 결제(구매) 내역 단건 삭제",
          description: "로그 ID(`logId`)로 특정 결제 내역을 삭제합니다. (`/api/admin/iap/purchases/unconsumed/{logId}` 별칭 지원). `adjustQuota=true`를 주면 지급 횟수도 함께 차감합니다.",
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "logId", in: "path", required: true, schema: { type: "integer" } },
            { name: "adjustQuota", in: "query", required: false, schema: { type: "boolean", default: false } },
          ],
          responses: {
            200: { description: "삭제 성공 (`deletedCount: 1`)" },
            401: { description: "관리자 인증 필요" },
            404: { description: "해당 ID의 결제 내역을 찾을 수 없음" },
          },
        },
      },
      "/api/admin/iap/purchases/unconsumed": {
        get: {
          tags: ["System"],
          operationId: "adminListUnconsumedPurchases",
          summary: "[관리자] 미소비 결제 내역 조회 (미지급 건 포함)",
          description: "전체 또는 특정 사용자(`userKey`)의 미소비 결제 내역을 조회합니다. `alreadyGranted: false` 상태의 미지급 동기화 건(`pending_grant`)도 함께 포함되며 각 항목에 `testPurchase`, `canConsume`, `summary.testPurchaseCount`를 제공합니다. 기본값으로 `purchaseToken`은 마스킹됩니다.",
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "userKey", in: "query", required: false, schema: { type: "string" } },
            { name: "quotaKey", in: "query", required: false, schema: { type: "string" } },
            { name: "productType", in: "query", required: false, schema: { type: "string", enum: ["inapp", "subscription", "all"], default: "inapp" } },
            { name: "includeConsumed", in: "query", required: false, schema: { type: "boolean", default: false } },
            { name: "includePendingGrant", in: "query", required: false, schema: { type: "boolean", default: true } },
            { name: "includeToken", in: "query", required: false, schema: { type: "boolean", default: false } },
            { name: "refreshPlay", in: "query", required: false, schema: { type: "boolean", default: false } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", default: 50, minimum: 1, maximum: 100 } },
          ],
          responses: {
            200: { description: "조회 성공 (`summary` with `testPurchaseCount`, `purchases[]`)" },
            401: { description: "관리자 인증 필요" },
          },
        },
      },
      "/api/iap/purchases/consume": {
        post: {
          tags: ["System"],
          operationId: "consumeGooglePlayPurchase",
          summary: "Google Play 일회성 결제 소비(consume) 요청 및 DB 상태 갱신",
          description:
            "로그인 사용자의 일회성(`inapp`) 결제 건을 Google Play Developer API(`:consume`)로 소비 처리하고 DB `meta_json`에 `consumptionState`, `acknowledgementState`, `consumedAt`을 갱신합니다. 소비는 확정(acknowledge)을 포함합니다. (`/api/payments/consume`, `/api/usage/purchase/consume` 별칭 지원)",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["purchaseToken"],
                  properties: {
                    purchaseToken: { type: "string" },
                    sku: { type: "string", description: "선택(생략 시 DB 지급 로그 또는 Play 검증 결과에서 자동 확인)" },
                    productId: { type: "string", description: "sku 별칭" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "소비 처리(또는 이미 소비된 상태 동기화) 성공" },
            400: { description: "토큰 누락 또는 Google Play 소비 실패" },
            401: { description: "로그인 필요" },
            409: { description: "다른 계정으로 반영된 결제 토큰" },
          },
        },
      },
      "/api/iap/purchases/acknowledge": {
        post: {
          tags: ["System"],
          operationId: "acknowledgeGooglePlayPurchase",
          summary: "Google Play 결제 확정(acknowledge) 요청 및 DB 상태 갱신",
          description:
            "로그인 사용자의 일회성/구독 결제 건을 Google Play Developer API(`:acknowledge`)로 확정 처리하고 DB `meta_json` 상태를 갱신합니다. (`/api/payments/acknowledge` 별칭 지원)",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["purchaseToken"],
                  properties: {
                    purchaseToken: { type: "string" },
                    sku: { type: "string" },
                    productId: { type: "string" },
                    productType: { type: "string", enum: ["inapp", "subscription", "auto"], default: "inapp" },
                    developerPayload: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "확정 처리(또는 이미 확정된 상태 동기화) 성공" },
            400: { description: "토큰 누락 또는 Google Play 확정 실패" },
            401: { description: "로그인 필요" },
            409: { description: "다른 계정으로 반영된 결제 토큰" },
          },
        },
      },
      "/api/iap/purchases/refund": {
        post: {
          tags: ["System"],
          operationId: "requestGooglePlayPurchaseRefund",
          summary: "구매 내역 환불 요청 (미사용 상품 검증 + Google Play 환불/회수 + 이용 권한 롤백)",
          description:
            "로그인 사용자가 본인 구매 목록의 결제 건(`purchaseId`, `purchaseToken`, 또는 `orderId`)에 대해 환불을 요청합니다. 구매 이후 이용 이력(`isUsed`)이 있거나 잔여 이용 횟수가 지급 횟수보다 부족하면 409(`ALREADY_USED`, `INSUFFICIENT_REMAINING_QUOTA`)로 환불이 거부됩니다. 환불 가능 건은 동시 요청/이용 경쟁을 차단한 뒤 Google Play Developer API(`orders/{orderId}:refund?revoke=true` 또는 구독 `:revoke`)로 환불을 처리하고, 지급된 이용 권한(횟수 차감 또는 무제한 해제)을 회수하며 원장을 `canceled` 상태로 갱신합니다. (`/api/payments/refund`, `/api/usage/refund` 별칭 지원)",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    purchaseId: { type: "integer", description: "iap_purchases 항목 ID (`GET /api/iap/purchases`의 `id`)" },
                    purchaseToken: { type: "string", description: "Google Play purchaseToken (purchaseId 미지정 시)" },
                    orderId: { type: "string", description: "Google Play 주문 번호 (purchaseId/purchaseToken 미지정 시)" },
                    reason: { type: "string", description: "환불 사유 (선택, 최대 200자)", default: "user_requested" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "환불 요청 성공 (`refunded: true`, `purchase`, `quota`, `refundLog`)" },
            400: { description: "대상 식별자 누락, orderId 누락(`MISSING_ORDER_ID`), 또는 Google Play 환불 거부" },
            401: { description: "로그인 필요" },
            403: { description: "타인 소유의 구매 내역 접근 차단 (`FORBIDDEN`)" },
            404: { description: "구매 내역을 찾을 수 없음 (`PURCHASE_NOT_FOUND`)" },
            409: { description: "이미 사용한 상품(`ALREADY_USED`), 잔여 횟수 부족(`INSUFFICIENT_REMAINING_QUOTA`), 이미 환불됨(`ALREADY_REFUNDED`), 승인 대기(`PURCHASE_PENDING`), 또는 처리 중(`REFUND_IN_PROGRESS`)" },
            502: { description: "Google Play 환불 API 호출 실패 (회수된 이용 권한은 자동 복구됨)" },
          },
        },
      },
      "/api/iap/rtdn": {
        post: {
          tags: ["System"],
          operationId: "handleGooglePlayRtdn",
          summary: "Google Play 실시간 개발자 알림 (RTDN) 수신 및 자동 지급 Webhook",
          description:
            "Google Cloud Pub/Sub Push 또는 직접 전달된 Google Play RTDN 메시지를 수신합니다. ONE_TIME_PRODUCT_PURCHASED 또는 구독 승인 이벤트가 수신되면 대기 중인 결제 건을 검증하여 유저 계정에 쿼터를 자동 지급하고 Google Play에 소비(:consume) 또는 확정(acknowledge)을 완료합니다.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    message: {
                      type: "object",
                      description: "Google Cloud Pub/Sub Push envelope",
                      properties: {
                        data: { type: "string", description: "Base64 encoded JSON string" },
                        messageId: { type: "string" },
                        publishTime: { type: "string" },
                      },
                    },
                    oneTimeProductNotification: { type: "object", description: "일회성 상품 알림 페이로드" },
                    subscriptionNotification: { type: "object", description: "구독 알림 페이로드" },
                    testNotification: { type: "object", description: "Google Play 테스트 알림" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "RTDN 알림 수신 및 처리 성공 (Pub/Sub 재시도 방지 200 OK)" },
            400: { description: "잘못된 페이로드" },
            500: { description: "서버 처리 오류" },
          },
        },
      },
      "/api/admin/iap/purchases/consume": {
        post: {
          tags: ["System"],
          operationId: "adminConsumeUnconsumedPurchases",
          summary: "[관리자] 미소비 결제 Google Play 일괄 소비/확정 처리",
          description:
            "D1에 저장된 미소비 결제 건(`inapp`)을 Google Play에 실시간 상태 확인 후 `:consume` 또는 `:acknowledge` 처리하고 DB(`iap_purchases`, `user_usage_quota_logs`)를 갱신합니다. `consumeOnly: true`는 횟수 지급 없이 소비만 단독 실행하며(`grantPending: true`와 동시 사용 불가), `consumeCanceled: true`를 전달하면 취소(`CANCELED`) 상태 건에 대해서도 먼저 Google Play `:consume`을 시도합니다. `grantPending: true`를 전달하면 미지급(`pending_grant`) 건도 규칙 검증 후 먼저 횟수를 지급한 뒤 소비/확정 처리합니다.",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    mode: { type: "string", enum: ["consume", "acknowledge", "both"], default: "consume", description: "both: 미확정(acknowledge) 및 미소비(consume) 상태를 모두 확인해 누락된 단계를 처리" },
                    dryRun: { type: "boolean", default: false },
                    grantPending: { type: "boolean", default: false, description: "true면 미지급(pending_grant) 건도 먼저 횟수 지급 후 소비/확정 처리" },
                    consumeOnly: { type: "boolean", default: false, description: "true면 이용 횟수 지급 없이 Google Play 소비/확정만 단독 실행 (`grantPending: true`와 동시 지정 시 400 오류)" },
                    consumeCanceled: { type: "boolean", default: false, description: "true면 CANCELED 상태 건도 Google Play :consume 시도 대상에 포함 (별칭: attemptCanceledConsume, includeCanceled)" },
                    userKey: { type: "string" },
                    logIds: { type: "array", items: { type: "integer" }, maxItems: 50 },
                    pendingIds: { type: "array", items: { type: "integer" }, maxItems: 50 },
                    purchaseIds: { type: "array", items: { type: "integer" }, maxItems: 50 },
                    purchaseTokens: { type: "array", items: { type: "string" }, maxItems: 50 },
                    limit: { type: "integer", default: 20, minimum: 1, maximum: 50 },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "일괄 처리 결과 반환 (`summary`, `results[]`)" },
            400: { description: "잘못된 옵션 조합 (`INVALID_OPTIONS`)" },
            401: { description: "관리자 인증 필요" },
          },
        },
      },
      "/api/iap/purchases/sync": {
        post: {
          tags: ["System"],
          operationId: "syncGooglePlayPurchaseToken",
          summary: "Google Play purchaseToken 기반 단일 구매/구독 원장 동기화 및 멱등 지급 API",
          description:
            "프론트엔드/앱 캐시에서 읽은 미전송 `purchaseToken`을 입력받아 Google Play Developer API로 실제 상태를 실시간 조회하고, `iap_purchases` 단일 구매 원장 및 구독(`productType=subscription`)인 경우 `user_subscriptions` 테이블까지 함께 upsert/동기화합니다. 구독 갱신 시 `unlimited_expires_at`을 연장하고, 해지 예약(`SUBSCRIPTION_STATE_CANCELED` + 미래 만료시각)은 만료일까지 구독 권한을 유지하며, 만료/보류/일시정지/취소 상태인 경우 비활성(`canceled`)으로 동기화합니다. (`/api/iap/purchase/sync`, `/api/payments/sync` 별칭 지원)",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["purchaseToken"],
                  properties: {
                    purchaseToken: { type: "string" },
                    sku: { type: "string" },
                    orderId: { type: "string" },
                    productType: { type: "string", enum: ["auto", "inapp", "subscription"], default: "auto" },
                    reason: { type: "string", enum: ["query", "item_already_owned", "resume_sync"] },
                    source: { type: "string", default: "client_sync" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "구매 토큰 동기화 성공 및 지급 결과 반환" },
            400: { description: "토큰 누락 또는 검증 실패" },
            401: { description: "로그인 필요" },
            409: { description: "다른 계정으로 이미 반영된 결제 토큰" },
          },
        },
      },
      "/api/iap/verify": {
        post: {
          tags: ["System"],
          operationId: "verifyGooglePlayPurchaseToken",
          summary: "Google Play purchaseToken 서버 검증, 원장 Upsert 동기화 및 실제 결제 옵션 조회",
          description:
            "프론트엔드/앱에서 받은 `purchaseToken`으로 Google Play Developer API(`purchases.productsv2.get`, `purchases.subscriptionsv2.get`, legacy `purchases.products.get`)를 조회하고, 스토어 캐시 동기화(`reason: 'query' | 'item_already_owned' | 'resume_sync'`) 여부를 포함해 결과를 `iap_purchases` 메인 원장에 Upsert 저장한 뒤 선택 옵션 및 적용 규칙(`usageLimit`)을 반환합니다. (`/api/iap/purchase/verify`, `/api/payments/verify`, `/api/usage/verify` 별칭 지원)",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["purchaseToken"],
                  properties: {
                    purchaseToken: { type: "string" },
                    sku: { type: "string", description: "선택(미전달 시 Play Store 응답에서 자동 확인)" },
                    productId: { type: "string", description: "sku 별칭" },
                    orderId: { type: "string", description: "보조 주문 ID(order_id 매칭 fallback 지원)" },
                    productType: { type: "string", enum: ["auto", "inapp", "subscription"], default: "auto" },
                    reason: { type: "string", enum: ["query", "item_already_owned", "resume_sync"] },
                    source: { type: "string" },
                    strict: { type: "boolean", default: true, description: "false면 미완료/만료 상태도 402 대신 조회 결과 반환" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "결제 정보 및 선택 옵션 조회/동기화 성공" },
            400: { description: "토큰 누락 또는 Google Play 검증/SKU 불일치" },
            401: { description: "로그인 필요" },
            402: { description: "결제/구독이 완료/활성 상태가 아님" },
          },
        },
      },
      "/api/iap/quota/grant": {
        post: {
          tags: ["System"],
          operationId: "grantUserUsageQuota",
          summary: "결제 완료 후 상품·옵션 규칙에 따른 이용 횟수 지급",
          description:
            "Google Play 결제 토큰을 서버에서 검증(`productsv2` / `subscriptionsv2` / legacy `products`)한 뒤, 구매 상품에 옵션(`purchaseOptionId` 또는 `basePlanId`)이 있는 경우 옵션 ID(`상품ID:옵션ID` → `옵션ID` → 옵션 `-숫자`)로 규칙을 우선 찾고, 옵션이 없는 경우 상품 ID(`sku`)로 규칙을 찾아 이용 횟수 또는 무제한 권한을 지급하며 `iap_purchases` 메인 원장에도 동일하게 Upsert 저장합니다. 지급 완료 직후 자동으로 Google Play 소비(`inapp` → `:consume`) 또는 확정(`subscription` → `:acknowledge`)을 호출하며, 일시적 실패 시에도 `purchaseToken`과 `playFinalizeStatus: 'failed'`를 DB에 남겨 관리자/사용자가 재시도할 수 있습니다. (`autoFinalize: false`로 자동 호출 비활성화 가능, 별칭 `/api/payments/complete`, `/api/usage/grant`)",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["purchaseToken"],
                  properties: {
                    sku: { type: "string", example: "quiz_pack_10", description: "선택(미전달 시 purchaseToken 검증 결과에서 자동 확인)" },
                    productId: { type: "string", description: "sku 별칭" },
                    productType: { type: "string", enum: ["inapp", "subscription", "auto"], default: "inapp" },
                    purchaseToken: { type: "string" },
                    orderId: { type: "string" },
                    reason: { type: "string", enum: ["query", "item_already_owned", "resume_sync"] },
                    source: { type: "string" },
                    idempotencyKey: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "지급 성공 (재요청 시 alreadyProcessed: true)" },
            400: { description: "규칙 미등록 또는 토큰 누락/검증 실패" },
            401: { description: "로그인 필요" },
            402: { description: "결제/구독이 활성 완료 상태가 아님" },
            409: { description: "이미 다른 계정에서 사용된 결제 토큰" },
          },
        },
      },
      "/api/iap/quota/consume": {
        post: {
          tags: ["System"],
          operationId: "consumeUserUsageQuota",
          summary: "사용자 이용 횟수 차감",
          description:
            "원자적 조건부 UPDATE로 잔여 횟수를 차감합니다. 활성 무제한 권한이 있는 경우 횟수를 차감하지 않고 `unlimited: true`로 통과합니다. 별칭 `/api/usage/consume` 지원.",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    quotaKey: { type: "string", default: "default" },
                    amount: { type: "integer", minimum: 1, maximum: 1000, default: 1 },
                    idempotencyKey: { type: "string" },
                    reason: { type: "string", example: "quiz_analysis" },
                    meta: { type: "object" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "차감 성공 (또는 무제한 통과)" },
            401: { description: "로그인 필요" },
            409: { description: "잔여 횟수 부족 (INSUFFICIENT_QUOTA)" },
          },
        },
      },
      "/api/admin/iap/rules": {
        get: {
          tags: ["Admin"],
          operationId: "adminListIapProductRules",
          summary: "[관리자] 상품별 이용 횟수 지급 규칙 목록 조회",
          security: [{ BearerAuth: [] }],
          responses: {
            200: { description: "규칙 목록 조회 성공" },
          },
        },
      },
      "/api/admin/iap/rules/{sku}": {
        put: {
          tags: ["Admin"],
          operationId: "adminUpsertIapProductRule",
          summary: "[관리자] 상품별 이용 횟수 지급 규칙 등록·수정",
          security: [{ BearerAuth: [] }],
          parameters: [{ name: "sku", in: "path", required: true, schema: { type: "string" } }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["grantType"],
                  properties: {
                    quotaKey: { type: "string", default: "default" },
                    grantType: { type: "string", enum: ["count", "unlimited_days", "unlimited_forever", "rtdn"] },
                    grantCount: { type: "integer", example: 10 },
                    unlimitedDays: { type: "integer", example: 30 },
                    isActive: { type: "boolean", default: true },
                    description: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "규칙 저장 성공" },
          },
        },
        delete: {
          tags: ["Admin"],
          operationId: "adminDeleteIapProductRule",
          summary: "[관리자] 상품별 이용 횟수 지급 규칙 삭제",
          security: [{ BearerAuth: [] }],
          parameters: [{ name: "sku", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            200: { description: "규칙 삭제 성공" },
            404: { description: "규칙 없음" },
          },
        },
      },
      "/api/admin/ad-mode": {
        get: {
          tags: ["Admin"],
          operationId: "adminGetAdModeConfig",
          summary: "[관리자] 광고 모드 및 광고 유형별 설정 조회",
          description:
            "현재 광고 모드 설정(`enabled`, `testMode`, `adTypes`, `effectiveAdTypes`, `supportedAdTypes`)을 조회합니다. 인메모리 캐시에서 우선 반환하며 `?fresh=true`로 D1 직접 조회가 가능합니다. (`/api/admin/ads/config`, `/api/admin/ad-config` 별칭 동일 지원)",
          parameters: [
            {
              name: "fresh",
              in: "query",
              required: false,
              schema: { type: "boolean", default: false },
            },
          ],
          responses: {
            200: { description: "광고 모드 조회 성공" },
            401: { description: "관리자 인증 실패" },
          },
        },
        put: {
          tags: ["Admin"],
          operationId: "adminUpdateAdModeConfig",
          summary: "[관리자] 광고 모드 전체 On/Off·테스트 모드·광고 유형별 설정 변경",
          description:
            "D1 `ad_mode_config`에 저장하고 현재 워커 인메모리 캐시에 즉시 반영합니다. `adTypes`는 전달된 키만 병합 업데이트됩니다. (`PATCH`, `POST` 및 `/api/admin/ads/config`, `/api/admin/ad-config` 별칭 동일 지원)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    enabled: { type: "boolean", description: "전체 광고 모드 On/Off" },
                    testMode: { type: "boolean", description: "구글 테스트 광고 모드 여부" },
                    adTypes: {
                      type: "object",
                      additionalProperties: { type: "boolean" },
                      description:
                        "광고 유형별 활성 여부 (banner, interstitial, rewarded, rewarded_interstitial, native, app_open 등)",
                    },
                  },
                },
                example: {
                  enabled: true,
                  testMode: false,
                  adTypes: {
                    banner: true,
                    interstitial: false,
                    rewarded: true,
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "광고 모드 저장 성공" },
            400: { description: "잘못된 요청 값" },
            401: { description: "관리자 인증 실패" },
          },
        },
        patch: {
          tags: ["Admin"],
          operationId: "adminPatchAdModeConfig",
          summary: "[관리자] 광고 모드 설정 부분 수정 (PUT과 동일)",
          responses: {
            200: { description: "광고 모드 저장 성공" },
            400: { description: "잘못된 요청 값" },
            401: { description: "관리자 인증 실패" },
          },
        },
        post: {
          tags: ["Admin"],
          operationId: "adminPostAdModeConfig",
          summary: "[관리자] 광고 모드 설정 저장 (PUT과 동일)",
          responses: {
            200: { description: "광고 모드 저장 성공" },
            400: { description: "잘못된 요청 값" },
            401: { description: "관리자 인증 실패" },
          },
        },
      },
      "/api/admin/fcm/status": {
        get: {
          tags: ["Admin"],
          operationId: "adminGetFcmStatus",
          summary: "[관리자] FCM 서비스 계정 연동 상태 및 오늘(KST) 미풀이 리마인더 대상 미리보기",
          description:
            "Firebase 서비스 계정 시크릿 설정 여부와 현재 시각 기준 KST 오늘 아직 문제를 풀지 않은 `today_question` 알림 동의 대상자 수/토큰 수를 확인합니다.",
          responses: {
            200: { description: "FCM 상태 조회 성공" },
            401: { description: "관리자 인증 실패" },
          },
        },
      },
      "/api/admin/fcm/run-reminders": {
        post: {
          tags: ["Admin"],
          operationId: "adminRunFcmReminders",
          summary: "[관리자] 오늘 미풀이 사용자 FCM 리마인더 즉시 실행 (또는 dryRun 미리보기)",
          description:
            "KST 오늘 날짜 기준 제출 0건이고 `today_question` 알림에 동의한 사용자의 활성 토큰으로 리마인더 푸시를 즉시 선별 발송합니다. 이미 오늘 리마인더를 받은 사용자는 자동 제외됩니다.",
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    dryRun: { type: "boolean", default: false, description: "true 시 실제 발송 없이 대상 수만 집계" },
                    limit: { type: "integer", default: 300, minimum: 1, maximum: 1000 },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "리마인더 발송/집계 완료" },
            401: { description: "관리자 인증 실패" },
          },
        },
      },
      "/api/admin/cache/status": {
        get: {
          tags: ["Admin"],
          operationId: "adminGetKvCacheStatus",
          summary: "[관리자] Cloudflare KV 캐시 바인딩 및 마지막 적재 상태 조회",
          description:
            "프론트엔드 관리자 화면에서 KV 바인딩 연결 여부(`kvBound`, `bindingName`), 기동 시 자동 KV 동기화 환경변수 설정(`startSyncToKvEnabled`: `IS_START_SYNC_TO_KV === \"true\"`), 마지막 적재 정보(`cache_meta`: `version`, `etag`, `serverUpdatedAt`, `questionsServerUpdatedAt`, `glossaryServerUpdatedAt`, `lastDeletedAt`, 문제/용어 건수, 실행자)를 D1 읽기 없이 확인합니다. (`Authorization: Bearer <Supabase JWT>` 관리자 토큰 필수). 일반 사용자 공개 메타 조회는 `GET /api/cache/meta`를 사용하세요.",
          responses: {
            200: {
              description: "KV 캐시 상태 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    kvBound: true,
                    bindingName: "CACHE_KV",
                    synced: true,
                    startSyncToKvEnabled: false,
                    keys: ["questions_bundle", "glossary_bundle", "cache_meta", "questions_deleted_log"],
                    meta: {
                      version: "v_1766576400000",
                      etag: "\"a1b2c3d4e5f60718\"",
                      updatedAt: "2026-12-24T09:00:00.000Z",
                      syncedQuestionsVersionNo: 2150,
                      syncedGlossaryVersionNo: 420,
                      serverUpdatedAt: "2026-12-24T09:00:00.000Z",
                      questionsServerUpdatedAt: "2026-12-24T09:00:00.000Z",
                      glossaryServerUpdatedAt: "2026-12-24T08:45:00.000Z",
                      lastDeletedAt: "2026-12-24T08:55:00.000Z",
                      questionsCount: 2000,
                      glossaryCount: 350,
                      syncedBy: "admin-user-uuid",
                      trigger: "admin_manual",
                      bindingName: "CACHE_KV",
                    },
                  },
                },
              },
            },
            401: { description: "관리자 인증 실패 (Bearer JWT 누락 또는 만료)" },
            403: { description: "관리자 권한 없음" },
            500: { description: "상태 조회 오류" },
          },
        },
      },
      "/api/admin/cache/sync-kv": {
        post: {
          tags: ["Admin"],
          operationId: "adminSyncKvCache",
          summary: "[관리자] D1 문제·용어 전체 번들을 Cloudflare KV에 수동 적재",
          description:
            "프론트엔드 관리자 화면에서 호출하는 수동 KV 캐시 동기화 API입니다. D1의 전체 퀴즈 문제(사용자 제출 필드 제외)와 전체 용어 사전(200건 단위 자동 페이지네이션)을 읽어 연결된 KV 네임스페이스(`CACHE_KV` 등 자동 감지)에 `questions_bundle`, `glossary_bundle`, `cache_meta` 키로 적재하며(`syncedVersionNo` 포함), 이전 KV 문제 번들 대비 D1에서 삭제된 ID가 있으면 `questions_deleted_log`도 자동 갱신합니다. (평상시 문제·학습정보·용어 CRUD 및 배치 실행 중에는 KV 쓰기가 발생하지 않으며 이 동기화 호출 시에만 KV에 기록됩니다. `Authorization: Bearer <Supabase JWT>` 관리자 토큰 필수)",
          responses: {
            200: {
              description: "KV 캐시 적재 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    message: "KV 캐시 적재가 성공적으로 완료되었습니다.",
                    kvBound: true,
                    bindingName: "CACHE_KV",
                    kvPutCount: 3,
                    version: "v_1766576400000",
                    etag: "\"a1b2c3d4e5f60718\"",
                    syncedAt: "2026-12-24T09:00:00.000Z",
                    syncedQuestionsVersionNo: 2150,
                    syncedGlossaryVersionNo: 420,
                    serverUpdatedAt: "2026-12-24T09:00:00.000Z",
                    questionsServerUpdatedAt: "2026-12-24T09:00:00.000Z",
                    glossaryServerUpdatedAt: "2026-12-24T08:45:00.000Z",
                    lastDeletedAt: "2026-12-24T08:55:00.000Z",
                    questionsCount: 2000,
                    glossaryCount: 350,
                    syncedBy: "admin-user-uuid",
                    trigger: "admin_manual",
                  },
                },
              },
            },
            401: { description: "관리자 인증 실패 (Bearer JWT 누락 또는 만료)" },
            403: { description: "관리자 권한 없음" },
            503: { description: "KV 네임스페이스 바인딩 미연결" },
            500: { description: "D1 조회 또는 KV 적재 오류" },
          },
        },
      },
      "/api/admin/app-version/{id}": {
        delete: {
          tags: ["Admin"],
          operationId: "adminDeleteAppVersion",
          summary: "[관리자] 특정 버전 삭제",
          description:
            "지정한 ID의 버전 기록을 삭제합니다. 삭제된 버전이 활성 버전이었던 경우 가장 최근 버전이 자동으로 활성화됩니다.",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "integer" }, description: "버전 ID" },
          ],
          responses: {
            200: { description: "버전 삭제 성공" },
            401: {
              description: "관리자 인증 실패",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            404: {
              description: "버전을 찾을 수 없음",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
      },
      "/api/admin/glossary": {
        get: {
          tags: ["Admin"],
          operationId: "adminListGlossaryTerms",
          summary: "[관리자] 저장된 용어 사전 전체 목록 조회 및 검색 (KV 우선)",
          description: "기본적으로 KV `glossary_bundle`(60초 인메모리 캐시 포함)에서 목록과 통계를 계산하며, `?fresh=true` 전달 시 D1을 직접 조회합니다.",
          parameters: [
            { name: "search", in: "query", required: false, schema: { type: "string" } },
            { name: "category", in: "query", required: false, schema: { type: "string" } },
            { name: "source", in: "query", required: false, schema: { type: "string", enum: ["seed", "ai", "admin", "extracted"] } },
            { name: "status", in: "query", required: false, schema: { type: "string", enum: ["ready", "term_only", "all"] } },
            { name: "hasDescription", in: "query", required: false, schema: { type: "boolean" } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", default: 50 } },
            { name: "offset", in: "query", required: false, schema: { type: "integer", default: 0 } },
            { name: "fresh", in: "query", required: false, schema: { type: "boolean", default: false }, description: "true 시 KV 건너뛰고 D1 직접 조회" },
          ],
          responses: {
            200: { description: "용어 사전 목록 및 상태 통계(stats) 조회 성공" },
            401: { description: "관리자 인증 실패", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
        post: {
          tags: ["Admin"],
          operationId: "adminUpsertGlossaryTerm",
          summary: "[관리자] 용어 사전 항목 수동 등록/덮어쓰기 또는 용어명만 일괄 선등록",
          description:
            "전체 설명(`term`, `summary`, `meaning`)을 등록·수정하거나, `termOnly: true` 또는 `terms: [...]` 배열을 전달해 설명 없이 용어명만 먼저 등록할 수 있습니다.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    term: { type: "string" },
                    terms: { type: "array", items: { type: "string" }, description: "설명 없이 용어명만 일괄 선등록할 배열" },
                    termOnly: { type: "boolean", default: false, description: "true 시 summary/meaning 없이 용어명만 선등록" },
                    category: { type: "string" },
                    summary: { type: "string" },
                    meaning: { type: "string" },
                    easyExplanation: { type: "string" },
                    auctionPoint: { type: "string" },
                    example: { type: "string" },
                    relatedTerms: { type: "array", items: { type: "string" } },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: "용어 사전 항목 저장 또는 용어명 선등록 성공" },
            400: { description: "필수 필드 누락", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            401: { description: "관리자 인증 실패", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },
      "/api/admin/glossary/extract-from-questions": {
        post: {
          tags: ["Admin"],
          operationId: "adminExtractGlossaryTermsFromQuestions",
          summary: "[관리자] 지정 범위·개수 단위로 문제·학습 설명 용어 추출 및 선등록",
          description:
            "D1 `questions` 테이블의 주제, 본문, 보기, 해설, 학습 정보(`study_info`)를 스캔해 핵심 경매·법률 용어를 추출하고 설명 없는 상태(`term_only`)로 `glossary_terms`에 선등록합니다. `limit`(기본 5건, 1개/5개 등 지정 가능), `offset`, `no`(단일 번호), `fromNo`~`toNo`(번호 범위), `questionId`/`questionIds`, `category`로 처리 범위를 제한할 수 있으며, 이미 등록된 용어는 건너뛰고 응답의 `nextOffset`·`hasMore`로 이어서 실행할 수 있습니다.",
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    questionId: { type: "string", description: "단일 문항 ID만 추출할 경우 지정" },
                    questionIds: { type: "array", items: { type: "string" }, description: "특정 문항 ID 목록만 스캔할 경우 지정" },
                    no: { type: "integer", minimum: 1, description: "단일 문항 번호(no) 지정 (예: 15)" },
                    fromNo: { type: "integer", minimum: 1, description: "시작 문항 번호 (예: 1)" },
                    toNo: { type: "integer", minimum: 1, description: "종료 문항 번호 (예: 50)" },
                    category: { type: "string", enum: ["all", "essential", "anyone"], description: "카테고리 필터" },
                    sinceUpdatedAt: { type: "string", description: "이 시각(ISO 또는 UTC YYYY-MM-DD HH:MM:SS) 이후 수정 문항만 스캔" },
                    limit: { type: "integer", default: 5, minimum: 1, maximum: 500, description: "한 번에 처리할 문항 수 (예: 1개씩 또는 5개씩, 기본값 5)" },
                    offset: { type: "integer", default: 0, minimum: 0, description: "조회 시작 오프셋 (이전 응답의 nextOffset 사용)" },
                    dryRun: { type: "boolean", default: false, description: "true 시 DB에 저장하지 않고 추출된 용어 목록만 미리보기" },
                    fresh: { type: "boolean", default: false, description: "true 시 KV(questions_bundle/glossary_bundle)를 우회하고 D1을 직접 스캔" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "지정 범위 문항 용어 추출 및 선등록 완료 (nextOffset, hasMore, processedNos 포함)" },
            400: { description: "잘못된 범위 또는 개수 파라미터", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
            401: { description: "관리자 인증 실패", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },
      "/api/admin/glossary/{term}": {
        put: {
          tags: ["Admin"],
          operationId: "adminUpdateGlossaryTerm",
          summary: "[관리자] 용어 사전 항목 수정",
          parameters: [{ name: "term", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            200: { description: "용어 사전 항목 수정 성공" },
            401: { description: "관리자 인증 실패", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
        delete: {
          tags: ["Admin"],
          operationId: "adminDeleteGlossaryTerm",
          summary: "[관리자] 용어 사전 항목 삭제",
          parameters: [{ name: "term", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            200: { description: "용어 사전 항목 삭제 성공" },
            401: { description: "관리자 인증 실패", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          },
        },
      },
      "/api/admin/questions/generate-study-info": {
        post: {
          tags: ["Admin"],
          operationId: "batchGenerateStudyInfo",
          summary: "[관리자] 학습하기 정보(studyInfo) 누락 문항 일괄 AI 생성 및 저장",
          description:
            "기존 D1 DB 문항 중 `studyInfo`가 비어 있는 문항(최대 20개) 또는 지정한 `questionIds` 목록에 대해 Gemini AI로 학습하기 정보를 일괄 생성하고 D1 DB에 저장합니다. (관리자 인증 및 권한 필요)",
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    questionIds: {
                      type: "array",
                      items: { type: "string" },
                      description: "특정 문항 ID 목록만 대상으로 생성할 경우 지정 (선택, 최대 20개)",
                    },
                    limit: {
                      type: "integer",
                      minimum: 1,
                      maximum: 20,
                      default: 10,
                      description: "questionIds 미지정 시 누락 문항을 앞에서부터 처리할 개수 (기본 10개, 최대 20개)",
                    },
                    force: {
                      type: "boolean",
                      default: false,
                      description: "questionIds 지정 시 이미 studyInfo가 있는 문항도 덮어쓸지 여부",
                    },
                    model: {
                      type: "string",
                      description: "생성에 사용할 Gemini AI 모델 (선택)",
                      example: "gemini-3.5-flash-lite",
                    },
                    fresh: {
                      type: "boolean",
                      default: false,
                      description: "true 시 KV questions_bundle을 우회하고 D1에서 누락 문항을 직접 조회",
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "학습 정보 일괄 생성 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    dataSource: "db",
                    model: "gemini-3.5-flash-lite",
                    generatedCount: 5,
                    items: [
                      {
                        id: "q_1",
                        studyInfo: "말소기준권리 이후 설정된 임차권·가압류 등은 원칙적으로 매각으로 소멸합니다.",
                      },
                    ],
                  },
                },
              },
            },
            401: {
              description: "관리자 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            500: {
              description: "Gemini API 키 미설정 또는 AI 생성 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/admin/questions/ai-generate": {
        post: {
          tags: ["Admin"],
          operationId: "generateAiQuizQuestion",
          summary: "[관리자] 제미나이 AI 기반 퀴즈 문항 자동 생성 및 등록",
          description:
            "기존 D1 문항 목록을 참조하여 Google Gemini AI에게 중복 없는 새로운 주택 경매 권리분석 퀴즈 5문제를 기본으로 출제하도록 요청하고(count 지정 가능, 최대 10개), 검증 후 D1 `questions` 테이블에 자동으로 저장합니다. (관리자 인증 및 권한 필요)",
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    model: {
                      type: "string",
                      default: "gemini-3.5-flash-lite",
                      description: "생성에 사용할 Gemini AI 모델 (예: gemini-3.5-flash-lite, gemini-helium, gemini-4-hydrogen, gemini-3.8-flash 등)",
                      example: "gemini-3.5-flash-lite",
                    },
                    count: {
                      type: "integer",
                      minimum: 1,
                      maximum: 10,
                      default: 5,
                      description: "한번에 생성할 문제 수 (기본 5개, 최대 10개)",
                      example: 5,
                    },
                    topic: {
                      type: "string",
                      description: "출제 요청할 주제 또는 힌트 (선택)",
                      example: "선순위 임차인 · 배당요구",
                    },
                    level: {
                      type: "string",
                      description: "난이도 (하, 중, 상 중 하나, 선택)",
                      example: "중",
                    },
                    category: {
                      type: "string",
                      enum: ["essential", "practice", "anyone"],
                      default: "essential",
                      description: "저장할 분류 (essential: 일일 문제, practice: 연습 문제, anyone: 누구나 문제)",
                      example: "essential",
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: "AI 문항 생성 및 등록 성공",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      ok: { type: "boolean", example: true },
                      dataSource: { type: "string", example: "db" },
                      generatedCount: { type: "integer", example: 5 },
                      category: { type: "string", example: "essential" },
                      categoryLabel: { type: "string", example: "필수 문제" },
                      total: { type: "integer", example: 65 },
                      questions: { type: "array", items: { $ref: "#/components/schemas/QuestionItem" } },
                    },
                  },
                  example: {
                    ok: true,
                    dataSource: "db",
                    generatedCount: 5,
                    category: "essential",
                    categoryLabel: "필수 문제",
                    total: 65,
                    questions: [
                      {
                        id: "q_61",
                        no: 61,
                        category: "essential",
                        categoryLabel: "필수 문제",
                        authorKey: "ai-admin",
                        level: "중",
                        topic: "선순위 임차인 · 배당요구",
                        q: "...",
                        options: ["...", "...", "...", "..."],
                        answer: 0,
                        explain: "...",
                      },
                    ],
                  },
                },
              },
            },
            400: {
              description: "AI 생성 결과 검증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "관리자 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            500: {
              description: "Gemini API 키 미설정 또는 호출 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/admin/questions/ai-auto-config": {
        get: {
          tags: ["Admin"],
          operationId: "getAiAutoGenerateConfig",
          summary: "[관리자] 서버 AI 자동 문제 생성 스케줄러 설정 및 실행 상태 조회",
          description:
            "프론트엔드 관리자 화면에서 자동 등록 모드 ON/OFF, 실행 주기(몇 시간마다 실행), 회당 생성 문제 수(기본 5문제), 마지막 실행 시각, 다음 예정 실행 시각 등을 조회합니다. 기본적으로 워커 가동 시 D1에서 적재된 인메모리 캐시를 우선 조회하며 `?fresh=true`로 D1 직접 조회가 가능합니다. (관리자 인증 및 권한 필요)",
          parameters: [
            {
              name: "fresh",
              in: "query",
              required: false,
              schema: { type: "boolean", default: false },
              description: "true 시 인메모리 캐시를 우회하고 D1에서 직접 조회",
            },
          ],
          responses: {
            200: {
              description: "자동 등록 설정 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    dataSource: "kv",
                    cronSchedule: "* * * * *",
                    availableModels: [
                      { id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", description: "빠른 응답 속도와 경제적인 비용, 4지선다 경매 퀴즈 및 학습 정보 생성 최적화 (기본 권장)", isDefault: true },
                      { id: "gemini-helium", name: "Gemini Helium", description: "일반 텍스트·용어 사전·학습 요약에 최적화된 균형형 Flash 모델" },
                      { id: "gemini-4-hydrogen", name: "Gemini 4 Hydrogen", description: "경량 고속 추론 및 출제 모델" },
                      { id: "gemini-3.8-flash", name: "Gemini 3.8 Flash", description: "복합 권리분석 및 심화 법리 문제에 뛰어난 모델" },
                    ],
                    config: {
                      enabled: true,
                      model: "gemini-3.5-flash-lite",
                      intervalMinutes: 360,
                      intervalHours: 6,
                      count: 5,
                      category: "essential",
                      categoryLabel: "필수 문제",
                      topic: "",
                      level: "",
                      lastRunAt: "2026-12-19T06:00:00.000Z",
                      nextRunAt: "2026-12-19T12:00:00.000Z",
                      lastStatus: "success",
                      lastGeneratedCount: 5,
                      lastError: null,
                      updatedBy: "ee449ea3-1621-440e-b9df-05f8a213ef02",
                      updatedAt: "2026-12-19 06:00:00",
                    },
                  },
                },
              },
            },
            401: {
              description: "관리자 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
        put: {
          tags: ["Admin"],
          operationId: "updateAiAutoGenerateConfig",
          summary: "[관리자] 서버 AI 자동 문제 생성 스케줄러 설정 변경 (ON/OFF, 주기 분/시간 등)",
          description:
            "관리자가 프론트엔드에서 자동 등록 모드 ON/OFF(`enabled`), 실행 주기(`intervalMinutes`, 5~10080분, 선택적 호환 `intervalHours` 1~168시간), 1회 생성 수(`count`, 기본 5문제), 분류(`category`), 선택 주제(`topic`)·난이도(`level`)를 설정합니다. `PATCH` 또는 `POST`도 동일하게 지원하며, `runImmediately: true`를 함께 전달하면 저장과 동시에 1회 즉시 생성도 실행합니다.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    enabled: {
                      type: "boolean",
                      description: "자동 등록 모드 ON(true) / OFF(false)",
                      example: true,
                    },
                    model: {
                      type: "string",
                      default: "gemini-3.5-flash-lite",
                      description: "자동 출제에 사용할 Gemini AI 모델 (예: gemini-3.5-flash-lite, gemini-helium, gemini-4-hydrogen, gemini-3.8-flash 등)",
                      example: "gemini-3.5-flash-lite",
                    },
                    intervalMinutes: {
                      type: "integer",
                      minimum: 5,
                      maximum: 10080,
                      description: "실행 주기 (분 단위, 5~10080분, 예: 10이면 10분마다 실행)",
                      example: 360,
                    },
                    intervalHours: {
                      type: "integer",
                      minimum: 1,
                      maximum: 168,
                      description: "실행 주기 (시간 단위, 선택적 호환)",
                      example: 6,
                    },
                    count: {
                      type: "integer",
                      minimum: 1,
                      maximum: 10,
                      default: 5,
                      description: "회당 자동 생성할 문제 수 (기본 5문제)",
                      example: 5,
                    },
                    category: {
                      type: "string",
                      enum: ["essential", "practice", "anyone"],
                      default: "essential",
                      description: "저장할 문제 분류 (essential: 일일 문제, practice: 연습 문제, anyone: 누구나 문제)",
                    },
                    topic: {
                      type: "string",
                      description: "선택 주제 힌트 (빈 문자열이면 전체 주제에서 자동 출제)",
                      example: "",
                    },
                    level: {
                      type: "string",
                      description: "선택 난이도 (빈 문자열이면 자동 배분)",
                      example: "",
                    },
                    runImmediately: {
                      type: "boolean",
                      default: false,
                      description: "true 전달 시 설정 저장과 함께 즉시 1회 실행",
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "자동 등록 설정 저장 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    dataSource: "db",
                    cronSchedule: "* * * * *",
                    availableModels: [
                      { id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", description: "빠른 응답 속도와 경제적인 비용, 4지선다 경매 퀴즈 및 학습 정보 생성 최적화 (기본 권장)", isDefault: true },
                      { id: "gemini-helium", name: "Gemini Helium", description: "일반 텍스트·용어 사전·학습 요약에 최적화된 균형형 Flash 모델" },
                      { id: "gemini-4-hydrogen", name: "Gemini 4 Hydrogen", description: "경량 고속 추론 및 출제 모델" },
                      { id: "gemini-3.8-flash", name: "Gemini 3.8 Flash", description: "복합 권리분석 및 심화 법리 문제에 뛰어난 모델" },
                    ],
                    config: {
                      enabled: true,
                      model: "gemini-3.5-flash-lite",
                      intervalMinutes: 360,
                      intervalHours: 6,
                      count: 5,
                      category: "essential",
                      categoryLabel: "필수 문제",
                      topic: "",
                      level: "",
                      lastRunAt: null,
                      nextRunAt: "2026-12-19T12:00:00.000Z",
                      lastStatus: "idle",
                      lastGeneratedCount: 0,
                      lastError: null,
                    },
                  },
                },
              },
            },
            400: {
              description: "유효하지 않은 설정 값",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "관리자 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
        patch: {
          tags: ["Admin"],
          operationId: "patchAiAutoGenerateConfig",
          summary: "[관리자] 서버 AI 자동 문제 생성 설정 부분 수정 (PUT과 동일)",
          description: "`PUT /api/admin/questions/ai-auto-config` 와 동일하게 동작합니다.",
          responses: {
            200: {
              description: "자동 등록 설정 저장 성공",
            },
          },
        },
      },
      "/api/admin/questions/ai-auto-config/run-now": {
        post: {
          tags: ["Admin"],
          operationId: "runAiAutoGenerateNow",
          summary: "[관리자] 저장된 자동 등록 설정으로 즉시 1회 실행",
          description:
            "현재 DB에 저장된 `ai_auto_config` 설정(model, count, category, topic, level)을 그대로 사용해 즉시 AI 문제 생성 및 등록을 1회 실행하고 실행 이력(`lastRunAt`, `nextRunAt`, `lastStatus`)을 갱신합니다. 요청 본문에 `model`을 전달해 이번 실행에만 특정 모델을 1회 지정할 수도 있습니다.",
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    model: {
                      type: "string",
                      description: "이번 실행에만 1회 임시 적용할 Gemini AI 모델 (미지정 시 저장된 config.model 사용)",
                      example: "gemini-3.5-flash-lite",
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: "즉시 실행 및 문항 등록 성공",
            },
            401: {
              description: "관리자 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/admin/questions/study-info-auto-config": {
        get: {
          tags: ["Admin"],
          operationId: "getStudyInfoAutoConfig",
          summary: "[관리자] 학습 정보(studyInfo) AI 자동 업데이트 스케줄러 설정 및 현황 조회",
          description:
            "자동 문제 출제 설정(`/api/admin/questions/ai-auto-config`)과 동일한 형태로 학습 정보 자동 업데이트 ON/OFF, 실행 주기(분/시간), 1회 처리 문항 수(`batchSize`/`count`), AI 모델(`model`), 마지막/다음 실행 시각, 그리고 전체·누락·완료 통계(`stats`)를 조회합니다. 설정은 인메모리 캐시, 통계는 KV `questions_bundle`과 D1 인덱스 증분 병합으로 조회하며 `?fresh=true`로 D1 전체 직접 조회가 가능합니다. (관리자 인증 및 권한 필요)",
          parameters: [
            {
              name: "fresh",
              in: "query",
              required: false,
              schema: { type: "boolean", default: false },
              description: "true 시 캐시를 우회하고 D1에서 직접 조회",
            },
          ],
          responses: {
            200: {
              description: "학습 정보 자동 업데이트 설정 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    dataSource: "kv",
                    cronSchedule: "* * * * *",
                    config: {
                      enabled: true,
                      model: "gemini-3.5-flash-lite",
                      intervalMinutes: 360,
                      intervalHours: 6,
                      batchSize: 5,
                      count: 5,
                      lastRunAt: "2026-12-21T04:00:00.000Z",
                      nextRunAt: "2026-12-21T10:00:00.000Z",
                      lastStatus: "success",
                      lastUpdatedCount: 5,
                      lastError: null,
                      updatedBy: "ee449ea3-1621-440e-b9df-05f8a213ef02",
                      updatedAt: "2026-12-21 04:00:00",
                    },
                    stats: {
                      totalQuestions: 60,
                      missingCount: 15,
                      filledCount: 45,
                    },
                  },
                },
              },
            },
            401: {
              description: "관리자 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
        put: {
          tags: ["Admin"],
          operationId: "updateStudyInfoAutoConfig",
          summary: "[관리자] 학습 정보(studyInfo) AI 자동 업데이트 스케줄러 설정 변경",
          description:
            "학습 정보 자동 업데이트 ON/OFF(`enabled`), 실행 주기(`intervalMinutes` 5~10080분 또는 `intervalHours` 1~168시간), 회당 처리 문항 수(`batchSize` 또는 `count`, 1~20), AI 모델(`model`)을 저장합니다. `PATCH` 또는 `POST`도 동일하게 지원하며, `runImmediately: true`를 전달하면 저장과 함께 즉시 1회 실행합니다.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    enabled: { type: "boolean", description: "자동 업데이트 ON(true) / OFF(false)", example: true },
                    model: { type: "string", default: "gemini-3.5-flash-lite", description: "사용할 Gemini AI 모델", example: "gemini-3.5-flash-lite" },
                    intervalMinutes: { type: "integer", minimum: 5, maximum: 10080, description: "실행 주기 (분 단위, 5~10080)", example: 360 },
                    intervalHours: { type: "integer", minimum: 1, maximum: 168, description: "실행 주기 (시간 단위, 선택적 호환)", example: 6 },
                    batchSize: { type: "integer", minimum: 1, maximum: 20, default: 5, description: "회당 자동 업데이트할 누락 문항 수 (1~20)", example: 5 },
                    count: { type: "integer", minimum: 1, maximum: 20, description: "batchSize 별칭 (ai-auto-config 호환)", example: 5 },
                    runImmediately: { type: "boolean", default: false, description: "true 전달 시 저장과 동시에 즉시 1회 실행" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "학습 정보 자동 업데이트 설정 저장 성공" },
            400: {
              description: "유효하지 않은 설정 값",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            401: {
              description: "관리자 인증 실패",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
        patch: {
          tags: ["Admin"],
          operationId: "patchStudyInfoAutoConfig",
          summary: "[관리자] 학습 정보 AI 자동 업데이트 설정 부분 수정 (PUT과 동일)",
          description: "`PUT /api/admin/questions/study-info-auto-config` 와 동일하게 동작합니다.",
          responses: {
            200: { description: "학습 정보 자동 업데이트 설정 저장 성공" },
          },
        },
      },
      "/api/admin/questions/study-info-auto-config/run-now": {
        post: {
          tags: ["Admin"],
          operationId: "runStudyInfoAutoUpdateNow",
          summary: "[관리자] 저장된 학습 정보 자동 업데이트 설정으로 즉시 1회 실행",
          description:
            "저장된 `study_info_auto_config` 설정(model, batchSize)으로 `studyInfo`가 비어 있는 문항에 대해 즉시 AI 학습 정보를 생성·저장하고 실행 이력과 통계(`stats`)를 반환합니다. 요청 본문에 `model`, `batchSize`(또는 `count`)를 전달해 1회 임시 지정할 수도 있습니다.",
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    model: { type: "string", description: "이번 실행에만 1회 적용할 Gemini AI 모델", example: "gemini-3.5-flash-lite" },
                    batchSize: { type: "integer", minimum: 1, maximum: 20, description: "이번 실행에만 1회 적용할 문항 수 (1~20)", example: 5 },
                    count: { type: "integer", minimum: 1, maximum: 20, description: "batchSize 별칭", example: 5 },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "즉시 실행 완료 (누락 문항이 없으면 generatedCount: 0 반환)" },
            401: {
              description: "관리자 인증 실패",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            500: {
              description: "Gemini API 키 미설정 또는 호출 오류",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
      },
      "/api/admin/glossary/auto-config": {
        get: {
          tags: ["Admin"],
          operationId: "getGlossaryAutoConfig",
          summary: "[관리자] 용어 수집·해설 AI 자동화 스케줄러 설정 및 현황 조회",
          description:
            "자동 문제 출제(`/api/admin/questions/ai-auto-config`) 및 학습 정보 자동 업데이트(`/api/admin/questions/study-info-auto-config`)와 동일한 형태로 용어 수집 자동화 ON/OFF, 실행 주기(분/시간), 회당 처리 용어 수(`batchSize`/`count`), 문항 자동 스캔 여부(`extractFromQuestions`), AI 모델(`model`), 최근/다음 실행 시각, 그리고 전체·누락·완료 통계(`stats`)를 조회합니다. 통계(`stats`)는 기본적으로 KV `glossary_bundle`·`questions_bundle`에서 계산해 D1 전체 테이블 스캔을 방지하며, `?fresh=true` 시 D1을 직접 조회합니다. (`/api/admin/questions/glossary-auto-config` 별칭도 동일 지원, 관리자 인증 필요)",
          parameters: [
            { name: "fresh", in: "query", required: false, schema: { type: "boolean", default: false }, description: "true 시 통계를 D1에서 직접 집계" },
          ],
          responses: {
            200: {
              description: "용어 수집 자동화 설정 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    dataSource: "db",
                    cronSchedule: "* * * * *",
                    config: {
                      enabled: true,
                      model: "gemini-3.5-flash-lite",
                      intervalMinutes: 15,
                      intervalHours: 1,
                      batchSize: 5,
                      count: 5,
                      extractFromQuestions: true,
                      lastRunAt: "2026-12-22T05:00:00.000Z",
                      nextRunAt: "2026-12-22T05:15:00.000Z",
                      lastStatus: "success",
                      lastExtractedCount: 12,
                      lastUpdatedCount: 5,
                      lastError: null,
                      updatedBy: "ee449ea3-1621-440e-b9df-05f8a213ef02",
                      updatedAt: "2026-12-22 05:00:00",
                    },
                    stats: {
                      totalTerms: 120,
                      missingCount: 45,
                      filledCount: 75,
                      readyCount: 75,
                      termOnlyCount: 45,
                      totalQuestions: 1541,
                    },
                  },
                },
              },
            },
            401: {
              description: "관리자 인증 실패",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
        put: {
          tags: ["Admin"],
          operationId: "updateGlossaryAutoConfig",
          summary: "[관리자] 용어 수집·해설 AI 자동화 스케줄러 설정 변경",
          description:
            "용어 수집 자동화 ON/OFF(`enabled`), 실행 주기(`intervalMinutes` 5~10080분 또는 `intervalHours` 1~168시간), 회당 처리 용어 수(`batchSize` 또는 `count`, 1~50), 문항 용어 추출 병행 여부(`extractFromQuestions`), AI 모델(`model`)을 저장합니다. `PATCH` 또는 `POST`도 동일하게 지원하며, `runImmediately: true`를 전달하면 저장과 동시에 즉시 1회 실행합니다.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    enabled: { type: "boolean", description: "자동화 ON(true) / OFF(false)", example: true },
                    model: { type: "string", default: "gemini-3.5-flash-lite", description: "사용할 Gemini AI 모델", example: "gemini-3.5-flash-lite" },
                    intervalMinutes: { type: "integer", minimum: 5, maximum: 10080, description: "실행 주기 (분 단위, 5~10080)", example: 15 },
                    intervalHours: { type: "integer", minimum: 1, maximum: 168, description: "실행 주기 (시간 단위, 선택적 호환)", example: 1 },
                    batchSize: { type: "integer", minimum: 1, maximum: 50, default: 5, description: "회당 AI 해설을 생성할 누락 용어 수 (1~50)", example: 50 },
                    count: { type: "integer", minimum: 1, maximum: 50, description: "batchSize 별칭", example: 50 },
                    extractFromQuestions: { type: "boolean", default: true, description: "실행 시 등록된 문항에서 신규 용어명 추출 선등록 병행 여부" },
                    runImmediately: { type: "boolean", default: false, description: "true 전달 시 저장과 동시에 즉시 1회 실행" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "용어 수집 자동화 설정 저장 성공" },
            400: {
              description: "유효하지 않은 설정 값",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            401: {
              description: "관리자 인증 실패",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
        patch: {
          tags: ["Admin"],
          operationId: "patchGlossaryAutoConfig",
          summary: "[관리자] 용어 수집 자동화 설정 부분 수정 (PUT과 동일)",
          description: "`PUT /api/admin/glossary/auto-config` 와 동일하게 동작합니다.",
          responses: {
            200: { description: "용어 수집 자동화 설정 저장 성공" },
          },
        },
      },
      "/api/admin/glossary/auto-config/run-now": {
        post: {
          tags: ["Admin"],
          operationId: "runGlossaryAutoCollectionNow",
          summary: "[관리자] 저장된 용어 수집 자동화 설정으로 즉시 1회 실행",
          description:
            "저장된 `glossary_auto_config` 설정(model, batchSize, extractFromQuestions)으로 문항 내 누락 용어명을 추출해 선등록하고, 설명이 비어 있는(`term_only`) 용어에 대해 즉시 Gemini AI 해설을 생성·저장한 뒤 실행 이력과 통계(`stats`)를 반환합니다. (`/api/admin/questions/glossary-auto-config/run-now` 별칭 동일 지원)",
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    model: { type: "string", description: "이번 실행에만 1회 적용할 Gemini AI 모델", example: "gemini-3.5-flash-lite" },
                    batchSize: { type: "integer", minimum: 1, maximum: 50, description: "이번 실행에만 1회 적용할 용어 수 (1~50)", example: 50 },
                    count: { type: "integer", minimum: 1, maximum: 50, description: "batchSize 별칭", example: 50 },
                    extractFromQuestions: { type: "boolean", description: "이번 실행에서 문항 용어 추출 병행 여부" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "즉시 실행 완료 (누락 용어가 없으면 generatedCount: 0 반환)" },
            401: {
              description: "관리자 인증 실패",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
            500: {
              description: "Gemini API 키 미설정 또는 호출 오류",
              content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
            },
          },
        },
      },
      "/api/admin/questions/ai-models": {
        get: {
          tags: ["Admin"],
          operationId: "getAiModels",
          summary: "[관리자] 자동 출제에 사용 가능한 Gemini AI 모델 목록 조회",
          description:
            "관리자 화면에서 자동 문제 생성 및 즉시 생성 시 선택할 수 있는 지원 Gemini AI 모델 목록(gemini-3.5-flash-lite, gemini-helium, gemini-4-hydrogen, gemini-3.8-flash 등)과 기본 권장 모델을 조회합니다. (관리자 인증 및 권한 필요)",
          responses: {
            200: {
              description: "AI 모델 목록 조회 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    defaultModel: "gemini-3.5-flash-lite",
                    models: [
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
                    ],
                  },
                },
              },
            },
            401: {
              description: "관리자 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/admin/questions": {
        get: {
          tags: ["Admin"],
          operationId: "listAdminQuestions",
          summary: "[관리자] 문제 관리 목록 검색·필터링 조회",
          description:
            "관리자 문제 관리 화면에서 키워드(`search`/`q`/`keyword`), 분류(`category`), 주제(`topic`), 난이도(`level`), 작성자(`authorKey`), 정렬(`sort`) 조건으로 문항을 검색·필터링합니다. `includeStats=true`를 전달하면 보기별 통계와 summary도 함께 반환합니다.",
          parameters: [
            {
              name: "search",
              in: "query",
              required: false,
              description: "통합 검색어 (id, 번호, 문제 본문, 주제, 보기, 해설, 작성자). q 또는 keyword 별칭 지원",
              schema: { type: "string", example: "대항력" },
            },
            {
              name: "category",
              in: "query",
              required: false,
              description: "문제 분류 필터: all, essential, anyone",
              schema: { type: "string", enum: ["all", "essential", "anyone"], default: "all" },
            },
            {
              name: "topic",
              in: "query",
              required: false,
              description: "주제 부분 일치 필터",
              schema: { type: "string", example: "주택임대차" },
            },
            {
              name: "level",
              in: "query",
              required: false,
              description: "난이도 필터 (예: 초급, 중, 상)",
              schema: { type: "string", example: "중" },
            },
            {
              name: "authorKey",
              in: "query",
              required: false,
              description: "작성자 키 필터 (예: admin, ai-auto-scheduler)",
              schema: { type: "string" },
            },
            {
              name: "sort",
              in: "query",
              required: false,
              description: "정렬 기준: no_asc(기본), no_desc, newest",
              schema: { type: "string", enum: ["no_asc", "no_desc", "newest"], default: "no_asc" },
            },
            {
              name: "includeStats",
              in: "query",
              required: false,
              description: "true 전달 시 각 문항 통계(stats)와 summary 포함",
              schema: { type: "boolean", default: false },
            },
            {
              name: "source",
              in: "query",
              required: false,
              description: "통계 필터 출처 (all, web, android)",
              schema: { type: "string", enum: ["all", "web", "android"], default: "all" },
            },
            {
              name: "limit",
              in: "query",
              required: false,
              description: "반환할 문항 수 제한 (선택)",
              schema: { type: "integer", minimum: 1 },
            },
          ],
          responses: {
            200: {
              description: "검색·필터링된 문항 목록 반환",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/QuestionsResponse" },
                },
              },
            },
            400: {
              description: "유효하지 않은 필터 파라미터",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "관리자 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
        post: {
          tags: ["Admin"],
          operationId: "createQuizQuestionInDb",
          summary: "[관리자] 새 퀴즈 문항 추가 (D1 SQLite DB)",
          description:
            "관리자 화면에서 새로운 퀴즈 문항을 추가할 때 호출하는 API입니다. `id`와 `no`를 생략하면 현재 DB의 최대 번호 다음 값(`q_61`, `61` 등)을 자동 부여해 D1 `questions` 테이블에 저장합니다. (`ADMIN_TOKEN` 설정 시 관리자 인증 헤더 필요)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateQuestionRequest" },
                examples: {
                  newQuestion: {
                    summary: "새 문항 추가 예시",
                    value: {
                      level: "중",
                      topic: "주택임대차보호법 · 최우선변제권",
                      q: "소액임차인이 경매개시결정 등기 전에 대항요건을 갖춘 경우 배당요구 종기까지 유지해야 하는 요건은?",
                      options: [
                        "대항력(점유와 주민등록) 유지",
                        "확정일자 재발급",
                        "소유자 동의서 제출",
                        "전세권 설정등기",
                      ],
                      answer: 0,
                      explain:
                        "소액임차인의 최우선변제권을 인정받으려면 경매개시결정 등기 전 대항요건을 갖추고 배당요구 종기까지 대항력을 유지해야 합니다.",
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: "문항 추가 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CreateQuestionResponse" },
                  example: {
                    ok: true,
                    dataSource: "db",
                    total: 61,
                    question: {
                      id: "q_61",
                      no: 61,
                      level: "중",
                      topic: "주택임대차보호법 · 최우선변제권",
                      q: "소액임차인이 경매개시결정 등기 전에 대항요건을 갖춘 경우 배당요구 종기까지 유지해야 하는 요건은?",
                      options: [
                        "대항력(점유와 주민등록) 유지",
                        "확정일자 재발급",
                        "소유자 동의서 제출",
                        "전세권 설정등기",
                      ],
                      answer: 0,
                      explain:
                        "소액임차인의 최우선변제권을 인정받으려면 경매개시결정 등기 전 대항요건을 갖추고 배당요구 종기까지 대항력을 유지해야 합니다.",
                    },
                  },
                },
              },
            },
            400: {
              description: "필수 필드 누락 또는 보기/정답 인덱스 형식 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                  example: {
                    ok: false,
                    error: "options는 비어 있지 않은 보기 2개 이상이 필요합니다.",
                  },
                },
              },
            },
            401: {
              description: "ADMIN_TOKEN 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            409: {
              description: "중복된 문항 ID 또는 번호(no)",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                  example: {
                    ok: false,
                    error: "이미 존재하는 문항 ID 또는 문항 번호(no)입니다.",
                  },
                },
              },
            },
            500: {
              description: "D1 바인딩 누락 또는 저장 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/admin/questions/{id}": {
        patch: {
          tags: ["Admin"],
          operationId: "patchQuizQuestionInDb",
          summary: "[관리자] 퀴즈 문항 부분 수정 (D1 SQLite DB)",
          description:
            "관리자가 잘못된 질문(`q`), 보기(`options`), 정답 인덱스(`answer`), 해설(`explain`), 주제(`topic`), 난이도(`level`) 중 수정이 필요한 필드만 전달해 D1 `questions` 테이블의 문항을 업데이트합니다.",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              description: "수정할 문항 ID (예: q_1)",
              schema: {
                type: "string",
                example: "q_1",
              },
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UpdateQuestionRequest" },
                examples: {
                  fixQuestionAndAnswer: {
                    summary: "질문 및 정답 수정 예시",
                    value: {
                      q: "수정된 퀴즈 질문 내용입니다.",
                      answer: 1,
                      explain: "수정된 정답 해설입니다.",
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "문항 수정 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/UpdateQuestionResponse" },
                  example: {
                    ok: true,
                    dataSource: "db",
                    question: {
                      id: "q_1",
                      no: 1,
                      level: "하",
                      topic: "소유자 점유 · 말소기준권리",
                      q: "수정된 퀴즈 질문 내용입니다.",
                      options: [
                        "2022.04.12 근저당권",
                        "2023.09.01 임의경매개시결정",
                        "소유자 전입일",
                        "말소기준권리 없음",
                      ],
                      answer: 1,
                      explain: "수정된 정답 해설입니다.",
                    },
                  },
                },
              },
            },
            400: {
              description: "유효하지 않은 수정 값 또는 정답 인덱스 범위 초과",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "ADMIN_TOKEN 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            404: {
              description: "해당 ID의 문항이 DB에 존재하지 않음",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                  example: {
                    ok: false,
                    error: "수정할 문항을 찾을 수 없습니다.",
                  },
                },
              },
            },
            409: {
              description: "변경하려는 문항 번호(no)가 다른 문항과 중복됨",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
        put: {
          tags: ["Admin"],
          operationId: "putQuizQuestionInDb",
          summary: "[관리자] 퀴즈 문항 수정 (PUT 지원)",
          description:
            "`PATCH /api/admin/questions/{id}` 와 동일하게 문항을 수정하며, `PUT` 메서드를 사용하는 관리자 클라이언트 호환을 위해 함께 제공합니다.",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              description: "수정할 문항 ID (예: q_1)",
              schema: {
                type: "string",
                example: "q_1",
              },
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UpdateQuestionRequest" },
                examples: {
                  fullUpdate: {
                    summary: "문항 전체 수정 예시",
                    value: {
                      level: "중",
                      topic: "소유자 점유 · 말소기준권리",
                      q: "수정된 퀴즈 질문 내용입니다.",
                      options: [
                        "2022.04.12 근저당권",
                        "2023.09.01 임의경매개시결정",
                        "소유자 전입일",
                        "말소기준권리 없음",
                      ],
                      answer: 0,
                      explain: "수정된 정답 해설입니다.",
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "문항 수정 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/UpdateQuestionResponse" },
                },
              },
            },
            400: {
              description: "유효하지 않은 수정 값",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "ADMIN_TOKEN 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            404: {
              description: "해당 ID의 문항이 DB에 존재하지 않음",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
        delete: {
          tags: ["Admin"],
          operationId: "deleteQuizQuestionInDb",
          summary: "[관리자] 퀴즈 문항 삭제 (D1 SQLite DB)",
          description:
            "관리자가 특정 퀴즈 문항(`id`)을 D1 `questions` 테이블에서 영구 삭제합니다. (관리자 인증 및 권한 필요)",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              description: "삭제할 문항 ID (예: q_61)",
              schema: {
                type: "string",
                example: "q_61",
              },
            },
          ],
          responses: {
            200: {
              description: "문항 삭제 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/DeleteQuestionResponse" },
                  example: {
                    ok: true,
                    dataSource: "db",
                    deleted: true,
                    id: "q_61",
                    total: 60,
                  },
                },
              },
            },
            400: {
              description: "유효하지 않은 문항 ID",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "관리자 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            403: {
              description: "관리자 권한 없음",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            404: {
              description: "해당 ID의 문항이 존재하지 않음",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/admin/questions/reset": {
        post: {
          tags: ["Admin"],
          operationId: "resetQuizQuestionsInDb",
          summary: "[관리자] DB 전체 문항 초기화",
          description:
            "DB에 추가/수정된 문항 데이터에 오류가 발생했을 때 `questions` 테이블의 모든 문항을 한 번의 트랜잭션으로 초기화합니다(`submissions` 제출 이력은 건드리지 않음). 기본값은 테이블을 0건으로 비우며, `reseed: true`와 `questions` 배열을 함께 전달하면 해당 문항들로 복구 적재합니다.",
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ResetQuestionsRequest" },
                examples: {
                  truncateOnly: {
                    summary: "DB 문항 전체 비우기 (0건)",
                    value: {
                      reseed: false,
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "DB 문항 초기화 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ResetQuestionsResponse" },
                  example: {
                    ok: true,
                    dataSource: "db",
                    deletedCount: 62,
                    reseeded: true,
                    restoredCount: 60,
                    total: 60,
                  },
                },
              },
            },
            400: {
              description: "잘못된 JSON 요청 본문 형식",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "ADMIN_TOKEN 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            500: {
              description: "D1 바인딩 누락 또는 초기화 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/admin/questions/shuffle-answers": {
        post: {
          tags: ["Admin"],
          operationId: "shuffleQuestionAnswersInDb",
          summary: "[관리자] DB 문항 보기 순서 섞기 및 정답 번호(2~4번) 일괄 재배치",
          description:
            "기존 DB 문항 중 정답이 1번(`answer: 0`)에 몰려 있는 문제들의 보기를 섞어 정답 인덱스를 2~4번(`1~3`)으로 균등하게 재배치합니다. (관리자 인증 및 권한 필요)",
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    onlyAnswerZero: {
                      type: "boolean",
                      default: true,
                      description: "true면 현재 answer가 0(1번)인 문항만 재배치, false면 전체 문항 재배치",
                    },
                    excludeZero: {
                      type: "boolean",
                      default: true,
                      description: "true면 새 정답을 2~4번(인덱스 1~3)으로만 배치, false면 1~4번(0~3) 전체 분산",
                    },
                    maxNo: {
                      type: "integer",
                      minimum: 1,
                      description: "지정 시 해당 번호 이하(no <= maxNo) 문항만 대상으로 재배치 (예: 63)",
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "보기·정답 재배치 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    dataSource: "db",
                    onlyAnswerZero: true,
                    excludeZero: true,
                    totalQuestions: 63,
                    updatedCount: 63,
                    skippedCount: 0,
                    distributionBefore: { 0: 63 },
                    distributionAfter: { 1: 21, 2: 21, 3: 21 },
                  },
                },
              },
            },
            400: {
              description: "잘못된 요청 파라미터",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "관리자 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/admin/questions/stats": {
        get: {
          tags: ["Admin"],
          operationId: "getQuizQuestionsWithStats",
          summary: "[관리자] 전체 문항 및 보기별 답변 선택 통계 조회",
          description:
            "D1 `questions` 테이블의 모든 문항(`ORDER BY no ASC`)과 `submissions` 테이블에 누적된 문항별·보기별 선택 횟수(`optionCounts`, `optionStats`)를 한 번에 조회합니다. 프론트엔드에서 문항 목록의 각 보기 옆에 선택 카운트를 표시하고 전체 통계를 시각화할 때 사용합니다.",
          parameters: [
            {
              name: "category",
              in: "query",
              required: false,
              description: "문제 분류 필터: all(전체), essential(필수 문제), anyone(누구나 문제)",
              schema: {
                type: "string",
                enum: ["all", "essential", "anyone"],
                default: "all",
                example: "all",
              },
            },
            {
              name: "search",
              in: "query",
              required: false,
              description: "통합 검색어 (id, 번호, 문제 본문, 주제, 보기, 해설, 작성자). q 또는 keyword 별칭 지원",
              schema: { type: "string", example: "말소기준" },
            },
            {
              name: "topic",
              in: "query",
              required: false,
              description: "주제 부분 일치 필터",
              schema: { type: "string", example: "권리분석" },
            },
            {
              name: "level",
              in: "query",
              required: false,
              description: "난이도 필터 (예: 초급, 중, 상)",
              schema: { type: "string", example: "중" },
            },
            {
              name: "authorKey",
              in: "query",
              required: false,
              description: "작성자 키 필터 (예: admin, ai-auto-scheduler)",
              schema: { type: "string" },
            },
            {
              name: "sort",
              in: "query",
              required: false,
              description: "정렬 기준: no_asc(기본), no_desc, newest",
              schema: { type: "string", enum: ["no_asc", "no_desc", "newest"], default: "no_asc" },
            },
            {
              name: "source",
              in: "query",
              required: false,
              description: "통계를 필터링할 클라이언트 출처 (all, web, android). 생략 시 전체(all) 집계",
              schema: {
                type: "string",
                enum: ["all", "web", "android"],
                default: "all",
                example: "all",
              },
            },
            {
              name: "day",
              in: "query",
              required: false,
              description: "특정 일차 순환 문항만 통계와 함께 조회할 경우 지정 (1~365)",
              schema: {
                type: "integer",
                minimum: 1,
                maximum: 365,
              },
            },
            {
              name: "limit",
              in: "query",
              required: false,
              description: "반환할 문항 수 제한 (선택)",
              schema: {
                type: "integer",
                minimum: 1,
              },
            },
          ],
          responses: {
            200: {
              description: "문항별·보기별 통계 조회 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/QuestionsStatsResponse" },
                  example: {
                    ok: true,
                    dataSource: "db",
                    category: "all",
                    source: "all",
                    title: "365 퀴즈 주택 경매 권리분석 문제은행",
                    mode: "365-day-cyclic-bank",
                    total: 60,
                    summary: {
                      totalQuestions: 60,
                      categoryCounts: {
                        essential: 60,
                        anyone: 0,
                      },
                      answeredQuestions: 42,
                      totalSubmissions: 185,
                      correctCount: 132,
                      incorrectCount: 53,
                      correctRate: 71.4,
                      unmatchedQuestionSubmissions: 0,
                    },
                    questions: [
                      {
                        id: "q_1",
                        no: 1,
                        level: "하",
                        topic: "소유자 점유 · 말소기준권리",
                        q: "소유자 겸 채무자가 직접 거주 중인 주택 등기부 을구에 2022.04.12 근저당권, 갑구에 2023.09.01 임의경매개시결정 기입등기가 있다. 말소기준권리는?",
                        options: [
                          "2022.04.12 근저당권",
                          "2023.09.01 임의경매개시결정",
                          "소유자 전입일",
                          "말소기준권리 없음",
                        ],
                        answer: 0,
                        explain:
                          "저당권·근저당권·압류·가압류·담보가등기·경매개시결정 중 가장 빠른 2022.04.12 근저당권이 말소기준권리입니다.",
                        stats: {
                          totalSubmissions: 25,
                          correctCount: 20,
                          incorrectCount: 5,
                          correctRate: 80,
                          optionCounts: [20, 3, 1, 1],
                          optionStats: [
                            { index: 0, text: "2022.04.12 근저당권", count: 20, ratio: 80, isCorrect: true },
                            { index: 1, text: "2023.09.01 임의경매개시결정", count: 3, ratio: 12, isCorrect: false },
                            { index: 2, text: "소유자 전입일", count: 1, ratio: 4, isCorrect: false },
                            { index: 3, text: "말소기준권리 없음", count: 1, ratio: 4, isCorrect: false },
                          ],
                          unmatchedCount: 0,
                        },
                      },
                    ],
                  },
                },
              },
            },
            400: {
              description: "유효하지 않은 source, day 또는 limit 쿼리 파라미터",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            401: {
              description: "ADMIN_TOKEN 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            500: {
              description: "D1 바인딩 누락 또는 통계 조회 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/admin/users/reset-activity": {
        post: {
          tags: ["Admin"],
          operationId: "resetUserActivity",
          summary: "특정 사용자의 모든 활동을 초기화",
          description:
            "관리자 권한으로 지정한 사용자의 제출 이력, 랭크/일일 진행 기록, 즐겨찾기, 반응, 의견을 삭제하여 회원가입 직후 상태로 되돌립니다. Supabase 계정 자체는 삭제하지 않습니다.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["userKey"],
                  properties: {
                    userKey: { type: "string", description: "랭킹 목록의 사용자 식별자", example: "sb_<supabase-user-id>" },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "사용자 활동 초기화 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    reset: true,
                    userKey: "sb_<supabase-user-id>",
                    deletedCount: 12,
                    message: "사용자 활동이 초기화되어 회원가입 직후 상태로 전환되었습니다.",
                  },
                },
              },
            },
            400: { description: "userKey 누락 또는 잘못된 요청 본문" },
            401: { description: "관리자 인증 필요" },
            403: { description: "관리자 권한 없음" },
            500: { description: "초기화 실패" },
          },
        },
      },
      "/api/admin/users/delete": {
        post: {
          tags: ["Admin"],
          operationId: "deleteUserByAdminPost",
          summary: "특정 사용자 완전 제거 (D1 프로필·닉네임·활동·알림 전체 삭제)",
          description:
            "관리자 권한으로 지정한 사용자의 모든 D1 데이터(`submissions`, `user_ranks`, `user_daily_progress`, `favorites`, `question_reactions`, `question_comments`, `user_profiles`, `user_notification_settings`, `user_fcm_tokens`, `fcm_reminder_logs`)를 완전히 제거합니다. `reset-activity`(활동만 초기화, 닉네임·알림 유지)와 달리 **프로필과 닉네임 점유까지 해제**됩니다. 관리자 본인 또는 관리자 계정(`ADMIN_USER_IDS`)은 제거할 수 없습니다(`403`).\n\n`deleteAuthUser: true`(또는 `?deleteAuthUser=true`)와 Workers 시크릿 `SUPABASE_SERVICE_ROLE_KEY`가 함께 설정되면 Supabase Auth 계정도 함께 삭제합니다.\n\n동일 기능을 `DELETE /api/admin/users/{userKey}` 또는 `DELETE /api/admin/users?userKey=...`로도 호출할 수 있습니다.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["userKey"],
                  properties: {
                    userKey: { type: "string", description: "제거할 사용자의 식별자 (별칭: user_key)", example: "web-user-1024" },
                    deleteAuthUser: { type: "boolean", default: false, description: "true 전달 시 SUPABASE_SERVICE_ROLE_KEY를 사용해 Supabase Auth 계정도 함께 삭제" },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "사용자 제거 성공",
              content: {
                "application/json": {
                  example: {
                    ok: true,
                    deleted: true,
                    userKey: "web-user-1024",
                    deletedCount: 15,
                    deletedByTable: {
                      submissions: 8,
                      user_ranks: 1,
                      user_daily_progress: 2,
                      favorites: 1,
                      question_reactions: 0,
                      question_comments: 1,
                      user_profiles: 1,
                      user_notification_settings: 1,
                      user_fcm_tokens: 0,
                      fcm_reminder_logs: 0,
                    },
                    supabaseAccountDeleted: false,
                    message: "사용자의 프로필·닉네임·랭킹·풀이 이력·알림 정보가 모두 제거되었습니다. (Supabase Auth 계정 자체 삭제는 deleteAuthUser=true 및 SUPABASE_SERVICE_ROLE_KEY 설정 시 함께 수행)",
                  },
                },
              },
            },
            400: { description: "userKey 누락 또는 잘못된 요청 본문" },
            401: { description: "관리자 인증 필요" },
            403: { description: "관리자 권한 없음 또는 관리자 계정 제거 시도 차단" },
            500: { description: "제거 실패" },
          },
        },
      },
      "/api/admin/users/{userKey}": {
        delete: {
          tags: ["Admin"],
          operationId: "deleteUserByAdmin",
          summary: "특정 사용자 완전 제거 (경로 파라미터)",
          description:
            "`POST /api/admin/users/delete`와 동일한 사용자 완전 제거 API입니다. 경로 파라미터로 `userKey`를 전달하며, `?deleteAuthUser=true` 옵션으로 Supabase Auth 계정도 함께 삭제할 수 있습니다.",
          parameters: [
            {
              name: "userKey",
              in: "path",
              required: true,
              description: "제거할 사용자의 식별자 (URL 인코딩)",
              schema: { type: "string", example: "web-user-1024" },
            },
            {
              name: "deleteAuthUser",
              in: "query",
              required: false,
              description: "true 전달 시 SUPABASE_SERVICE_ROLE_KEY를 사용해 Supabase Auth 계정도 함께 삭제",
              schema: { type: "boolean", default: false },
            },
          ],
          responses: {
            200: { description: "사용자 제거 성공" },
            400: { description: "userKey 누락 또는 잘못된 인코딩" },
            401: { description: "관리자 인증 필요" },
            403: { description: "관리자 권한 없음 또는 관리자 계정 제거 시도 차단" },
            500: { description: "제거 실패" },
          },
        },
      },
      "/api/admin/users/anonymous-cleanup-config": {
        get: {
          tags: ["Admin"],
          operationId: "adminGetAnonymousCleanupConfig",
          summary: "[관리자] 미이용 익명 사용자 자동 정리 배치 설정 조회",
          description:
            "최근 이용시간 1주일(기본 7일) 이상 경과한 익명 사용자 정리 배치의 환경변수(`IS_ANONYMOUS_CLEANUP_ENABLED`), DB 스케줄 설정(`enabled`, `intervalMinutes`, `inactiveDays`, `batchSize`), 최근 실행 상태 및 삭제 건수를 조회합니다. (`GET /api/admin/anonymous-cleanup/config` 별칭 동일 지원)",
          parameters: [
            {
              name: "fresh",
              in: "query",
              required: false,
              schema: { type: "boolean", default: false },
            },
          ],
          responses: {
            200: { description: "조회 성공" },
            401: { description: "관리자 인증 실패" },
          },
        },
        put: {
          tags: ["Admin"],
          operationId: "adminUpdateAnonymousCleanupConfig",
          summary: "[관리자] 미이용 익명 사용자 자동 정리 배치 설정 변경",
          description:
            "익명 사용자 정리 배치의 DB 스케줄(`enabled`, `intervalMinutes`/`intervalHours`, `inactiveDays`, `batchSize`)을 변경합니다. 실제 Cron 자동 실행은 환경변수 `IS_ANONYMOUS_CLEANUP_ENABLED='true'` 및 DB `enabled=true`가 모두 충족될 때만 수행됩니다. `runImmediately: true` 전달 시 저장 직후 1회 즉시 실행합니다. (`PATCH`, `POST` 및 `/api/admin/anonymous-cleanup/config` 별칭 동일 지원)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    enabled: { type: "boolean", default: true },
                    intervalMinutes: { type: "integer", minimum: 5, maximum: 10080, default: 1440 },
                    intervalHours: { type: "integer", minimum: 1, maximum: 168, default: 24 },
                    inactiveDays: { type: "integer", minimum: 1, maximum: 365, default: 7 },
                    batchSize: { type: "integer", minimum: 1, maximum: 200, default: 20 },
                    runImmediately: { type: "boolean", default: false },
                    dryRun: { type: "boolean", default: false },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "설정 저장 성공" },
            400: { description: "유효하지 않은 설정 값" },
            401: { description: "관리자 인증 실패" },
            503: { description: "SUPABASE_SERVICE_ROLE_KEY 미설정(runImmediately 시)" },
          },
        },
      },
      "/api/admin/users/anonymous-cleanup/run-now": {
        post: {
          tags: ["Admin"],
          operationId: "adminRunAnonymousCleanupNow",
          summary: "[관리자] 미이용 익명 사용자 정리 즉시 수동 실행 (dryRun 지원)",
          description:
            "환경변수 `IS_ANONYMOUS_CLEANUP_ENABLED`가 `false`인 상태에서도 관리자가 직접 호출해 Supabase Auth의 최근 이용시간이 `inactiveDays`(기본 7일) 이상 경과한 익명 계정을 조회(D1 최근 활동 이력도 교차 확인)한 뒤 Supabase Auth 계정과 해당 계정의 D1 데이터를 일괄 제거합니다. `dryRun: true` 전달 시 실제 삭제 없이 정리 대상만 사전 확인합니다. (`/api/admin/anonymous-cleanup/run-now`, `/api/admin/users/cleanup-anonymous` 별칭 동일 지원)",
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    inactiveDays: { type: "integer", minimum: 1, maximum: 365, default: 7 },
                    batchSize: { type: "integer", minimum: 1, maximum: 200, default: 20 },
                    maxPages: { type: "integer", minimum: 1, maximum: 50, default: 10 },
                    dryRun: { type: "boolean", default: false },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "정리 실행 또는 dryRun 조회 성공" },
            400: { description: "잘못된 요청 파라미터" },
            401: { description: "관리자 인증 실패" },
            502: { description: "Supabase Admin API 조회 실패" },
            503: { description: "SUPABASE_SERVICE_ROLE_KEY 미설정" },
          },
        },
      },
      "/api/admin/users/{userKey}/ad-mode": {
        get: {
          tags: ["Admin"],
          operationId: "adminGetUserAdMode",
          summary: "[관리자] 특정 사용자의 개인 광고 모드 여부 조회",
          description:
            "특정 사용자의 `user_profiles.ad_mode_enabled` 값(기본값 `false`), 전체 광고 모드(`globalAdModeEnabled`), 최종 적용 값(`effectiveAdModeEnabled = 전체 && 개인`)을 인메모리 캐시 우선으로 조회합니다. (`GET /api/admin/users/ad-mode?userKey=...` 별칭 동일 지원)",
          parameters: [
            {
              name: "userKey",
              in: "path",
              required: true,
              schema: { type: "string", example: "web-user-1024" },
            },
            {
              name: "fresh",
              in: "query",
              required: false,
              schema: { type: "boolean", default: false },
            },
          ],
          responses: {
            200: { description: "조회 성공" },
            400: { description: "userKey 누락 또는 잘못된 인코딩" },
            401: { description: "관리자 인증 실패" },
          },
        },
        put: {
          tags: ["Admin"],
          operationId: "adminSetUserAdMode",
          summary: "[관리자] 특정 사용자의 개인 광고 모드 On/Off 변경",
          description:
            "관리자가 특정 사용자의 `user_profiles.ad_mode_enabled` 값을 On/Off 하고 인메모리 캐시에 즉시 반영합니다. (`PATCH`, `POST` 및 `/api/admin/users/ad-mode` 별칭 동일 지원)",
          parameters: [
            {
              name: "userKey",
              in: "path",
              required: true,
              schema: { type: "string", example: "web-user-1024" },
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    adModeEnabled: { type: "boolean", description: "개인 광고 모드 On/Off (enabled 별칭 지원)" },
                    enabled: { type: "boolean", description: "adModeEnabled 별칭" },
                  },
                },
                example: { adModeEnabled: true },
              },
            },
          },
          responses: {
            200: { description: "변경 성공" },
            400: { description: "잘못된 요청 값" },
            401: { description: "관리자 인증 실패" },
          },
        },
        patch: {
          tags: ["Admin"],
          operationId: "adminPatchUserAdMode",
          summary: "[관리자] 특정 사용자의 개인 광고 모드 On/Off 변경 (PUT과 동일)",
          responses: {
            200: { description: "변경 성공" },
            400: { description: "잘못된 요청 값" },
            401: { description: "관리자 인증 실패" },
          },
        },
        post: {
          tags: ["Admin"],
          operationId: "adminPostUserAdMode",
          summary: "[관리자] 특정 사용자의 개인 광고 모드 On/Off 변경 (PUT과 동일)",
          responses: {
            200: { description: "변경 성공" },
            400: { description: "잘못된 요청 값" },
            401: { description: "관리자 인증 실패" },
          },
        },
      },
      "/api/admin/schema-status": {
        get: {
          tags: ["Admin"],
          operationId: "getSchemaStatus",
          summary: "D1 questions 테이블 스키마 상태 조회",
          description:
            "Cloudflare 대시보드에 접속하지 않고도 D1 SQLite에 `questions` 테이블이 생성되었는지 여부, 컬럼 구성(`PRAGMA table_info`), 저장된 문항 수를 확인합니다.",
          responses: {
            200: {
              description: "스키마 상태 조회 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/SchemaStatusResponse" },
                  example: {
                    ok: true,
                    exists: true,
                    table: "questions",
                    rowCount: 0,
                    columns: [
                      { name: "id", type: "TEXT", notnull: false, pk: true, defaultValue: null },
                      { name: "no", type: "INTEGER", notnull: true, pk: false, defaultValue: null },
                      { name: "level", type: "TEXT", notnull: true, pk: false, defaultValue: null },
                      { name: "topic", type: "TEXT", notnull: true, pk: false, defaultValue: null },
                      { name: "q", type: "TEXT", notnull: true, pk: false, defaultValue: null },
                      { name: "options", type: "TEXT", notnull: true, pk: false, defaultValue: null },
                      { name: "answer", type: "INTEGER", notnull: true, pk: false, defaultValue: null },
                      { name: "explain", type: "TEXT", notnull: true, pk: false, defaultValue: null },
                    ],
                  },
                },
              },
            },
            500: {
              description: "D1 바인딩 누락 또는 조회 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/api/admin/init-questions": {
        post: {
          tags: ["Admin"],
          operationId: "initQuestionsTable",
          summary: "D1 questions 테이블 생성 및 선택적 초기 데이터 적재",
          description:
            "`CREATE TABLE IF NOT EXISTS questions` 를 실행해 SQLite 테이블을 즉시 생성합니다. 본문에 `{ \"seed\": true, \"questions\": [...] }` 를 함께 전달하면 전달된 문항 배열을 D1 테이블에 upsert 적재합니다. (`ADMIN_TOKEN` 시크릿이 설정된 경우 `Authorization: Bearer <token>` 또는 `X-Admin-Token` 헤더 필요)",
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/InitQuestionsRequest" },
                examples: {
                  schemaOnly: {
                    summary: "테이블 스키마만 생성",
                    value: {
                      seed: false,
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "초기화 및 상태 반환 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/InitQuestionsResponse" },
                  example: {
                    ok: true,
                    seeded: true,
                    seededCount: 60,
                    exists: true,
                    table: "questions",
                    rowCount: 60,
                    columns: [],
                  },
                },
              },
            },
            401: {
              description: "ADMIN_TOKEN 인증 실패",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
            500: {
              description: "D1 바인딩 누락 또는 초기화 오류",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/openapi.json": {
        get: {
          tags: ["System"],
          operationId: "getOpenApiSpec",
          summary: "OpenAPI 3.1 JSON 명세서 조회",
          description:
            "프론트엔드 코드 생성기(openapi-typescript, Swagger, Postman 등)가 참조할 수 있는 OpenAPI 3.1.0 JSON 문서를 반환합니다. `/api/openapi.json` 경로로도 동일하게 접근할 수 있습니다.",
          responses: {
            200: {
              description: "OpenAPI 3.1.0 JSON 문서",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    description: "OpenAPI 3.1.0 Specification Object",
                  },
                },
              },
            },
          },
        },
      },
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Supabase 로그인 JWT 토큰 또는 관리자 토큰 (`Authorization: Bearer <token>`)",
        },
        adminTokenAuth: {
          type: "apiKey",
          in: "header",
          name: "X-Admin-Token",
          description: "관리자 전용 시크릿 헤더 (`ADMIN_TOKEN`)",
        },
        userKeyAuth: {
          type: "apiKey",
          in: "header",
          name: "X-User-Key",
          description: "비로그인 사용자 식별 키 헤더",
        },
      },
      schemas: {
        AppVersionItem: {
          type: "object",
          required: ["id", "version", "isCurrent"],
          properties: {
            id: { type: "integer", example: 1 },
            version: { type: "string", example: "1.0.0" },
            title: { type: ["string", "null"], example: "365 퀴즈 · 주택 경매 권리분석 웹앱" },
            releaseNotes: { type: ["string", "null"], example: "365 퀴즈 및 경매 용어 사전 공식 웹앱 릴리스" },
            minVersion: { type: ["string", "null"], example: "1.0.0" },
            forceUpdate: { type: "boolean", example: false },
            appUrl: { type: ["string", "null"], example: null },
            isCurrent: { type: "boolean", example: true },
            createdBy: { type: ["string", "null"], example: "system" },
            createdAt: { type: ["string", "null"], example: "2026-12-22T05:00:00.000Z" },
            updatedAt: { type: ["string", "null"], example: "2026-12-22T05:00:00.000Z" },
          },
        },
        AppVersionPublicResponse: {
          type: "object",
          required: ["ok", "version", "isCurrent"],
          properties: {
            ok: { type: "boolean", example: true },
            apiVersion: { type: "string", example: "1.42.0" },
            id: { type: "integer", example: 1 },
            version: { type: "string", example: "1.0.0" },
            title: { type: ["string", "null"], example: "365 퀴즈 · 주택 경매 권리분석 웹앱" },
            releaseNotes: { type: ["string", "null"], example: "365 퀴즈 및 경매 용어 사전 공식 웹앱 릴리스" },
            minVersion: { type: ["string", "null"], example: "1.0.0" },
            forceUpdate: { type: "boolean", example: false },
            appUrl: { type: ["string", "null"], example: null },
            isCurrent: { type: "boolean", example: true },
            createdBy: { type: ["string", "null"], example: "system" },
            createdAt: { type: ["string", "null"], example: "2026-12-22T05:00:00.000Z" },
            updatedAt: { type: ["string", "null"], example: "2026-12-22T05:00:00.000Z" },
            history: {
              type: "array",
              items: { $ref: "#/components/schemas/AppVersionItem" },
              description: "history=true 전달 시 포함되는 이전 버전 목록",
            },
            totalVersions: { type: "integer", description: "등록된 총 버전 수", example: 1 },
          },
        },
        HealthResponse: {
          type: "object",
          required: ["ok", "service"],
          properties: {
            ok: {
              type: "boolean",
              description: "서버 상태 정상 여부",
              example: true,
            },
            service: {
              type: "string",
              description: "서비스 식별 이름",
              example: "auction-quiz-api",
            },
          },
        },
        AuthMeResponse: {
          type: "object",
          required: ["ok", "authenticated", "isAdmin", "role"],
          properties: {
            ok: { type: "boolean", example: true },
            authenticated: { type: "boolean", description: "유효한 Supabase JWT 인증 여부", example: true },
            sub: { type: ["string", "null"], description: "JWT sub 클레임 (Supabase 사용자 UUID)", example: "ee449ea3-1621-440e-b9df-05f8a213ef02" },
            userKey: { type: ["string", "null"], description: "DB 기록용 사용자 키", example: "ee449ea3-1621-440e-b9df-05f8a213ef02" },
            email: { type: ["string", "null"], description: "사용자 이메일", example: "admin@example.com" },
            provider: { type: ["string", "null"], description: "인증 공급자 (email, google, kakao, anonymous 등)", example: "google" },
            isAnonymous: { type: "boolean", description: "Supabase 익명 로그인(is_anonymous: true) 여부. true일 때 isAdmin은 항상 false", example: false },
            nickname: { type: ["string", "null"], description: "등록된 앱 닉네임 (미설정 시 null)", example: "경매고수" },
            displayName: { type: ["string", "null"], description: "화면 표시용 닉네임", example: "경매고수" },
            needsNickname: { type: "boolean", description: "닉네임 입력 또는 변경 필요 여부 (true면 닉네임 입력/변경 화면 유도)", example: false },
            nicknameStatus: {
              type: "string",
              enum: ["SET", "AUTO_ASSIGNED", "CONFLICT", "INVALID_SUGGESTION", "REQUIRED", "GUEST"],
              description: "닉네임 상태 (SET: 기존 설정됨, AUTO_ASSIGNED: 소셜/익명 닉네임 자동 적용됨, CONFLICT: 기본 닉네임 중복으로 변경 필요, INVALID_SUGGESTION: 기본 닉네임 형식 불가, REQUIRED: 닉네임 없음 입력 필요)",
              example: "SET",
            },
            autoAssignedNickname: { type: "boolean", description: "이번 조회에서 기본 닉네임이 자동 등록되었는지 여부", example: false },
            suggestedNickname: { type: ["string", "null"], description: "user_metadata에서 감지된 기본 닉네임 후보", example: "홍길동" },
            nicknameMessage: { type: ["string", "null"], description: "닉네임 설정/변경 안내 메시지", example: null },
            isAdmin: { type: "boolean", description: "관리자 계정(sub) 여부 (익명 JWT는 항상 false)", example: true },
            role: { type: "string", enum: ["admin", "user", "guest"], example: "admin" },
          },
        },
        QuestionItem: {
          type: "object",
          required: [
            "id",
            "no",
            "category",
            "categoryLabel",
            "level",
            "topic",
            "q",
            "options",
            "answer",
            "explain",
          ],
          properties: {
            id: {
              type: "string",
              description: "POST /api/submit의 questionId와 매칭되는 문항 고유 ID (q_1 ~ q_60)",
              example: "q_1",
            },
            no: {
              type: "integer",
              description: "문항 순번 (1 ~ 60)",
              example: 1,
            },
            category: {
              type: "string",
              enum: ["essential", "practice", "anyone"],
              description: "문제 분류 코드 ('essential': 일일 문제, 'practice': 연습 문제, 'anyone': 누구나 문제)",
              example: "essential",
            },
            categoryLabel: {
              type: "string",
              enum: ["필수 문제", "누구나 문제"],
              description: "화면 표시용 문제 분류명 ('필수 문제' 또는 '누구나 문제')",
              example: "필수 문제",
            },
            authorKey: {
              type: "string",
              description: "문항 등록자 식별 키 (기본 필수 문제는 'admin', 사용자 등록 문제는 userKey)",
              example: "admin",
            },
            level: {
              type: "string",
              description: "문항 난이도 (상/중/하)",
              example: "하",
            },
            topic: {
              type: "string",
              description: "권리분석 세부 주제",
              example: "소유자 점유 · 말소기준권리",
            },
            q: {
              type: "string",
              description: "퀴즈 문제 본문",
              example:
                "소유자 겸 채무자가 직접 거주 중인 주택 등기부 을구에 2022.04.12 근저당권, 갑구에 2023.09.01 임의경매개시결정 기입등기가 있다. 말소기준권리는?",
            },
            options: {
              type: "array",
              description: "4지선다 보기 배열",
              example: [
                "2022.04.12 근저당권",
                "2023.09.01 임의경매개시결정",
                "소유자 전입일",
                "말소기준권리 없음",
              ],
            },
            answer: {
              type: "integer",
              description: "정답 보기 인덱스 (0부터 시작)",
              example: 0,
            },
            explain: {
              type: "string",
              description: "정답 해설",
              example:
                "저당권·근저당권·압류·가압류·담보가등기·경매개시결정 중 가장 빠른 2022.04.12 근저당권이 말소기준권리입니다.",
            },
            studyInfo: {
              type: "string",
              description: "해당 문제를 풀기 위한 핵심 법률 조항, 판례 또는 권리분석 학습하기 정보 (카드 화면 요약 가이드)",
              example: "말소기준권리(저당·근저당·압류·가압류 등)보다 뒤에 설정된 권리는 낙찰로 모두 소멸합니다.",
            },
            feedback: {
              $ref: "#/components/schemas/FeedbackCounts",
              description: "좋아요/나빠요 피드백 누적 집계",
            },
            favoriteCount: {
              type: "integer",
              description: "해당 문제를 관심 체크한 전체 사용자 수",
              example: 12,
            },
            isComment: {
              type: "boolean",
              description: "해당 문제에 등록된 질문·의견(댓글)이 1개 이상 존재하는지 여부",
              example: true,
            },
            isSubmitted: {
              type: "boolean",
              description: "Bearer JWT 또는 userKey로 조회한 사용자의 최신 제출 이력이 있는지 여부",
              example: true,
            },
            selectedOption: {
              type: ["string", "null"],
              description: "사용자가 가장 최근 제출한 보기 텍스트",
              example: "2022.04.12 근저당권",
            },
            selectedOptionIndex: {
              type: ["integer", "null"],
              description: "현재 문항 보기 배열에서 사용자가 선택한 보기의 인덱스 (0부터 시작)",
              example: 0,
            },
            submittedAt: {
              type: ["string", "null"],
              description: "사용자의 최신 제출 시각",
              example: "2026-12-20 12:30:00",
            },
            submissionIsCorrect: {
              type: ["boolean", "null"],
              description: "사용자의 최신 제출 정답 여부",
              example: true,
            },
            stats: {
              $ref: "#/components/schemas/QuestionStats",
              description: "통계 포함 조회(?includeStats=true 또는 /api/admin/questions/stats) 시 포함되는 문항별·보기별 응답 통계",
            },
          },
        },
        FeedbackRequest: {
          type: "object",
          required: ["userKey", "reaction"],
          properties: {
            userKey: {
              type: "string",
              description: "사용자 고유 식별 키 (별칭: user_key)",
              example: "web-user-1024",
            },
            reaction: {
              type: "string",
              enum: ["like", "dislike"],
              description: "반응 ('like': 좋아요, 'dislike': 나빠요)",
              example: "like",
            },
          },
        },
        FeedbackCounts: {
          type: "object",
          required: ["likes", "dislikes"],
          properties: {
            likes: { type: "integer", description: "총 좋아요 갯수", example: 42 },
            dislikes: { type: "integer", description: "총 나빠요 갯수", example: 1 },
          },
        },
        FeedbackResponse: {
          type: "object",
          required: [
            "ok",
            "questionId",
            "likes",
            "dislikes",
            "userReaction",
            "promoted",
            "category",
            "categoryLabel",
          ],
          properties: {
            ok: { type: "boolean", example: true },
            questionId: { type: "string", example: "q_61" },
            likes: { type: "integer", example: 100 },
            dislikes: { type: "integer", example: 2 },
            userReaction: { type: "string", enum: ["like", "dislike"], example: "like" },
            promoted: {
              type: "boolean",
              description: "누적 좋아요 100개 달성으로 필수 문제 승격 여부",
              example: true,
            },
            category: { type: "string", enum: ["essential", "practice", "anyone"], example: "essential" },
            categoryLabel: { type: "string", enum: ["일일 문제", "연습 문제", "누구나 문제"], example: "일일 문제" },
          },
        },
        OptionStat: {
          type: "object",
          required: ["index", "text", "count", "ratio", "isCorrect"],
          properties: {
            index: { type: "integer", description: "보기 인덱스 (0부터 시작)", example: 0 },
            text: { type: "string", description: "보기 텍스트", example: "2022.04.12 근저당권" },
            count: { type: "integer", description: "해당 보기가 선택된 총 횟수", example: 20 },
            ratio: { type: "number", description: "해당 문항 전체 응답 중 이 보기의 선택 비율 (%)", example: 80 },
            isCorrect: { type: "boolean", description: "정답 보기 여부", example: true },
          },
        },
        QuestionStats: {
          type: "object",
          required: [
            "totalSubmissions",
            "correctCount",
            "incorrectCount",
            "correctRate",
            "optionCounts",
            "optionStats",
            "unmatchedCount",
          ],
          properties: {
            totalSubmissions: { type: "integer", description: "이 문항의 총 답변 제출 수", example: 25 },
            correctCount: { type: "integer", description: "정답으로 기록된 제출 수", example: 20 },
            incorrectCount: { type: "integer", description: "오답으로 기록된 제출 수", example: 5 },
            correctRate: { type: "number", description: "정답률 (%)", example: 80 },
            optionCounts: {
              type: "array",
              description: "options 배열 순서와 1:1 대응하는 각 보기의 선택 카운트 배열 (예: [20, 3, 1, 1])",
              example: [20, 3, 1, 1],
            },
            optionStats: {
              type: "array",
              description: "보기별 상세 통계 배열 (OptionStat[])",
            },
            unmatchedCount: {
              type: "integer",
              description: "현재 보기 텍스트/인덱스와 매칭되지 않은 과거 제출 건수",
              example: 0,
            },
          },
        },
        QuestionsStatsSummary: {
          type: "object",
          required: [
            "totalQuestions",
            "categoryCounts",
            "answeredQuestions",
            "totalSubmissions",
            "correctCount",
            "incorrectCount",
            "correctRate",
            "unmatchedQuestionSubmissions",
          ],
          properties: {
            totalQuestions: { type: "integer", description: "조회된 전체 문항 수", example: 60 },
            categoryCounts: {
              type: "object",
              description: "분류별 문항 수 ({ essential: 필수 문제 수, anyone: 누구나 문제 수 })",
              example: { essential: 60, anyone: 5 },
            },
            answeredQuestions: { type: "integer", description: "1건 이상 답변이 제출된 문항 수", example: 42 },
            totalSubmissions: { type: "integer", description: "전체 누적 답변 제출 수", example: 185 },
            correctCount: { type: "integer", description: "전체 정답 제출 수", example: 132 },
            incorrectCount: { type: "integer", description: "전체 오답 제출 수", example: 53 },
            correctRate: { type: "number", description: "전체 평균 정답률 (%)", example: 71.4 },
            unmatchedQuestionSubmissions: {
              type: "integer",
              description: "현재 DB 문항 ID와 매칭되지 않는 제출 건수",
              example: 0,
            },
          },
        },
        QuestionsStatsResponse: {
          type: "object",
          required: ["ok", "dataSource", "category", "source", "title", "mode", "total", "summary", "questions"],
          properties: {
            ok: { type: "boolean", description: "요청 성공 여부", example: true },
            dataSource: { type: "string", enum: ["db"], description: "데이터 출처 ('db')", example: "db" },
            category: { type: "string", enum: ["all", "essential", "anyone"], description: "문제 분류 필터", example: "all" },
            categoryLabel: { type: "string", description: "특정 분류 필터링 시 포함되는 분류명 ('필수 문제' | '누구나 문제')", example: "필수 문제" },
            source: { type: "string", enum: ["all", "web", "android"], description: "통계 필터 출처", example: "all" },
            title: { type: "string", description: "문제은행 제목", example: "365 퀴즈 주택 경매 권리분석 문제은행" },
            mode: { type: "string", description: "문제은행 순환 모드", example: "365-day-cyclic-bank" },
            total: { type: "integer", description: "조회된 DB 문항 수", example: 60 },
            day: { type: "integer", description: "day 쿼리 전달 시 포함되는 일차 값", example: 1 },
            limit: { type: "integer", description: "day 또는 limit 쿼리 전달 시 포함되는 반환 문항 수", example: 5 },
            summary: { $ref: "#/components/schemas/QuestionsStatsSummary" },
            questions: { type: "array", description: "stats 필드가 포함된 문항 목록 (QuestionItem[])" },
          },
        },
        QuestionsResponse: {
          type: "object",
          required: ["ok", "dataSource", "title", "mode", "total", "questions"],
          properties: {
            ok: {
              type: "boolean",
              description: "요청 성공 여부",
              example: true,
            },
            dataSource: {
              type: "string",
              enum: ["db"],
              description: "문제 데이터 출처 ('db': D1 questions 테이블)",
              example: "db",
            },
            category: {
              type: "string",
              enum: ["essential", "practice", "anyone"],
              description: "category 필터 쿼리 전달 시 포함되는 분류 코드",
              example: "essential",
            },
            categoryLabel: {
              type: "string",
              enum: ["필수 문제", "누구나 문제"],
              description: "category 필터 쿼리 전달 시 포함되는 분류명",
              example: "필수 문제",
            },
            source: {
              type: "string",
              enum: ["all", "web", "android"],
              description: "includeStats=true 전달 시 포함되는 통계 필터 출처",
              example: "all",
            },
            title: {
              type: "string",
              description: "문제은행 제목",
              example: "365 퀴즈 주택 경매 권리분석 문제은행",
            },
            mode: {
              type: "string",
              description: "문제은행 순환 모드",
              example: "365-day-cyclic-bank",
            },
            total: {
              type: "integer",
              description: "전체 문제은행 문항 수",
              example: 60,
            },
            day: {
              type: "integer",
              description: "day 쿼리 파라미터를 전달한 경우 포함되는 일차 값",
              example: 1,
            },
            limit: {
              type: "integer",
              description: "day 또는 limit 쿼리 파라미터를 전달한 경우 포함되는 반환 문항 수",
              example: 5,
            },
            hasNewQuestions: {
              type: "boolean",
              description: "현재 사용자 기준으로 아직 풀지 않은 신규 문제 잔여 여부",
              example: true,
            },
            allSolved: {
              type: "boolean",
              description: "등록된 모든 문제를 이미 풀어 신규 문제가 전혀 없는지 여부",
              example: false,
            },
            unsolvedCount: {
              type: "integer",
              description: "남아 있는 미풀이 신규 문제 수",
              example: 15,
            },
            message: {
              type: "string",
              description: "신규 문제가 없거나 등록된 문제가 없을 때 전달되는 안내 메시지",
              example: "신규 문제가 없습니다. 현재 등록된 모든 문제를 이미 풀었습니다.",
            },
            summary: {
              $ref: "#/components/schemas/QuestionsStatsSummary",
              description: "includeStats=true 전달 시 포함되는 전체 응답 요약 통계",
            },
            questions: {
              type: "array",
              description: "조회된 문항 목록 (QuestionItem[])",
            },
          },
        },
        CreateAnyoneQuestionRequest: {
          type: "object",
          required: ["topic", "q", "options", "answer"],
          properties: {
            userKey: {
              type: "string",
              default: "anonymous",
              description: "등록 사용자 식별 키 (별칭: authorKey, user_key, author_key)",
              example: "web-user-1024",
            },
            level: {
              type: "string",
              default: "중",
              description: "문항 난이도 (예: 상, 중, 하). 생략 시 '중'으로 저장",
              example: "중",
            },
            topic: {
              type: "string",
              description: "권리분석 세부 주제",
              example: "경매 실전 · 선순위 임차인",
            },
            q: {
              type: "string",
              description: "퀴즈 문제 본문",
              example: "배당요구를 하지 않은 대항력 있는 선순위 임차인의 보증금은 누가 부담하나요?",
            },
            options: {
              type: "array",
              description: "비어 있지 않은 보기 문자열 배열 (최소 2개 이상)",
              example: ["낙찰자가 인수한다", "전 소유자가 갚는다", "법원이 배당한다", "자동 소멸한다"],
            },
            answer: {
              type: "integer",
              description: "정답 보기 인덱스 (0 ~ options.length - 1)",
              example: 0,
            },
            explain: {
              type: "string",
              default: "",
              description: "정답 해설 (선택)",
              example: "배당요구를 하지 않은 선순위 임차인의 보증금은 낙찰자가 인수합니다.",
            },
          },
        },
        CreateAnyoneQuestionResponse: {
          type: "object",
          required: ["ok", "dataSource", "category", "categoryLabel", "total", "question"],
          properties: {
            ok: { type: "boolean", description: "등록 성공 여부", example: true },
            dataSource: { type: "string", enum: ["db"], description: "데이터 출처 ('db')", example: "db" },
            category: { type: "string", enum: ["anyone"], description: "문제 분류 코드 ('anyone')", example: "anyone" },
            categoryLabel: { type: "string", enum: ["누구나 문제"], description: "문제 분류명 ('누구나 문제')", example: "누구나 문제" },
            total: { type: "integer", description: "등록 후 DB 전체 문항 수", example: 61 },
            question: { $ref: "#/components/schemas/QuestionItem" },
          },
        },
        CreateQuestionRequest: {
          type: "object",
          required: ["topic", "q", "options", "answer"],
          properties: {
            category: {
              type: "string",
              enum: ["essential", "practice", "anyone"],
              default: "essential",
              description: "문제 분류 ('essential': 일일 문제, 'practice': 연습 문제, 'anyone': 누구나 문제). 생략 시 'essential'로 저장",
              example: "essential",
            },
            authorKey: {
              type: "string",
              default: "admin",
              description: "등록자 식별 키 (선택, 생략 시 'admin')",
              example: "admin",
            },
            level: {
              type: "string",
              default: "중",
              description: "문항 난이도 (예: 상, 중, 하). 생략 시 '중'으로 저장",
              example: "중",
            },
            topic: {
              type: "string",
              description: "권리분석 세부 주제",
              example: "주택임대차보호법 · 최우선변제권",
            },
            q: {
              type: "string",
              description: "퀴즈 문제 본문",
              example: "소액임차인이 배당요구 종기까지 유지해야 하는 요건은?",
            },
            options: {
              type: "array",
              description: "비어 있지 않은 보기 문자열 배열 (최소 2개 이상)",
              example: ["대항력 유지", "확정일자 재발급", "소유자 동의서", "전세권 등기"],
            },
            answer: {
              type: "integer",
              description: "정답 보기 인덱스 (0 ~ options.length - 1)",
              example: 0,
            },
            explain: {
              type: "string",
              default: "",
              description: "정답 해설 (선택)",
              example: "배당요구 종기까지 대항력(점유+주민등록)을 유지해야 합니다.",
            },
            no: {
              type: "integer",
              description: "문항 순번 (선택, 생략 시 현재 최대값 + 1 자동 부여)",
              example: 61,
            },
            id: {
              type: "string",
              description: "문항 ID (선택, 생략 시 q_{no} 자동 부여)",
              example: "q_61",
            },
          },
        },
        CreateQuestionResponse: {
          type: "object",
          required: ["ok", "dataSource", "total", "question"],
          properties: {
            ok: { type: "boolean", description: "저장 성공 여부", example: true },
            dataSource: { type: "string", enum: ["db"], description: "데이터 출처 ('db')", example: "db" },
            total: { type: "integer", description: "추가 후 DB 전체 문항 수", example: 61 },
            question: { $ref: "#/components/schemas/QuestionItem" },
          },
        },
        UpdateQuestionRequest: {
          type: "object",
          properties: {
            category: {
              type: "string",
              enum: ["essential", "practice", "anyone"],
              description: "변경할 문제 분류 ('essential': 일일 문제, 'practice': 연습 문제, 'anyone': 누구나 문제)",
              example: "essential",
            },
            authorKey: { type: "string", description: "변경할 작성자 키", example: "admin" },
            level: { type: "string", description: "수정할 난이도", example: "중" },
            topic: { type: "string", description: "수정할 주제", example: "말소기준권리" },
            q: { type: "string", description: "수정할 문제 본문", example: "수정된 질문 내용" },
            options: {
              type: "array",
              description: "수정할 보기 배열 (최소 2개 이상)",
              example: ["보기1", "보기2", "보기3", "보기4"],
            },
            answer: {
              type: "integer",
              description: "수정할 정답 인덱스 (0 ~ options.length - 1)",
              example: 1,
            },
            explain: { type: "string", description: "수정할 해설", example: "수정된 해설" },
            no: { type: "integer", description: "변경할 문항 순번", example: 1 },
          },
        },
        UpdateQuestionResponse: {
          type: "object",
          required: ["ok", "dataSource", "question"],
          properties: {
            ok: { type: "boolean", description: "수정 성공 여부", example: true },
            dataSource: { type: "string", enum: ["db"], description: "데이터 출처 ('db')", example: "db" },
            question: { $ref: "#/components/schemas/QuestionItem" },
          },
        },
        DeleteQuestionResponse: {
          type: "object",
          required: ["ok", "dataSource", "deleted", "id", "total"],
          properties: {
            ok: { type: "boolean", description: "삭제 성공 여부", example: true },
            dataSource: { type: "string", enum: ["db"], description: "데이터 출처 ('db')", example: "db" },
            deleted: { type: "boolean", description: "삭제 완료 여부", example: true },
            id: { type: "string", description: "삭제된 문항 ID", example: "q_61" },
            total: { type: "integer", description: "삭제 후 DB 전체 문항 수", example: 60 },
          },
        },
        ResetQuestionsRequest: {
          type: "object",
          properties: {
            reseed: {
              type: "boolean",
              default: true,
              description: "true(기본값)면 전체 삭제 후 원본 60문항 복구, false면 0건으로 비움",
              example: true,
            },
          },
        },
        ResetQuestionsResponse: {
          type: "object",
          required: ["ok", "dataSource", "deletedCount", "reseeded", "restoredCount", "total"],
          properties: {
            ok: { type: "boolean", description: "초기화 성공 여부", example: true },
            dataSource: { type: "string", enum: ["db"], description: "데이터 출처 ('db')", example: "db" },
            deletedCount: { type: "integer", description: "초기화 직전 삭제된 기존 DB 문항 수", example: 62 },
            reseeded: { type: "boolean", description: "원본 60문항 복구 여부", example: true },
            restoredCount: { type: "integer", description: "복구 삽입된 문항 수", example: 60 },
            total: { type: "integer", description: "초기화 완료 후 DB에 남아 있는 전체 문항 수", example: 60 },
          },
        },
        SubmitRequest: {
          type: "object",
          required: ["userKey", "questionId"],
          properties: {
            userKey: {
              type: "string",
              description: "사용자 고유 식별 키 (별칭: user_key). Bearer JWT 전달 시 생략 가능",
              example: "web-user-1024",
              "x-aliases": ["user_key"],
            },
            questionId: {
              type: "string",
              description: "퀴즈 문항 ID (별칭: question_id). 공백 제거 후 비어있으면 400, 없는 문항이면 404 반환",
              example: "q_1",
              "x-aliases": ["question_id"],
            },
            day: {
              type: "integer",
              minimum: 1,
              maximum: 365,
              description: "제출한 퀴즈 일차 (별칭: quizDay, quiz_day)",
              example: 344,
              "x-aliases": ["quizDay", "quiz_day"],
            },
            selectedIndex: {
              type: "integer",
              minimum: 0,
              description: "사용자가 선택한 보기 인덱스 (별칭: selected_index). selectedOption 또는 selectedIndex 중 하나 이상 필수",
              example: 0,
              "x-aliases": ["selected_index"],
            },
            selectedOption: {
              type: "string",
              description: "사용자가 선택한 보기 값 (별칭: selected_option). selectedIndex 미전달 시 보기 텍스트/번호로 서버가 채점",
              example: "2",
              "x-aliases": ["selected_option"],
            },
            isCorrect: {
              type: ["boolean", "integer", "string"],
              deprecated: true,
              description:
                "(하위 호환용, 서버에서 무시됨) 점수 조작 방지를 위해 실제 정답 여부는 서버가 문항 정답과 대조해 계산합니다.",
              example: true,
              "x-aliases": ["is_correct"],
            },
            mode: {
              type: "string",
              enum: ["normal", "retry", "review"],
              default: "normal",
              description:
                "풀이 모드 (별칭: solveMode, solve_mode, attemptMode). 이미 푼 문항은 normal로 요청해도 서버가 retry(0점)로 판정",
              example: "normal",
              "x-aliases": ["solveMode", "solve_mode", "attemptMode"],
            },
            isRetry: {
              type: "boolean",
              default: false,
              description: "다시풀기 여부 (별칭: is_retry). true 시 티어 점수 0점 처리",
              "x-aliases": ["is_retry"],
            },
            isReview: {
              type: "boolean",
              default: false,
              description: "복습 여부 (별칭: is_review). true 시 기존 풀이 문항 정답에만 2점(1/10) 부여",
              "x-aliases": ["is_review"],
            },
            source: {
              type: "string",
              enum: ["web", "android"],
              default: "android",
              description: "요청 출처 클라이언트. 'web' 이면 'web', 그 외의 값은 'android' 로 정규화",
              example: "web",
            },
            nickname: {
              type: "string",
              description: "비인증(userKey 기반) 폴백용 표시 이름 (선택, 최대 20자, 별칭: nickName). user_ranks.display_name이 비어 있을 때만 저장됨",
              example: "학습자1024",
              "x-aliases": ["nickName"],
            },
          },
        },
        SubmitSuccessResponse: {
          type: "object",
          required: ["ok", "id"],
          properties: {
            ok: {
              type: "boolean",
              description: "저장 성공 여부",
              example: true,
            },
            id: {
              type: ["integer", "null"],
              description: "D1 submissions 테이블에 생성된 row ID",
              example: 1,
            },
            userKey: {
              type: "string",
              description: "사용자 키",
              example: "web-user-1024",
            },
            questionId: {
              type: "string",
              description: "정규화된 문항 ID",
              example: "q_1",
            },
            selectedIndex: {
              type: ["integer", "null"],
              description: "서버에서 해석한 선택 보기 인덱스",
              example: 0,
            },
            correctIndex: {
              type: "integer",
              description: "서버 채점 기준 정답 인덱스",
              example: 0,
            },
            isCorrect: {
              type: "boolean",
              description: "서버에서 실제 문항 정답과 대조해 계산한 정답 여부",
              example: true,
            },
            solveMode: {
              type: "string",
              enum: ["normal", "retry", "review"],
              description: "요청 처리 모드",
              example: "normal",
            },
          },
        },
        InitQuestionsRequest: {
          type: "object",
          properties: {
            seed: {
              type: "boolean",
              default: false,
              description: "true와 함께 questions 배열 전달 시 questions 테이블에 함께 적재(upsert)",
              example: false,
            },
          },
        },
        SchemaStatusResponse: {
          type: "object",
          required: ["ok", "exists", "table", "rowCount", "columns"],
          properties: {
            ok: { type: "boolean", description: "성공 여부", example: true },
            exists: { type: "boolean", description: "questions 테이블 존재 여부", example: true },
            table: { type: "string", description: "테이블 이름", example: "questions" },
            rowCount: { type: "integer", description: "현재 저장된 행 수", example: 60 },
            columns: { type: "array", description: "SQLite 컬럼 메타데이터 배열" },
          },
        },
        InitQuestionsResponse: {
          type: "object",
          required: ["ok", "seeded", "seededCount", "exists", "table", "rowCount"],
          properties: {
            ok: { type: "boolean", description: "성공 여부", example: true },
            seeded: { type: "boolean", description: "시드 데이터 적재 실행 여부", example: true },
            seededCount: { type: "integer", description: "적재된 문항 수", example: 60 },
            exists: { type: "boolean", description: "테이블 존재 여부", example: true },
            table: { type: "string", description: "테이블 이름", example: "questions" },
            rowCount: { type: "integer", description: "초기화 후 전체 행 수", example: 60 },
            columns: { type: "array", description: "SQLite 컬럼 메타데이터 배열" },
          },
        },
        ErrorResponse: {
          type: "object",
          required: ["ok", "error"],
          properties: {
            ok: {
              type: "boolean",
              description: "항상 false",
              example: false,
            },
            error: {
              type: "string",
              description: "사용자에게 표시 가능한 한국어 오류 메시지",
              example: "userKey, questionId, selectedOption 값이 필요합니다.",
            },
            detail: {
              type: "string",
              description: "500 내부 오류 발생 시 포함되는 상세 예외 메시지 (선택)",
              example: "Unexpected token in JSON",
            },
          },
        },
      },
    },
  };
}
