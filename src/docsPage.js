/**
 * Renders a self-contained, interactive API Reference HTML page driven directly
 * by the OpenAPI 3.1.0 specification object from src/openapi.js.
 */

function escapeHtmlForScript(jsonString) {
  return jsonString.replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

export function renderDocsHtml(spec) {
  const serializedSpec = escapeHtmlForScript(JSON.stringify(spec));

  return `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>auction-quiz-api · API 명세서</title>
    <meta name="description" content="프론트엔드 개발자를 위한 auction-quiz-api OpenAPI 3.1 명세서 및 테스트 콘솔" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
    <style>
      :root {
        --bg: #ffffff;
        --surface: #f8fafc;
        --surface-hover: #f1f5f9;
        --ink: #0f172a;
        --ink-muted: #475569;
        --ink-subtle: #64748b;
        --border: rgba(15, 23, 42, 0.1);
        --border-strong: rgba(15, 23, 42, 0.18);
        --accent: #2563eb;
        --accent-hover: #1d4ed8;
        --accent-soft: #eff6ff;
        --get: #047857;
        --get-bg: #ecfdf5;
        --post: #1d4ed8;
        --post-bg: #eff6ff;
        --err: #b91c1c;
        --err-bg: #fef2f2;
        --code-bg: #0f172a;
        --code-ink: #e2e8f0;
        --radius: 8px;
        --font-sans: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      }

      * {
        box-sizing: border-box;
      }

      html {
        scroll-behavior: smooth;
      }

      body {
        margin: 0;
        background: var(--bg);
        color: var(--ink);
        font-family: var(--font-sans);
        font-size: 15px;
        line-height: 1.6;
        -webkit-font-smoothing: antialiased;
      }

      a {
        color: inherit;
        text-decoration: none;
      }

      code, pre, textarea.code-input {
        font-family: var(--font-mono);
        font-variant-numeric: tabular-nums;
      }

      button {
        font-family: inherit;
        cursor: pointer;
      }

      button:focus-visible,
      a:focus-visible,
      input:focus-visible,
      textarea:focus-visible {
        outline: 2px solid var(--accent);
        outline-offset: 2px;
      }

      /* Top Bar (3-zone contract) */
      .topbar {
        position: sticky;
        top: 0;
        z-index: 30;
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(8px);
        border-bottom: 1px solid var(--border);
      }

      .topbar-inner {
        max-width: 1360px;
        margin: 0 auto;
        padding: 12px 24px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 32px;
      }

      .brand {
        font-size: 16px;
        font-weight: 700;
        letter-spacing: -0.02em;
        color: var(--ink);
        white-space: nowrap;
        flex-shrink: 0;
      }

      .topnav {
        display: flex;
        align-items: center;
        gap: 24px;
      }

      .topnav a {
        font-size: 14px;
        font-weight: 500;
        color: var(--ink-muted);
        white-space: nowrap;
        flex-shrink: 0;
        transition: color 150ms cubic-bezier(0.16, 1, 0.3, 1);
      }

      .topnav a:hover {
        color: var(--ink);
        text-decoration: underline;
        text-underline-offset: 6px;
      }

      .topbar-actions {
        display: flex;
        align-items: center;
        flex-shrink: 0;
      }

      .btn-primary {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 8px 16px;
        min-height: 40px;
        font-size: 13px;
        font-weight: 600;
        color: #ffffff;
        background: var(--accent);
        border: 1px solid var(--accent);
        border-radius: var(--radius);
        white-space: nowrap;
        flex-shrink: 0;
        transition: background 150ms cubic-bezier(0.16, 1, 0.3, 1);
      }

      .btn-primary:hover {
        background: var(--accent-hover);
      }

      .btn-secondary {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 8px 14px;
        min-height: 36px;
        font-size: 13px;
        font-weight: 500;
        color: var(--ink);
        background: var(--bg);
        border: 1px solid var(--border-strong);
        border-radius: 6px;
        white-space: nowrap;
        flex-shrink: 0;
        transition: background 150ms cubic-bezier(0.16, 1, 0.3, 1);
      }

      .btn-secondary:hover {
        background: var(--surface-hover);
      }

      /* Main Layout */
      .layout {
        max-width: 1360px;
        margin: 0 auto;
        display: grid;
        grid-template-columns: 260px minmax(0, 1fr);
        gap: 48px;
        padding: 32px 24px 80px;
      }

      /* Sidebar */
      .sidebar {
        position: sticky;
        top: 84px;
        align-self: start;
        max-height: calc(100vh - 108px);
        overflow-y: auto;
        padding-right: 12px;
      }

      .sidebar-search {
        width: 100%;
        padding: 8px 12px;
        font-size: 13px;
        color: var(--ink);
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 6px;
        margin-bottom: 20px;
      }

      .sidebar-group {
        margin-bottom: 24px;
      }

      .sidebar-heading {
        font-size: 12px;
        font-weight: 600;
        color: var(--ink-subtle);
        margin: 0 0 8px 8px;
      }

      .sidebar-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .sidebar-link {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 10px;
        border-radius: 6px;
        font-size: 13px;
        color: var(--ink-muted);
        transition: background 150ms ease, color 150ms ease;
      }

      .sidebar-link:hover {
        background: var(--surface-hover);
        color: var(--ink);
      }

      .method-tag {
        font-family: var(--font-mono);
        font-size: 11px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 4px;
        flex-shrink: 0;
      }

      .method-GET {
        color: var(--get);
        background: var(--get-bg);
      }

      .method-POST {
        color: var(--post);
        background: var(--post-bg);
      }

      .method-PATCH,
      .method-PUT {
        color: #b45309;
        background: #fffbeb;
      }

      .method-DELETE {
        color: var(--err);
        background: var(--err-bg);
      }

      .sidebar-path {
        font-family: var(--font-mono);
        font-size: 12px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      /* Content Sections */
      .content {
        min-width: 0;
        max-width: 920px;
      }

      .hero {
        padding-bottom: 32px;
        border-bottom: 1px solid var(--border);
      }

      .meta-line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        color: var(--ink-subtle);
        margin-bottom: 12px;
        font-variant-numeric: tabular-nums;
      }

      h1 {
        margin: 0 0 12px;
        font-size: clamp(1.85rem, 3vw, 2.5rem);
        font-weight: 700;
        letter-spacing: -0.03em;
        line-height: 1.15;
        text-wrap: balance;
      }

      .lead {
        margin: 0 0 24px;
        font-size: 16px;
        color: var(--ink-muted);
        max-width: 68ch;
      }

      .endpoint-strip {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 16px;
        margin-top: 20px;
      }

      .surface-box {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        padding: 16px;
      }

      .surface-label {
        font-size: 12px;
        font-weight: 600;
        color: var(--ink-subtle);
        margin-bottom: 6px;
      }

      .copy-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      .mono-url {
        font-family: var(--font-mono);
        font-size: 13px;
        color: var(--ink);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .auth-box {
        margin-top: 16px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        padding: 16px;
      }

      .auth-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 12px;
      }

      .auth-title-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .auth-status {
        font-size: 12px;
        font-weight: 600;
        padding: 2px 8px;
        border-radius: 4px;
        background: var(--bg);
        border: 1px solid var(--border);
        color: var(--ink-subtle);
      }

      .auth-status.active {
        color: var(--get);
        background: var(--get-bg);
        border-color: rgba(4, 120, 87, 0.25);
      }

      .auth-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 12px;
      }

      .auth-field label {
        display: block;
        font-family: var(--font-mono);
        font-size: 12px;
        font-weight: 600;
        color: var(--ink-muted);
        margin-bottom: 4px;
      }

      .auth-field input {
        width: 100%;
        padding: 8px 10px;
        font-family: var(--font-mono);
        font-size: 12.5px;
        color: var(--ink);
        background: var(--bg);
        border: 1px solid var(--border-strong);
        border-radius: 6px;
      }

      .auth-hint {
        margin: 10px 0 0;
        font-size: 12.5px;
        color: var(--ink-subtle);
      }

      .runner-auth-link {
        font-size: 12px;
        color: var(--ink-subtle);
        text-decoration: underline;
        text-underline-offset: 3px;
      }

      .runner-auth-link.active {
        color: var(--get);
        font-weight: 600;
      }

      /* Section Blocks */
      .section {
        padding: 36px 0;
        border-bottom: 1px solid var(--border);
      }

      .section:last-child {
        border-bottom: none;
      }

      .section-title {
        margin: 0 0 8px;
        font-size: 22px;
        font-weight: 700;
        letter-spacing: -0.02em;
      }

      .section-desc {
        margin: 0 0 24px;
        color: var(--ink-muted);
        font-size: 14px;
      }

      /* Endpoint Blocks */
      .endpoint-block {
        padding: 28px 0;
        border-top: 1px solid var(--border);
      }

      .endpoint-block:first-of-type {
        border-top: none;
        padding-top: 8px;
      }

      .endpoint-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 10px;
      }

      .endpoint-title-group {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .endpoint-path {
        font-family: var(--font-mono);
        font-size: 16px;
        font-weight: 600;
        color: var(--ink);
      }

      .endpoint-summary {
        font-size: 14px;
        font-weight: 600;
        color: var(--ink-muted);
      }

      .endpoint-desc {
        margin: 0 0 20px;
        color: var(--ink-muted);
        font-size: 14px;
        max-width: 72ch;
      }

      .sub-heading {
        font-size: 13px;
        font-weight: 600;
        color: var(--ink);
        margin: 20px 0 10px;
      }

      /* Clean Spec Table */
      .table-wrap {
        width: 100%;
        overflow-x: auto;
        border: 1px solid var(--border);
        border-radius: var(--radius);
        background: var(--bg);
      }

      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }

      th, td {
        text-align: left;
        padding: 10px 14px;
        border-bottom: 1px solid var(--border);
        vertical-align: top;
      }

      th {
        background: var(--surface);
        font-weight: 600;
        color: var(--ink-muted);
        font-size: 12px;
      }

      tr:last-child td {
        border-bottom: none;
      }

      .field-name {
        font-family: var(--font-mono);
        font-weight: 600;
        color: var(--ink);
        white-space: nowrap;
      }

      .field-type {
        font-family: var(--font-mono);
        color: var(--ink-subtle);
        white-space: nowrap;
      }

      .req-yes {
        color: var(--post);
        font-weight: 600;
        white-space: nowrap;
      }

      .req-no {
        color: var(--ink-subtle);
        white-space: nowrap;
      }

      /* Code Block */
      .code-panel {
        background: var(--code-bg);
        color: var(--code-ink);
        border-radius: var(--radius);
        overflow: hidden;
        margin-top: 8px;
      }

      .code-panel-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 14px;
        background: rgba(255, 255, 255, 0.05);
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        font-size: 12px;
        color: #94a3b8;
      }

      .code-panel pre {
        margin: 0;
        padding: 14px;
        overflow-x: auto;
        font-size: 12.5px;
        line-height: 1.55;
      }

      .btn-copy-dark {
        background: transparent;
        color: #cbd5e1;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 5px;
        padding: 4px 10px;
        font-size: 12px;
        font-weight: 500;
      }

      .btn-copy-dark:hover {
        background: rgba(255, 255, 255, 0.08);
        color: #ffffff;
      }

      /* Interactive Runner */
      .runner {
        margin-top: 20px;
        padding: 16px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius);
      }

      .runner-top {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 12px;
      }

      .runner-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--ink);
      }

      .runner-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }

      .code-input {
        width: 100%;
        min-height: 132px;
        padding: 12px;
        font-size: 12.5px;
        line-height: 1.5;
        color: var(--code-ink);
        background: var(--code-bg);
        border: 1px solid var(--border-strong);
        border-radius: 6px;
        resize: vertical;
        margin-bottom: 12px;
      }

      .query-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 12px;
        margin-bottom: 12px;
      }

      .query-field label {
        display: block;
        font-family: var(--font-mono);
        font-size: 12px;
        font-weight: 600;
        color: var(--ink-muted);
        margin-bottom: 4px;
      }

      .query-field input {
        width: 100%;
        padding: 8px 10px;
        font-family: var(--font-mono);
        font-size: 13px;
        color: var(--ink);
        background: var(--bg);
        border: 1px solid var(--border-strong);
        border-radius: 6px;
      }

      .runner-result {
        margin-top: 12px;
        display: none;
      }

      .runner-result.visible {
        display: block;
      }

      .status-line {
        font-size: 12px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        margin-bottom: 6px;
      }

      .status-ok {
        color: var(--get);
      }

      .status-err {
        color: var(--err);
      }

      /* Responses List */
      .response-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 10px;
      }

      .tab-btn {
        padding: 6px 12px;
        font-size: 12px;
        font-weight: 600;
        font-family: var(--font-mono);
        color: var(--ink-muted);
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 6px;
      }

      .tab-btn.active {
        color: var(--ink);
        background: var(--bg);
        border-color: var(--ink);
      }

      /* Changelog */
      .changelog-item {
        padding: 16px 0;
        border-top: 1px solid var(--border);
      }

      .changelog-item:first-child {
        border-top: none;
        padding-top: 0;
      }

      .changelog-meta {
        font-size: 13px;
        font-weight: 600;
        color: var(--ink);
        font-variant-numeric: tabular-nums;
        margin-bottom: 4px;
      }

      .changelog-list {
        margin: 8px 0 0;
        padding-left: 18px;
        font-size: 13.5px;
        color: var(--ink-muted);
      }

      .empty-state {
        padding: 24px;
        text-align: center;
        color: var(--ink-subtle);
        font-size: 14px;
        border: 1px solid var(--border);
        border-radius: var(--radius);
      }

      @media (max-width: 960px) {
        .layout {
          grid-template-columns: 1fr;
          gap: 24px;
        }
        .sidebar {
          position: static;
          max-height: none;
          padding-right: 0;
          border-bottom: 1px solid var(--border);
          padding-bottom: 16px;
        }
        .endpoint-strip {
          grid-template-columns: 1fr;
        }
        .topnav {
          display: none;
        }
      }
    </style>
  </head>
  <body>
    <header class="topbar">
      <div class="topbar-inner">
        <a href="#overview" class="brand">auction-quiz-api</a>
        <nav class="topnav" aria-label="문서 탐색">
          <a href="#overview">개요</a>
          <a href="#endpoints">엔드포인트</a>
          <a href="#schemas">스키마</a>
          <a href="#changelog">변경 이력</a>
        </nav>
        <div class="topbar-actions">
          <a href="/openapi.json" target="_blank" rel="noopener noreferrer" class="btn-primary">
            OpenAPI JSON
          </a>
        </div>
      </div>
    </header>

    <div class="layout">
      <aside class="sidebar" aria-label="API 목차">
        <input
          id="endpointSearch"
          class="sidebar-search"
          type="search"
          placeholder="경로 또는 키워드 검색..."
          aria-label="엔드포인트 검색"
        />

        <div class="sidebar-group">
          <p class="sidebar-heading">문서</p>
          <ul class="sidebar-list">
            <li><a class="sidebar-link" href="#overview">시작 가이드 및 CORS</a></li>
            <li><a class="sidebar-link" href="#frontend-snippet">프론트엔드 연동 예시</a></li>
            <li><a class="sidebar-link" href="#changelog">API 변경 이력</a></li>
          </ul>
        </div>

        <div id="sidebarEndpointGroups"></div>

        <div class="sidebar-group">
          <p class="sidebar-heading">데이터 스키마</p>
          <ul class="sidebar-list" id="sidebarSchemas"></ul>
        </div>
      </aside>

      <main class="content">
        <section id="overview" class="hero">
          <div class="meta-line">
            <span id="specVersion"></span>
            <span aria-hidden="true">·</span>
            <span>OpenAPI 3.1.0</span>
            <span aria-hidden="true">·</span>
            <span>CORS 전체 허용</span>
          </div>
          <h1>auction-quiz-api 개발자 명세서</h1>
          <p class="lead" id="specDescription"></p>

          <div class="endpoint-strip">
            <div class="surface-box">
              <div class="surface-label">Base URL</div>
              <div class="copy-row">
                <span class="mono-url" id="baseUrlText"></span>
                <button type="button" class="btn-secondary" data-copy-target="baseUrlText">복사</button>
              </div>
            </div>
            <div class="surface-box">
              <div class="surface-label">OpenAPI JSON 명세 URL</div>
              <div class="copy-row">
                <span class="mono-url" id="specUrlText"></span>
                <button type="button" class="btn-secondary" data-copy-target="specUrlText">복사</button>
              </div>
            </div>
          </div>

          <div id="auth-config" class="auth-box">
            <div class="auth-header">
              <div class="auth-title-wrap">
                <span class="surface-label" style="margin-bottom: 0; font-size: 13px; color: var(--ink);">인증 토큰 / 헤더 설정 (Authorize)</span>
                <span id="authStatusBadge" class="auth-status">미설정</span>
              </div>
              <button type="button" class="btn-secondary" id="clearAuthBtn">인증 초기화</button>
            </div>
            <div class="auth-grid">
              <div class="auth-field">
                <label for="authBearerInput">Authorization (Bearer JWT / 토큰)</label>
                <input
                  id="authBearerInput"
                  type="password"
                  autocomplete="off"
                  placeholder="eyJ... 또는 Bearer eyJ... (Bearer 자동 추가)"
                />
              </div>
              <div class="auth-field">
                <label for="authAdminInput">X-Admin-Token (선택)</label>
                <input
                  id="authAdminInput"
                  type="password"
                  autocomplete="off"
                  placeholder="ADMIN_TOKEN 시크릿 값"
                />
              </div>
              <div class="auth-field">
                <label for="authUserKeyInput">X-User-Key (선택)</label>
                <input
                  id="authUserKeyInput"
                  type="text"
                  autocomplete="off"
                  placeholder="비로그인 사용자 식별 키 (예: web-user-1024)"
                />
              </div>
            </div>
            <p class="auth-hint">
              여기에 입력한 토큰과 헤더는 아래 모든 엔드포인트의 <strong>요청 보내기</strong> 실행 시 자동으로 HTTP 요청 헤더에 포함됩니다. (현재 브라우저 탭 세션에만 임시 저장)
            </p>
          </div>
        </section>

        <section id="frontend-snippet" class="section">
          <h2 class="section-title">프론트엔드 빠른 연동</h2>
          <p class="section-desc">
            브라우저(웹)와 Android 클라이언트 모두 아래 엔드포인트 규격으로 호출할 수 있습니다. 추후 API가 변경되면
            <code>/openapi.json</code> 응답과 이 문서가 함께 갱신됩니다.
          </p>
          <div class="code-panel">
            <div class="code-panel-bar">
              <span>TypeScript / Fetch 예시</span>
              <button type="button" class="btn-copy-dark" id="copySnippetBtn">코드 복사</button>
            </div>
            <pre><code id="frontendCodeExample"></code></pre>
          </div>
        </section>

        <section id="endpoints" class="section">
          <h2 class="section-title">엔드포인트 명세</h2>
          <p class="section-desc">
            각 엔드포인트에서 요청/응답 스키마를 확인하고 실제 테스트 요청을 바로 전송해 볼 수 있습니다.
          </p>
          <div id="endpointsContainer"></div>
        </section>

        <section id="schemas" class="section">
          <h2 class="section-title">공통 데이터 스키마</h2>
          <p class="section-desc">
            요청 및 응답 본문에서 사용하는 필드 정의입니다. 별칭(snake_case) 지원 여부도 함께 명시되어 있습니다.
          </p>
          <div id="schemasContainer"></div>
        </section>

        <section id="changelog" class="section">
          <h2 class="section-title">API 변경 이력</h2>
          <p class="section-desc">
            프론트엔드 팀이 스펙 변경 시점을 추적할 수 있도록 버전별 변경 사항을 기록합니다.
          </p>
          <div id="changelogContainer"></div>
        </section>
      </main>
    </div>

    <script id="openapi-data" type="application/json">${serializedSpec}</script>
    <script>
      (function () {
        const specEl = document.getElementById("openapi-data");
        const spec = JSON.parse(specEl.textContent);
        const origin = (spec.servers && spec.servers[0] && spec.servers[0].url) || window.location.origin;

        document.getElementById("specVersion").textContent = "버전 " + spec.info.version;
        document.getElementById("specDescription").textContent = spec.info.description;
        document.getElementById("baseUrlText").textContent = origin;
        document.getElementById("specUrlText").textContent = origin + "/openapi.json";

        const AUTH_STORAGE_KEY = "auction_quiz_docs_auth_v1";
        const authBearerInput = document.getElementById("authBearerInput");
        const authAdminInput = document.getElementById("authAdminInput");
        const authUserKeyInput = document.getElementById("authUserKeyInput");
        const authStatusBadge = document.getElementById("authStatusBadge");

        function loadSavedAuth() {
          try {
            const raw = window.sessionStorage.getItem(AUTH_STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object") {
              if (typeof parsed.bearer === "string") authBearerInput.value = parsed.bearer;
              if (typeof parsed.adminToken === "string") authAdminInput.value = parsed.adminToken;
              if (typeof parsed.userKey === "string") authUserKeyInput.value = parsed.userKey;
            }
          } catch (_) {}
        }

        function getAuthHeaders() {
          const headers = {};
          const bearerRaw = authBearerInput.value.trim();
          const adminRaw = authAdminInput.value.trim();
          const userKeyRaw = authUserKeyInput.value.trim();
          if (bearerRaw) {
            headers["Authorization"] = /^bearer\s+/i.test(bearerRaw)
              ? bearerRaw
              : "Bearer " + bearerRaw;
          }
          if (adminRaw) {
            headers["X-Admin-Token"] = adminRaw;
          }
          if (userKeyRaw) {
            headers["X-User-Key"] = userKeyRaw;
          }
          return headers;
        }

        function syncAuthStatus() {
          const headers = getAuthHeaders();
          const activeNames = Object.keys(headers);
          if (activeNames.length > 0) {
            authStatusBadge.textContent = "적용됨: " + activeNames.join(", ");
            authStatusBadge.classList.add("active");
          } else {
            authStatusBadge.textContent = "미설정";
            authStatusBadge.classList.remove("active");
          }
          document.querySelectorAll("[data-runner-auth]").forEach(function (el) {
            if (activeNames.length > 0) {
              el.textContent = "인증 헤더 적용됨 (" + activeNames.join(", ") + ")";
              el.classList.add("active");
            } else {
              el.textContent = "인증 토큰 미설정 · 설정하기";
              el.classList.remove("active");
            }
          });
        }

        function persistAndSyncAuth() {
          try {
            window.sessionStorage.setItem(
              AUTH_STORAGE_KEY,
              JSON.stringify({
                bearer: authBearerInput.value.trim(),
                adminToken: authAdminInput.value.trim(),
                userKey: authUserKeyInput.value.trim(),
              })
            );
          } catch (_) {}
          syncAuthStatus();
        }

        loadSavedAuth();
        [authBearerInput, authAdminInput, authUserKeyInput].forEach(function (el) {
          el.addEventListener("input", persistAndSyncAuth);
        });
        document.getElementById("clearAuthBtn").addEventListener("click", function () {
          authBearerInput.value = "";
          authAdminInput.value = "";
          authUserKeyInput.value = "";
          persistAndSyncAuth();
        });

        const snippet = [
          "const API_BASE = " + JSON.stringify(origin) + ";",
          "",
          "export async function fetchQuestions(day?: number, limit = 5) {",
          "  const params = new URLSearchParams();",
          "  if (day !== undefined) params.set('day', String(day));",
          "  if (day !== undefined) params.set('limit', String(limit));",
          "  const qs = params.toString() ? '?' + params.toString() : '';",
          "  const res = await fetch(API_BASE + '/api/db/questions' + qs);",
          "  const data = await res.json();",
          '  if (!res.ok || !data.ok) throw new Error(data.error || "문제 조회 실패");',
          "  return data;",
          "}",
          "",
          "export async function submitQuizAnswer(payload: {",
          "  userKey: string;",
          "  questionId: string;",
          "  selectedOption: string;",
          "  isCorrect: boolean;",
          '  source?: "web" | "android";',
          "}) {",
          "  const res = await fetch(\`\${API_BASE}/api/submit\`, {",
          '    method: "POST",',
          '    headers: { "Content-Type": "application/json" },',
          '    body: JSON.stringify({ ...payload, source: payload.source ?? "web" }),',
          "  });",
          "  const data = await res.json();",
          '  if (!res.ok || !data.ok) throw new Error(data.error || "API 요청 실패");',
          "  return data as { ok: true; id: number | null };",
          "}",
        ].join("\\n");
        document.getElementById("frontendCodeExample").textContent = snippet;

        function copyText(text, btn) {
          if (!navigator.clipboard) return;
          navigator.clipboard.writeText(text).then(function () {
            const prev = btn.textContent;
            btn.textContent = "복사됨";
            setTimeout(function () {
              btn.textContent = prev;
            }, 1400);
          });
        }

        document.querySelectorAll("[data-copy-target]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            const target = document.getElementById(btn.getAttribute("data-copy-target"));
            if (target) copyText(target.textContent, btn);
          });
        });

        document.getElementById("copySnippetBtn").addEventListener("click", function (e) {
          copyText(snippet, e.currentTarget);
        });

        function resolveSchema(schemaOrRef) {
          if (!schemaOrRef) return null;
          if (schemaOrRef.$ref) {
            const name = schemaOrRef.$ref.replace("#/components/schemas/", "");
            return spec.components && spec.components.schemas ? spec.components.schemas[name] : null;
          }
          return schemaOrRef;
        }

        function formatType(prop) {
          if (Array.isArray(prop.type)) return prop.type.join(" | ");
          if (prop.enum) return prop.enum.map(function (v) { return JSON.stringify(v); }).join(" | ");
          return prop.type || "any";
        }

        function escapeHtml(str) {
          return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
        }

        function slugId(method, path) {
          return "ep-" + method.toLowerCase() + "-" + path.replace(/[^a-zA-Z0-9]+/g, "-");
        }

        // Flatten endpoints
        const endpoints = [];
        Object.keys(spec.paths).forEach(function (path) {
          const pathItem = spec.paths[path];
          Object.keys(pathItem).forEach(function (method) {
            endpoints.push({
              method: method.toUpperCase(),
              path: path,
              op: pathItem[method],
              id: slugId(method, path),
            });
          });
        });

        function renderSidebar(filterText) {
          const q = (filterText || "").trim().toLowerCase();
          const groupsEl = document.getElementById("sidebarEndpointGroups");
          groupsEl.innerHTML = "";

          const filtered = endpoints.filter(function (ep) {
            return (
              !q ||
              ep.path.toLowerCase().includes(q) ||
              (ep.op.summary || "").toLowerCase().includes(q) ||
              ep.method.toLowerCase().includes(q)
            );
          });

          const tagOrder = ["User", "Admin", "System"];
          const tagLabels = {
            User: "사용자 API (/api/*)",
            Admin: "관리자 API (/api/admin/*)",
            System: "시스템 · 명세",
          };

          tagOrder.forEach(function (tagName) {
            const items = filtered.filter(function (ep) {
              const tags = ep.op.tags || [];
              return tags.indexOf(tagName) !== -1;
            });
            if (!items.length) return;

            const groupDiv = document.createElement("div");
            groupDiv.className = "sidebar-group";
            const heading = document.createElement("p");
            heading.className = "sidebar-heading";
            heading.textContent = tagLabels[tagName] || tagName;
            groupDiv.appendChild(heading);

            const ul = document.createElement("ul");
            ul.className = "sidebar-list";
            items.forEach(function (ep) {
              const li = document.createElement("li");
              li.innerHTML =
                '<a class="sidebar-link" href="#' +
                ep.id +
                '">' +
                '<span class="method-tag method-' +
                ep.method +
                '">' +
                ep.method +
                "</span>" +
                '<span class="sidebar-path">' +
                escapeHtml(ep.path) +
                "</span>" +
                "</a>";
              ul.appendChild(li);
            });
            groupDiv.appendChild(ul);
            groupsEl.appendChild(groupDiv);
          });

          const schemaList = document.getElementById("sidebarSchemas");
          schemaList.innerHTML = "";
          const schemas = (spec.components && spec.components.schemas) || {};
          Object.keys(schemas).forEach(function (name) {
            const li = document.createElement("li");
            li.innerHTML =
              '<a class="sidebar-link" href="#schema-' +
              escapeHtml(name) +
              '"><span class="sidebar-path">' +
              escapeHtml(name) +
              "</span></a>";
            schemaList.appendChild(li);
          });
        }

        function renderEndpoints(filterText) {
          const q = (filterText || "").trim().toLowerCase();
          const container = document.getElementById("endpointsContainer");
          container.innerHTML = "";

          const filtered = endpoints.filter(function (ep) {
            return (
              !q ||
              ep.path.toLowerCase().includes(q) ||
              (ep.op.summary || "").toLowerCase().includes(q) ||
              (ep.op.description || "").toLowerCase().includes(q) ||
              ep.method.toLowerCase().includes(q)
            );
          });

          if (!filtered.length) {
            container.innerHTML = '<div class="empty-state">검색 조건과 일치하는 엔드포인트가 없습니다.</div>';
            return;
          }

          filtered.forEach(function (ep) {
            const block = document.createElement("article");
            block.className = "endpoint-block";
            block.id = ep.id;

            let html =
              '<div class="endpoint-header">' +
              '<div class="endpoint-title-group">' +
              '<span class="method-tag method-' +
              ep.method +
              '">' +
              ep.method +
              "</span>" +
              '<code class="endpoint-path">' +
              escapeHtml(ep.path) +
              "</code>" +
              "</div>" +
              '<span class="endpoint-summary">' +
              escapeHtml(ep.op.summary || "") +
              "</span>" +
              "</div>" +
              '<p class="endpoint-desc">' +
              escapeHtml(ep.op.description || "") +
              "</p>";

            // Path & Query parameters tables
            const pathParams = (ep.op.parameters || []).filter(function (p) {
              return p.in === "path";
            });
            if (pathParams.length) {
              html += '<div class="sub-heading">경로 파라미터 (Path Parameters)</div>';
              html +=
                '<div class="table-wrap"><table><thead><tr>' +
                "<th>파라미터명</th><th>타입</th><th>필수</th><th>설명</th>" +
                "</tr></thead><tbody>";
              pathParams.forEach(function (param) {
                const pSchema = param.schema || {};
                html +=
                  "<tr>" +
                  '<td class="field-name">' +
                  escapeHtml(param.name) +
                  "</td>" +
                  '<td class="field-type">' +
                  escapeHtml(formatType(pSchema)) +
                  "</td>" +
                  '<td class="req-yes">필수</td>' +
                  "<td>" +
                  escapeHtml(param.description || "") +
                  "</td>" +
                  "</tr>";
              });
              html += "</tbody></table></div>";
            }

            const queryParams = (ep.op.parameters || []).filter(function (p) {
              return p.in === "query";
            });
            if (queryParams.length) {
              html += '<div class="sub-heading">쿼리 파라미터 (Query Parameters)</div>';
              html +=
                '<div class="table-wrap"><table><thead><tr>' +
                "<th>파라미터명</th><th>타입</th><th>필수</th><th>설명</th>" +
                "</tr></thead><tbody>";
              queryParams.forEach(function (param) {
                const pSchema = param.schema || {};
                html +=
                  "<tr>" +
                  '<td class="field-name">' +
                  escapeHtml(param.name) +
                  "</td>" +
                  '<td class="field-type">' +
                  escapeHtml(formatType(pSchema)) +
                  "</td>" +
                  '<td class="' +
                  (param.required ? "req-yes" : "req-no") +
                  '">' +
                  (param.required ? "필수" : "선택") +
                  "</td>" +
                  "<td>" +
                  escapeHtml(param.description || "") +
                  "</td>" +
                  "</tr>";
              });
              html += "</tbody></table></div>";
            }

            // Request body table
            const reqJson =
              ep.op.requestBody &&
              ep.op.requestBody.content &&
              ep.op.requestBody.content["application/json"];
            let defaultPayloadText = "";

            if (reqJson) {
              const reqSchema = resolveSchema(reqJson.schema);
              if (reqSchema && reqSchema.properties) {
                const reqFields = reqSchema.required || [];
                html += '<div class="sub-heading">요청 본문 (application/json)</div>';
                html +=
                  '<div class="table-wrap"><table><thead><tr>' +
                  "<th>필드명</th><th>타입</th><th>필수</th><th>설명</th>" +
                  "</tr></thead><tbody>";
                Object.keys(reqSchema.properties).forEach(function (field) {
                  const prop = reqSchema.properties[field];
                  const isReq = reqFields.indexOf(field) !== -1;
                  html +=
                    "<tr>" +
                    '<td class="field-name">' +
                    escapeHtml(field) +
                    "</td>" +
                    '<td class="field-type">' +
                    escapeHtml(formatType(prop)) +
                    "</td>" +
                    '<td class="' +
                    (isReq ? "req-yes" : "req-no") +
                    '">' +
                    (isReq ? "필수" : "선택") +
                    "</td>" +
                    "<td>" +
                    escapeHtml(prop.description || "") +
                    "</td>" +
                    "</tr>";
                });
                html += "</tbody></table></div>";
              }

              if (reqJson.examples) {
                const firstKey = Object.keys(reqJson.examples)[0];
                if (firstKey) {
                  defaultPayloadText = JSON.stringify(reqJson.examples[firstKey].value, null, 2);
                }
              }
            }

            // Responses
            const responses = ep.op.responses || {};
            const statusCodes = Object.keys(responses);
            if (statusCodes.length) {
              html += '<div class="sub-heading">응답 명세</div>';
              html += '<div class="response-tabs" data-tabs-for="' + ep.id + '">';
              statusCodes.forEach(function (code, idx) {
                html +=
                  '<button type="button" class="tab-btn' +
                  (idx === 0 ? " active" : "") +
                  '" data-status="' +
                  code +
                  '">' +
                  code +
                  " · " +
                  escapeHtml(responses[code].description || "") +
                  "</button>";
              });
              html += "</div>";
              html += '<div class="code-panel"><div class="code-panel-bar"><span data-resp-label="' + ep.id + '"></span><button type="button" class="btn-copy-dark" data-resp-copy="' + ep.id + '">예시 복사</button></div><pre><code data-resp-code="' + ep.id + '"></code></pre></div>';
            }

            // Interactive Runner
            html +=
              '<div class="runner">' +
              '<div class="runner-top">' +
              '<span class="runner-title">실시간 API 테스트</span>' +
              '<div class="runner-controls">';

            if (reqJson && reqJson.examples) {
              Object.keys(reqJson.examples).forEach(function (exKey) {
                html +=
                  '<button type="button" class="btn-secondary" data-preset="' +
                  escapeHtml(exKey) +
                  '" data-for="' +
                  ep.id +
                  '">' +
                  escapeHtml(reqJson.examples[exKey].summary || exKey) +
                  "</button>";
              });
            }

            html +=
              '<a href="#auth-config" class="runner-auth-link" data-runner-auth="1">인증 토큰 미설정 · 설정하기</a>' +
              '<button type="button" class="btn-primary" data-run-for="' +
              ep.id +
              '">요청 보내기</button>' +
              "</div></div>";

            if (pathParams.length) {
              html += '<div class="query-grid">';
              pathParams.forEach(function (param) {
                const ex = param.schema && param.schema.example !== undefined ? String(param.schema.example) : "";
                html +=
                  '<div class="query-field">' +
                  '<label for="' +
                  ep.id +
                  "-p-" +
                  escapeHtml(param.name) +
                  '">{' +
                  escapeHtml(param.name) +
                  "}</label>" +
                  '<input id="' +
                  ep.id +
                  "-p-" +
                  escapeHtml(param.name) +
                  '" type="text" value="' +
                  escapeHtml(ex) +
                  '" placeholder="예: ' +
                  escapeHtml(ex) +
                  '" data-path-for="' +
                  ep.id +
                  '" data-path-name="' +
                  escapeHtml(param.name) +
                  '" />' +
                  "</div>";
              });
              html += "</div>";
            }

            if (ep.method === "GET" && queryParams.length) {
              html += '<div class="query-grid">';
              queryParams.forEach(function (param) {
                const ex = param.schema && param.schema.example !== undefined ? String(param.schema.example) : "";
                html +=
                  '<div class="query-field">' +
                  '<label for="' +
                  ep.id +
                  "-q-" +
                  escapeHtml(param.name) +
                  '">?' +
                  escapeHtml(param.name) +
                  "</label>" +
                  '<input id="' +
                  ep.id +
                  "-q-" +
                  escapeHtml(param.name) +
                  '" type="text" value="" placeholder="예: ' +
                  escapeHtml(ex) +
                  ' (비워두면 미적용)" data-query-for="' +
                  ep.id +
                  '" data-query-name="' +
                  escapeHtml(param.name) +
                  '" />' +
                  "</div>";
              });
              html += "</div>";
            }

            if (ep.method === "POST" || ep.method === "PUT" || ep.method === "PATCH" || (ep.method === "DELETE" && reqJson)) {
              html +=
                '<textarea class="code-input" aria-label="요청 JSON 입력" data-input-for="' +
                ep.id +
                '">' +
                escapeHtml(defaultPayloadText) +
                "</textarea>";
            }

            html +=
              '<div class="runner-result" data-result-for="' +
              ep.id +
              '">' +
              '<div class="status-line" data-status-for="' +
              ep.id +
              '"></div>' +
              '<div class="code-panel"><div class="code-panel-bar"><span>실제 응답 결과</span></div><pre><code data-output-for="' +
              ep.id +
              '"></code></pre></div>' +
              "</div></div>";

            block.innerHTML = html;
            container.appendChild(block);

            // Wire response tabs
            function showResponse(code) {
              const resp = responses[code];
              const contentJson = resp && resp.content && resp.content["application/json"];
              let preview = "";
              if (contentJson && contentJson.example !== undefined) {
                preview = JSON.stringify(contentJson.example, null, 2);
              } else if (ep.path === "/openapi.json") {
                preview = JSON.stringify(
                  {
                    openapi: spec.openapi,
                    info: spec.info,
                    paths: Object.keys(spec.paths),
                  },
                  null,
                  2
                );
              } else {
                preview = JSON.stringify({ description: resp ? resp.description : "" }, null, 2);
              }
              const codeEl = block.querySelector('[data-resp-code="' + ep.id + '"]');
              const labelEl = block.querySelector('[data-resp-label="' + ep.id + '"]');
              if (codeEl) codeEl.textContent = preview;
              if (labelEl) labelEl.textContent = "HTTP " + code + " 응답 예시";
            }

            if (statusCodes.length) {
              showResponse(statusCodes[0]);
              block.querySelectorAll('[data-tabs-for="' + ep.id + '"] .tab-btn').forEach(function (tab) {
                tab.addEventListener("click", function () {
                  block.querySelectorAll('[data-tabs-for="' + ep.id + '"] .tab-btn').forEach(function (b) {
                    b.classList.remove("active");
                  });
                  tab.classList.add("active");
                  showResponse(tab.getAttribute("data-status"));
                });
              });

              const copyRespBtn = block.querySelector('[data-resp-copy="' + ep.id + '"]');
              if (copyRespBtn) {
                copyRespBtn.addEventListener("click", function () {
                  const codeEl = block.querySelector('[data-resp-code="' + ep.id + '"]');
                  if (codeEl) copyText(codeEl.textContent, copyRespBtn);
                });
              }
            }

            // Wire preset buttons
            block.querySelectorAll('[data-preset][data-for="' + ep.id + '"]').forEach(function (presetBtn) {
              presetBtn.addEventListener("click", function () {
                const key = presetBtn.getAttribute("data-preset");
                const textarea = block.querySelector('[data-input-for="' + ep.id + '"]');
                if (textarea && reqJson && reqJson.examples && reqJson.examples[key]) {
                  textarea.value = JSON.stringify(reqJson.examples[key].value, null, 2);
                }
              });
            });

            // Wire Run Request button
            const runBtn = block.querySelector('[data-run-for="' + ep.id + '"]');
            runBtn.addEventListener("click", async function () {
              const resultBox = block.querySelector('[data-result-for="' + ep.id + '"]');
              const statusLine = block.querySelector('[data-status-for="' + ep.id + '"]');
              const outputEl = block.querySelector('[data-output-for="' + ep.id + '"]');
              const textarea = block.querySelector('[data-input-for="' + ep.id + '"]');

              resultBox.classList.add("visible");
              statusLine.className = "status-line";
              statusLine.textContent = "요청 중...";
              outputEl.textContent = "";

              let requestUrl = ep.path;
              block.querySelectorAll('[data-path-for="' + ep.id + '"]').forEach(function (inputEl) {
                const pName = inputEl.getAttribute("data-path-name");
                const pVal = encodeURIComponent(inputEl.value.trim());
                requestUrl = requestUrl.replace("{" + pName + "}", pVal);
              });
              if (ep.method === "GET") {
                const qs = new URLSearchParams();
                block.querySelectorAll('[data-query-for="' + ep.id + '"]').forEach(function (inputEl) {
                  const val = inputEl.value.trim();
                  if (val !== "") {
                    qs.set(inputEl.getAttribute("data-query-name"), val);
                  }
                });
                if (qs.toString()) {
                  requestUrl += "?" + qs.toString();
                }
              }

              const fetchOpts = { method: ep.method, headers: getAuthHeaders() };
              if ((ep.method === "POST" || ep.method === "PUT" || ep.method === "PATCH" || (ep.method === "DELETE" && textarea)) && textarea) {
                fetchOpts.headers["Content-Type"] = "application/json";
                fetchOpts.body = textarea.value;
              }

              const start = performance.now();
              try {
                const res = await fetch(requestUrl, fetchOpts);
                const elapsed = Math.round(performance.now() - start);
                const text = await res.text();
                let formatted = text;
                try {
                  formatted = JSON.stringify(JSON.parse(text), null, 2);
                } catch (_) {}

                statusLine.className = "status-line " + (res.ok ? "status-ok" : "status-err");
                statusLine.textContent = "HTTP " + res.status + " · " + elapsed + "ms";
                outputEl.textContent = formatted;
              } catch (err) {
                statusLine.className = "status-line status-err";
                statusLine.textContent = "요청 실패";
                outputEl.textContent = err instanceof Error ? err.message : String(err);
              }
            });
          });
        }

        function renderSchemas() {
          const container = document.getElementById("schemasContainer");
          const schemas = (spec.components && spec.components.schemas) || {};
          container.innerHTML = "";

          Object.keys(schemas).forEach(function (name) {
            const schema = schemas[name];
            const req = schema.required || [];
            const box = document.createElement("div");
            box.id = "schema-" + name;
            box.style.marginBottom = "28px";

            let rows = "";
            const props = schema.properties || {};
            Object.keys(props).forEach(function (field) {
              const p = props[field];
              const isReq = req.indexOf(field) !== -1;
              rows +=
                "<tr>" +
                '<td class="field-name">' +
                escapeHtml(field) +
                "</td>" +
                '<td class="field-type">' +
                escapeHtml(formatType(p)) +
                "</td>" +
                '<td class="' +
                (isReq ? "req-yes" : "req-no") +
                '">' +
                (isReq ? "필수" : "선택") +
                "</td>" +
                "<td>" +
                escapeHtml(p.description || "") +
                "</td>" +
                "</tr>";
            });

            box.innerHTML =
              '<h3 class="sub-heading" style="font-family: var(--font-mono); font-size: 15px;">' +
              escapeHtml(name) +
              "</h3>" +
              '<div class="table-wrap"><table><thead><tr>' +
              "<th>속성명</th><th>타입</th><th>필수</th><th>설명</th>" +
              "</tr></thead><tbody>" +
              rows +
              "</tbody></table></div>";
            container.appendChild(box);
          });
        }

        function renderChangelog() {
          const container = document.getElementById("changelogContainer");
          const list = spec["x-changelog"] || [];
          container.innerHTML = "";
          list.forEach(function (entry) {
            const item = document.createElement("div");
            item.className = "changelog-item";
            const bullets = (entry.changes || [])
              .map(function (c) {
                return "<li>" + escapeHtml(c) + "</li>";
              })
              .join("");
            item.innerHTML =
              '<div class="changelog-meta">v' +
              escapeHtml(entry.version) +
              " · " +
              escapeHtml(entry.date) +
              "</div>" +
              '<div style="font-size: 14px; color: var(--ink);">' +
              escapeHtml(entry.summary || "") +
              "</div>" +
              '<ul class="changelog-list">' +
              bullets +
              "</ul>";
            container.appendChild(item);
          });
        }

        renderSidebar("");
        renderEndpoints("");
        renderSchemas();
        renderChangelog();
        syncAuthStatus();

        document.getElementById("endpointSearch").addEventListener("input", function (e) {
          const value = e.target.value;
          renderSidebar(value);
          renderEndpoints(value);
          syncAuthStatus();
        });
      })();
    </script>
  </body>
</html>`;
}
