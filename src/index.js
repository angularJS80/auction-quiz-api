import { getOpenApiSpec } from "./openapi.js";
import { renderDocsHtml } from "./docsPage.js";
import {
  ensureQuestionsSchema,
  getQuestionsFromDb,
  getQuestionsSchemaStatus,
  seedQuestionsToDb,
} from "./db.js";
import questionBank from "./question.json" with { type: "json" };

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Admin-Token",
};

const BANK_TITLE = questionBank.title || "365 퀴즈 · 주택 경매 권리분석 문제은행";
const BANK_MODE = questionBank.mode || "365-day-cyclic-bank";
const ALL_QUESTIONS = (Array.isArray(questionBank.questions) ? questionBank.questions : []).map(
  (q, index) => ({
    id: `q_${index + 1}`,
    no: index + 1,
    ...q,
  })
);

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
    },
  });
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

function isAdminAuthorized(request, env) {
  if (!env.ADMIN_TOKEN) {
    return true;
  }
  const authHeader = request.headers.get("Authorization") || "";
  const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const headerToken = (request.headers.get("X-Admin-Token") || "").trim();
  return bearerToken === env.ADMIN_TOKEN || headerToken === env.ADMIN_TOKEN;
}

function parseQuestionsQuery(url) {
  const dayParam = url.searchParams.get("day");
  const limitParam = url.searchParams.get("limit");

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

  return { dayNum, limitNum };
}

function buildQuestionsResponse(allItems, dataSource, dayNum, limitNum) {
  const total = allItems.length;
  const effectiveLimit = limitNum !== null ? Math.min(limitNum, total) : null;

  let questions = allItems;
  if (dayNum !== null && total > 0) {
    const count = Math.min(effectiveLimit ?? 5, total);
    const startIdx = (dayNum - 1) % total;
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (env.DB && url.pathname.startsWith("/api/")) {
      try {
        await ensureQuestionsSchema(env.DB);
      } catch (err) {
        console.warn("D1 schema auto-init warning:", err);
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

    if (url.pathname === "/api/admin/schema-status" && request.method === "GET") {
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

    if (url.pathname === "/api/admin/init-questions" && request.method === "POST") {
      if (!isAdminAuthorized(request, env)) {
        return jsonResponse(
          {
            ok: false,
            error: "관리자 인증 토큰이 올바르지 않습니다.",
          },
          401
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
      try {
        let body = {};
        const rawText = await request.text();
        if (rawText.trim()) {
          body = JSON.parse(rawText);
        }
        const shouldSeed = body.seed === true;

        let seededCount = 0;
        if (shouldSeed) {
          seededCount = await seedQuestionsToDb(env.DB, ALL_QUESTIONS);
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

    if (url.pathname === "/api/questions" && request.method === "GET") {
      const parsed = parseQuestionsQuery(url);
      if (parsed.error) {
        return jsonResponse({ ok: false, error: parsed.error }, 400);
      }
      return jsonResponse(
        buildQuestionsResponse(ALL_QUESTIONS, "json", parsed.dayNum, parsed.limitNum)
      );
    }

    if (url.pathname === "/api/db/questions" && request.method === "GET") {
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
      try {
        const dbQuestions = await getQuestionsFromDb(env.DB);
        return jsonResponse(
          buildQuestionsResponse(dbQuestions, "db", parsed.dayNum, parsed.limitNum)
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

    if (url.pathname === "/api/submit" && request.method === "POST") {
      try {
        const body = await request.json();

        const userKey = String(body.userKey ?? body.user_key ?? "").trim();
        const questionId = String(body.questionId ?? body.question_id ?? "").trim();
        const selectedOption = String(
          body.selectedOption ?? body.selected_option ?? ""
        ).trim();
        const rawCorrect = body.isCorrect ?? body.is_correct ?? false;
        const isCorrect =
          rawCorrect === true || rawCorrect === 1 || rawCorrect === "1" || rawCorrect === "true"
            ? 1
            : 0;
        const rawSource = String(body.source ?? "android").trim().toLowerCase();
        const source = rawSource === "web" ? "web" : "android";

        if (!userKey || !questionId || !selectedOption) {
          return jsonResponse(
            {
              ok: false,
              error: "userKey, questionId, selectedOption 값이 필요합니다.",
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

        const result = await env.DB.prepare(
          `INSERT INTO submissions (user_key, question_id, selected_option, is_correct, source)
           VALUES (?1, ?2, ?3, ?4, ?5)`
        )
          .bind(userKey, questionId, selectedOption, isCorrect, source)
          .run();

        return jsonResponse({
          ok: true,
          id: result.meta?.last_row_id ?? null,
        });
      } catch (err) {
        return jsonResponse(
          {
            ok: false,
            error: "요청 처리 중 오류가 발생했습니다.",
            detail: err instanceof Error ? err.message : String(err),
          },
          500
        );
      }
    }

    return jsonResponse({ ok: false, error: "Not found" }, 404);
  },
};
