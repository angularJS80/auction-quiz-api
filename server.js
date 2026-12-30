import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import worker from './src/index.js';
import { initializeIapProductsCache } from './src/iap.js';

function loadLocalEnvFile(filename) {
  const filePath = path.resolve(process.cwd(), filename);
  const loaded = {};
  if (!fs.existsSync(filePath)) return loaded;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    loaded[key] = val;
  }
  return loaded;
}

const localEnv = {
  ...loadLocalEnvFile('.env'),
  ...loadLocalEnvFile('.dev.vars'),
};

const app = express();
const PORT = process.env.PORT || 3000;

// Setup SQLite D1 Mock using Node 22 built-in node:sqlite
const dbPath = path.resolve(process.cwd(), 'local.db');
const sqlite = new DatabaseSync(dbPath);

class D1Statement {
  constructor(db, sql) {
    this.db = db;
    this.sql = sql;
    this.boundArgs = [];
  }
  bind(...args) {
    this.boundArgs = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
    return this;
  }
  all(...args) {
    const params = args.length > 0 ? (args.length === 1 && Array.isArray(args[0]) ? args[0] : args) : this.boundArgs;
    this.boundArgs = [];
    const stmt = this.db.prepare(this.sql);
    const results = stmt.all(...params);
    return { results: results || [] };
  }
  first(...args) {
    const params = args.length > 0 ? (args.length === 1 && Array.isArray(args[0]) ? args[0] : args) : this.boundArgs;
    this.boundArgs = [];
    const stmt = this.db.prepare(this.sql);
    const results = stmt.all(...params);
    return results && results.length > 0 ? results[0] : null;
  }
  run(...args) {
    const params = args.length > 0 ? (args.length === 1 && Array.isArray(args[0]) ? args[0] : args) : this.boundArgs;
    this.boundArgs = [];
    const stmt = this.db.prepare(this.sql);
    const res = stmt.run(...params);
    return {
      meta: {
        last_row_id: res.lastInsertRowid,
        changes: res.changes,
      },
      success: true,
    };
  }
}

const dbMock = {
  prepare(sql) {
    return new D1Statement(sqlite, sql);
  },
  async batch(statements) {
    const results = [];
    for (const stmt of statements) {
      const upper = stmt.sql.trim().toUpperCase();
      if (upper.startsWith("SELECT") || upper.startsWith("PRAGMA")) {
        results.push(stmt.all());
      } else {
        results.push(stmt.run());
      }
    }
    return results;
  }
};

