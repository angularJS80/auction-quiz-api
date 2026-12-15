import { getOpenApiSpec } from "./openapi.js";
import { renderDocsHtml } from "./docsPage.js";
import questionBank from "./question.json" with { type: "json" };

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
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

    if (url.pathname === "/api/questions" && request.method === "GET") {
      const dayParam = url.searchParams.get("day");
      const limitParam = url.searchParams.get("limit");
      const total = ALL_QUESTIONS.length;

      let dayNum = null;
      if (dayParam !== null && dayParam.trim() !== "") {
        const parsedDay = Number(dayParam);
        if (!Number.isInteger(parsedDay) || parsedDay < 1 || parsedDay > 365) {
          return jsonResponse(
            {
              ok: false,
              error: "day 파라미터는 1 이상 365 이하의 정수여야 합니다.",
            },
            400
          );
        }
        dayNum = parsedDay;
      }

      let limitNum = null;
      if (limitParam !== null && limitParam.trim() !== "") {
        const parsedLimit = Number(limitParam);
        if (!Number.isInteger(parsedLimit) || parsedLimit < 1) {
          return jsonResponse(
            {
              ok: false,
              error: "limit 파라미터는 1 이상의 정수여야 합니다.",
            },
            400
          );
        }
        limitNum = Math.min(parsedLimit, total);
      }

      let questions = ALL_QUESTIONS;
      if (dayNum !== null && total > 0) {
        const count = Math.min(limitNum ?? 5, total);
        const startIdx = (dayNum - 1) % total;
        const picked = [];
        for (let slot = 0; slot < count; slot++) {
          const idx = (startIdx + slot) % total;
          picked.push(ALL_QUESTIONS[idx]);
        }
        questions = picked;
      } else if (limitNum !== null) {
        questions = ALL_QUESTIONS.slice(0, limitNum);
      }

      const payload = {
        ok: true,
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

      return jsonResponse(payload);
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
