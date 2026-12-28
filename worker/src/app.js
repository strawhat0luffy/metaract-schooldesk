import { buildFeeReminderMessage, validateReminderRequest } from "./reminder.js";
import { ProviderError, resolveProvider } from "./providers.js";

const SERVICE_NAME = "metaract-schooldesk-reminders";
const DEFAULT_ALLOWED_ORIGINS =
  "https://strawhat0luffy.github.io,http://localhost:3000,http://127.0.0.1:4173";
const IP_WINDOW_MS = 10 * 60 * 1000;
const GLOBAL_WINDOW_MS = 60 * 60 * 1000;
const DEFAULT_IP_LIMIT = 60;
const DEFAULT_GLOBAL_LIMIT = 300;
const DEFAULT_SEND_DELAY_MS = 1200;

function parseOrigins(value) {
  return new Set(
    String(value)
      .split(",")
      .map((origin) => origin.trim().replace(/\/$/, ""))
      .filter(Boolean)
  );
}

function jsonResponse(payload, status, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function positiveInt(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Worker factory with injectable fetch/sleep/clock so the whole API can be
 * unit-tested without calling the real WhatsApp provider.
 */
export function createWorker(deps = {}) {
  const fetchImpl = deps.fetchImpl ?? ((...args) => fetch(...args));
  const sleep =
    deps.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const now = deps.now ?? (() => Date.now());
  const mockSink = deps.mockSink ?? [];

  const buckets = new Map();
  let globalBucket = { windowStart: 0, count: 0 };

  function checkRateLimit(ip, messageCount, env) {
    const current = now();
    const ipLimit = positiveInt(env.RATE_LIMIT_PER_IP, DEFAULT_IP_LIMIT);
    const globalLimit = positiveInt(env.RATE_LIMIT_GLOBAL, DEFAULT_GLOBAL_LIMIT);

    let ipBucket = buckets.get(ip);
    if (!ipBucket || current - ipBucket.windowStart >= IP_WINDOW_MS) {
      ipBucket = { windowStart: current, count: 0 };
      buckets.set(ip, ipBucket);
    }
    if (current - globalBucket.windowStart >= GLOBAL_WINDOW_MS) {
      globalBucket = { windowStart: current, count: 0 };
    }

    if (ipBucket.count + messageCount > ipLimit) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((IP_WINDOW_MS - (current - ipBucket.windowStart)) / 1000)
      );
      return { ok: false, retryAfterSec };
    }
    if (globalBucket.count + messageCount > globalLimit) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((GLOBAL_WINDOW_MS - (current - globalBucket.windowStart)) / 1000)
      );
      return { ok: false, retryAfterSec };
    }

    ipBucket.count += messageCount;
    globalBucket.count += messageCount;

    if (buckets.size > 500) {
      for (const [key, bucket] of buckets) {
        if (current - bucket.windowStart >= IP_WINDOW_MS) buckets.delete(key);
      }
    }
    return { ok: true };
  }

  async function handleSend(request, env, corsHeaders) {
    let payload;
    try {
      payload = await request.json();
    } catch {
      return jsonResponse(
        { ok: false, error: "Request body must be valid JSON." },
        400,
        corsHeaders
      );
    }

    const validation = validateReminderRequest(payload);
    if (validation.error) {
      return jsonResponse({ ok: false, error: validation.error }, 400, corsHeaders);
    }

    const { schoolName, monthLabel, students } = validation.value;
    const provider = resolveProvider(env, { fetchImpl, sleep, mockSink });
    if (!provider.configured) {
      return jsonResponse(
        {
          ok: false,
          error:
            "Reminder service is not configured yet. Add the demo number and WhatsApp provider key on the server, then try again.",
        },
        503,
        corsHeaders
      );
    }

    const ip = request.headers.get("CF-Connecting-IP") || "local";
    const limit = checkRateLimit(ip, students.length, env);
    if (!limit.ok) {
      return jsonResponse(
        {
          ok: false,
          error: "Demo sending limit reached. Please try again later.",
        },
        429,
        { ...corsHeaders, "Retry-After": String(limit.retryAfterSec) }
      );
    }

    const delayMs =
      provider.name === "mock"
        ? 0
        : Math.max(0, Number(env.SEND_DELAY_MS ?? DEFAULT_SEND_DELAY_MS) || 0);

    const results = [];
    for (let index = 0; index < students.length; index += 1) {
      const student = students[index];
      const message = buildFeeReminderMessage({ schoolName, student, monthLabel });
      try {
        await provider.send(message);
        results.push({ studentId: student.id, ok: true });
        console.log(
          JSON.stringify({
            event: "reminder_sent",
            provider: provider.name,
            studentId: student.id,
            index: index + 1,
            total: students.length,
          })
        );
      } catch (error) {
        const reason =
          error instanceof ProviderError
            ? error.message
            : "WhatsApp provider request failed.";
        results.push({ studentId: student.id, ok: false, error: reason });
        console.error(
          JSON.stringify({
            event: "reminder_failed",
            provider: provider.name,
            studentId: student.id,
            index: index + 1,
            error: reason,
          })
        );
      }
      if (index < students.length - 1 && delayMs > 0) {
        await sleep(delayMs);
      }
    }

    const sent = results.filter((result) => result.ok).length;
    const failed = results.length - sent;
    const status = failed === 0 ? 200 : sent > 0 ? 207 : 502;
    const error =
      failed === 0
        ? undefined
        : sent > 0
          ? failed + " of " + results.length + " reminders could not be sent."
          : "The WhatsApp provider could not send the reminders. Please try again.";

    return jsonResponse(
      {
        ok: failed === 0,
        sent,
        failed,
        total: results.length,
        ...(error ? { error } : {}),
        results,
      },
      status,
      corsHeaders
    );
  }

  async function handleRequest(request, env = {}) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const allowedOrigins = parseOrigins(
      env.ALLOWED_ORIGINS ?? DEFAULT_ALLOWED_ORIGINS
    );
    const originAllowed = !origin || allowedOrigins.has(origin);
    const corsHeaders =
      origin && originAllowed
        ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" }
        : {};

    if (request.method === "OPTIONS") {
      if (origin && !originAllowed) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, {
        status: 204,
        headers: {
          ...corsHeaders,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    if (url.pathname === "/api/reminders/send") {
      if (request.method !== "POST") {
        return jsonResponse(
          { ok: false, error: "Method not allowed." },
          405,
          { ...corsHeaders, Allow: "POST, OPTIONS" }
        );
      }
      if (origin && !originAllowed) {
        return jsonResponse({ ok: false, error: "Origin not allowed." }, 403);
      }
      return handleSend(request, env, corsHeaders);
    }

    if (url.pathname === "/api/health" || url.pathname === "/") {
      if (request.method !== "GET") {
        return jsonResponse(
          { ok: false, error: "Method not allowed." },
          405,
          { ...corsHeaders, Allow: "GET, OPTIONS" }
        );
      }
      const provider = resolveProvider(env, { fetchImpl, sleep, mockSink });
      return jsonResponse(
        {
          ok: true,
          service: SERVICE_NAME,
          configured: provider.configured,
          provider: provider.name,
        },
        200,
        corsHeaders
      );
    }

    return jsonResponse({ ok: false, error: "Not found." }, 404, corsHeaders);
  }

  return { fetch: handleRequest };
}
