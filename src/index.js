import { getOpenApiSpec } from "./openapi.js";
import { renderDocsHtml } from "./docsPage.js";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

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
