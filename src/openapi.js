/**
 * Single source of truth for the auction-quiz-api OpenAPI 3.1.0 specification.
 * Update this file whenever endpoints, request payloads, or response schemas change
 * so both `/openapi.json` and `/docs` stay in sync for frontend developers.
 */

export const API_VERSION = "1.4.0";

export const API_CHANGELOG = [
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
        name: "System",
        description: "서비스 상태 및 API 명세 확인 엔드포인트",
      },
      {
        name: "Quiz",
        description: "퀴즈 문제 조회 및 풀이 결과 저장 엔드포인트",
      },
      {
        name: "Admin",
        description: "D1 SQLite 스키마 자동 초기화 및 테이블 상태 조회 엔드포인트",
      },
    ],
    "x-changelog": API_CHANGELOG,
    paths: {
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
      "/api/questions": {
        get: {
          tags: ["Quiz"],
          operationId: "getQuizQuestionsFromJson",
          summary: "퀴즈 문제은행 조회 (JSON 파일 기반)",
          description:
            "Worker 내부 정적 JSON 파일(`src/question.json`, 총 60문항)을 직접 읽어 `id`(`q_1`~`q_60`)와 `no`(`1`~`60`)를 붙여 반환합니다. DB를 거치지 않고 빠른 정적 문제은행이 필요할 때 사용합니다. (`dataSource: \"json\"`)",
          parameters: [
            {
              name: "day",
              in: "query",
              required: false,
              description: "조회할 연중 일차 (1~365). 지정 시 해당 일차부터 순환 슬라이싱하며 limit 기본값은 5입니다.",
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
              description: "반환할 문항 수 (1 이상, 최대 전체 문항 수). day와 함께 사용하거나 단독으로 사용할 수 있습니다.",
              schema: {
                type: "integer",
                minimum: 1,
                maximum: 60,
                default: 5,
                example: 5,
              },
            },
          ],
          responses: {
            200: {
              description: "JSON 문제은행 조회 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/QuestionsResponse" },
                  example: {
                    ok: true,
                    dataSource: "json",
                    title: "365 퀴즈 주택 경매 권리분석 문제은행",
                    mode: "365-day-cyclic-bank",
                    total: 60,
                    day: 1,
                    limit: 5,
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
                      },
                    ],
                  },
                },
              },
            },
            400: {
              description: "유효하지 않은 day 또는 limit 쿼리 파라미터",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ErrorResponse" },
                  example: {
                    ok: false,
                    error: "day 파라미터는 1 이상 365 이하의 정수여야 합니다.",
                  },
                },
              },
            },
          },
        },
      },
      "/api/db/questions": {
        get: {
          tags: ["Quiz"],
          operationId: "getQuizQuestionsFromDb",
          summary: "퀴즈 문제은행 조회 (D1 SQLite DB 기반)",
          description:
            "Cloudflare D1 `questions` 테이블에서 문제를 실시간 조회합니다(`ORDER BY no ASC`). 응답 스키마와 `?day=1..365&limit=5` 파라미터 규칙은 JSON API(`/api/questions`)와 동일하며 `dataSource: \"db\"` 로 구분됩니다. 테이블에 아직 문항이 적재되지 않았으면 `total: 0, questions: []` 를 반환합니다.",
          parameters: [
            {
              name: "day",
              in: "query",
              required: false,
              description: "조회할 연중 일차 (1~365). 지정 시 해당 일차부터 순환 슬라이싱하며 limit 기본값은 5입니다.",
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
                      },
                    ],
                  },
                },
              },
            },
            400: {
              description: "유효하지 않은 day 또는 limit 쿼리 파라미터",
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
      "/api/submit": {
        post: {
          tags: ["Quiz"],
          operationId: "submitQuizAnswer",
          summary: "퀴즈 답안 제출 저장",
          description:
            "사용자의 퀴즈 선택 결과 및 정답 여부를 Cloudflare D1 데이터베이스(`submissions` 테이블)에 기록합니다. camelCase와 snake_case 필드명을 모두 허용합니다.",
          requestBody: {
            required: true,
            description:
              "camelCase(`userKey`, `questionId`, `selectedOption`, `isCorrect`) 또는 snake_case(`user_key`, `question_id`, `selected_option`, `is_correct`) 중 한 가지 형식으로 전달할 수 있습니다.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SubmitRequest" },
                examples: {
                  webClient: {
                    summary: "웹 클라이언트 제출 예시",
                    value: {
                      userKey: "web-user-1024",
                      questionId: "q-001",
                      selectedOption: "2",
                      isCorrect: true,
                      source: "web",
                    },
                  },
                  androidSnakeCase: {
                    summary: "안드로이드(snake_case) 제출 예시",
                    value: {
                      user_key: "android-device-abc",
                      question_id: "q-005",
                      selected_option: "1",
                      is_correct: 0,
                      source: "android",
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: "제출 저장 성공",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/SubmitSuccessResponse" },
                  example: {
                    ok: true,
                    id: 1,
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
            "`CREATE TABLE IF NOT EXISTS questions` 를 실행해 SQLite 테이블을 즉시 생성합니다. 본문에 `{ \"seed\": true }` 를 함께 전달하면 `src/question.json`의 60문항을 D1 테이블에 upsert 적재합니다. (`ADMIN_TOKEN` 시크릿이 설정된 경우 `Authorization: Bearer <token>` 또는 `X-Admin-Token` 헤더 필요)",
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
                  schemaAndSeed: {
                    summary: "테이블 생성 + 60문항 적재",
                    value: {
                      seed: true,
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
      schemas: {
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
        QuestionItem: {
          type: "object",
          required: ["id", "no", "level", "topic", "q", "options", "answer", "explain"],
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
              enum: ["json", "db"],
              description: "문제 데이터 출처 ('json': 내부 question.json 파일, 'db': D1 questions 테이블)",
              example: "db",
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
            questions: {
              type: "array",
              description: "조회된 문항 목록 (QuestionItem[])",
            },
          },
        },
        SubmitRequest: {
          type: "object",
          required: ["userKey", "questionId", "selectedOption"],
          properties: {
            userKey: {
              type: "string",
              description: "사용자 고유 식별 키 (별칭: user_key). 공백 제거 후 비어있으면 400 오류 반환",
              example: "web-user-1024",
              "x-aliases": ["user_key"],
            },
            questionId: {
              type: "string",
              description: "퀴즈 문항 ID (별칭: question_id). 공백 제거 후 비어있으면 400 오류 반환",
              example: "q-001",
              "x-aliases": ["question_id"],
            },
            selectedOption: {
              type: "string",
              description: "사용자가 선택한 보기 값 (별칭: selected_option). 공백 제거 후 비어있으면 400 오류 반환",
              example: "2",
              "x-aliases": ["selected_option"],
            },
            isCorrect: {
              type: ["boolean", "integer", "string"],
              default: false,
              description:
                "정답 여부 (별칭: is_correct). true, 1, '1', 'true' 는 1(정답), 그 외는 0(오답)으로 저장",
              example: true,
              "x-aliases": ["is_correct"],
            },
            source: {
              type: "string",
              enum: ["web", "android"],
              default: "android",
              description: "요청 출처 클라이언트. 'web' 이면 'web', 그 외의 값은 'android' 로 정규화",
              example: "web",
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
          },
        },
        InitQuestionsRequest: {
          type: "object",
          properties: {
            seed: {
              type: "boolean",
              default: false,
              description: "true 전달 시 src/question.json의 60문항을 questions 테이블에 함께 적재(upsert)",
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