const env = {
  DB: dbMock,
  SUPABASE_URL: process.env.SUPABASE_URL || localEnv.SUPABASE_URL || "https://glbthfxfitadxwimmdat.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY || localEnv.SUPABASE_PUBLISHABLE_KEY || "sb_publishable_ZCnepEI6erhNsr9_flD1HA_F1zP1ULD",
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || localEnv.SUPABASE_SERVICE_ROLE_KEY || "",
  ADMIN_USER_IDS: process.env.ADMIN_USER_IDS || localEnv.ADMIN_USER_IDS || "ee449ea3-1621-440e-b9df-05f8a213ef02",
  ADMIN_TOKEN: process.env.ADMIN_TOKEN || localEnv.ADMIN_TOKEN || "admin-dev-secret",
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || localEnv.GEMINI_API_KEY || "",
  GOOGLE_API_KEY: process.env.GOOGLE_API_KEY || localEnv.GOOGLE_API_KEY || "",
  FIREBASE_SERVICE_ACCOUNT_JSON: process.env.FIREBASE_SERVICE_ACCOUNT_JSON || localEnv.FIREBASE_SERVICE_ACCOUNT_JSON || "",
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID || localEnv.FIREBASE_PROJECT_ID || "",
  FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL || localEnv.FIREBASE_CLIENT_EMAIL || "",
  FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY || localEnv.FIREBASE_PRIVATE_KEY || "",
  GOOGLE_SERVICE_ACCOUNT_JSON: process.env.GOOGLE_SERVICE_ACCOUNT_JSON || localEnv.GOOGLE_SERVICE_ACCOUNT_JSON || "",
  GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON || localEnv.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON || "",
  GOOGLE_PROJECT_ID: process.env.GOOGLE_PROJECT_ID || localEnv.GOOGLE_PROJECT_ID || "",
  GOOGLE_CLIENT_EMAIL: process.env.GOOGLE_CLIENT_EMAIL || localEnv.GOOGLE_CLIENT_EMAIL || "",
  GOOGLE_PRIVATE_KEY: process.env.GOOGLE_PRIVATE_KEY || localEnv.GOOGLE_PRIVATE_KEY || "",
  GOOGLE_PLAY_PACKAGE_NAME: process.env.GOOGLE_PLAY_PACKAGE_NAME || localEnv.GOOGLE_PLAY_PACKAGE_NAME || "",
  GOOGLE_PLAY_TRACK: process.env.GOOGLE_PLAY_TRACK || localEnv.GOOGLE_PLAY_TRACK || "internal",
  GOOGLE_PLAY_TESTER_GROUP_EMAIL: process.env.GOOGLE_PLAY_TESTER_GROUP_EMAIL || localEnv.GOOGLE_PLAY_TESTER_GROUP_EMAIL || "",
  GOOGLE_WORKSPACE_ADMIN_EMAIL: process.env.GOOGLE_WORKSPACE_ADMIN_EMAIL || localEnv.GOOGLE_WORKSPACE_ADMIN_EMAIL || "",
  FRONTEND_APP_URL: process.env.FRONTEND_APP_URL || localEnv.FRONTEND_APP_URL || "https://auction-quiz.unbone80.workers.dev",
  FCM_REMINDER_KST_HOUR: process.env.FCM_REMINDER_KST_HOUR || localEnv.FCM_REMINDER_KST_HOUR || "19",
  IS_START_SYNC_TO_KV: process.env.IS_START_SYNC_TO_KV || localEnv.IS_START_SYNC_TO_KV || "false",
  IS_ANONYMOUS_CLEANUP_ENABLED: process.env.IS_ANONYMOUS_CLEANUP_ENABLED || localEnv.IS_ANONYMOUS_CLEANUP_ENABLED || "false",
};

app.use(async (req, res) => {
  try {
    const fullUrl = `${req.protocol}://${req.get('host') || 'localhost:3000'}${req.originalUrl}`;
    
    let body = undefined;
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const chunks = [];
      for await (const chunk of req) {
        chunks.push(chunk);
      }
      body = Buffer.concat(chunks);
      if (body.length === 0) body = undefined;
    }

    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (Array.isArray(value)) {
        for (const v of value) headers.append(key, v);
      } else if (value) {
        headers.set(key, value);
      }
    }

    const requestInit = {
      method: req.method,
      headers,
    };
    if (body) {
      requestInit.body = body;
    }

    const workerReq = new Request(fullUrl, requestInit);
    const workerRes = await worker.fetch(workerReq, env);

    res.status(workerRes.status);
    for (const [key, value] of workerRes.headers.entries()) {
      res.setHeader(key, value);
    }

    const resBuffer = await workerRes.arrayBuffer();
    res.send(Buffer.from(resBuffer));
  } catch (err) {
    console.error("Server proxy error:", err);
    res.status(500).json({ ok: false, error: "Internal Server Error", detail: err.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Auction Quiz API dev server running on http://0.0.0.0:${PORT}`);
  initializeIapProductsCache(env)
    .then((items) => {
      console.log(`[IAP] Startup cache initialized (${Array.isArray(items) ? items.length : 0} products)`);
    })
    .catch((err) => {
      console.warn("[IAP] Startup cache init warning:", err?.message || err);
    });
});

// Run scheduled check every 60s in local dev so auto-generation config works locally too
setInterval(() => {
  if (typeof worker.scheduled === 'function') {
    worker
      .scheduled(
        { scheduledTime: Date.now(), cron: '* * * * *' },
        env,
        {
          waitUntil: (promise) => {
            Promise.resolve(promise).catch((err) => {
              console.error('Local scheduled task error:', err);
            });
          },
        }
      )
      .catch((err) => {
        console.error('Local scheduled check error:', err);
      });
  }
}, 60 * 1000);
