import test from "node:test";
import assert from "node:assert/strict";
import { createWorker } from "../src/app.js";
import { buildFeeReminderMessage } from "../src/reminder.js";

const ALLOWED_ORIGIN = "https://strawhat0luffy.github.io";
const CALLMEBOT_ENV = {
  REMINDER_PROVIDER: "callmebot",
  DEMO_WHATSAPP_NUMBER: "+91 98765 43210",
  CALLMEBOT_API_KEY: "123456",
  ALLOWED_ORIGINS: ALLOWED_ORIGIN,
  SEND_DELAY_MS: "1200",
};

function makeStudent(overrides = {}) {
  return {
    id: "10A-01",
    name: "Ananya Gupta",
    className: "10-A",
    rollNo: "10A-01",
    parentName: "Mr. Rajiv Gupta",
    totalFee: 18000,
    paidFee: 0,
    ...overrides,
  };
}

function makePayload(students = [makeStudent()]) {
  return {
    schoolName: "St. Xavier's Public School, Jaipur",
    monthLabel: "December 2026",
    students,
  };
}

function sendRequest(payload, { origin = ALLOWED_ORIGIN, ip = "203.0.113.10" } = {}) {
  const headers = { "Content-Type": "application/json", "CF-Connecting-IP": ip };
  if (origin) headers.Origin = origin;
  return new Request("https://reminders.example/api/reminders/send", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
}

test("health reports configuration without leaking the demo number or key", async () => {
  const worker = createWorker();
  const res = await worker.fetch(
    new Request("https://reminders.example/api/health", {
      headers: { Origin: ALLOWED_ORIGIN },
    }),
    CALLMEBOT_ENV
  );
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), ALLOWED_ORIGIN);
  const text = await res.text();
  assert.deepEqual(JSON.parse(text), {
    ok: true,
    service: "metaract-schooldesk-reminders",
    configured: true,
    provider: "callmebot",
  });
  assert.equal(text.includes("98765"), false);
  assert.equal(text.includes("123456"), false);
});

test("unconfigured server returns 503 and never calls an upstream provider", async () => {
  let calls = 0;
  const worker = createWorker({ fetchImpl: async () => { calls += 1; return new Response("ok"); } });
  const res = await worker.fetch(sendRequest(makePayload()), {});
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.ok, false);
  assert.match(body.error, /not configured/i);
  assert.equal(calls, 0);
});

test("single reminder is sent through CallMeBot with server-built text", async () => {
  const calls = [];
  const sleeps = [];
  const worker = createWorker({
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return new Response("Message sent", { status: 200 });
    },
    sleep: async (ms) => { sleeps.push(ms); },
  });
  const res = await worker.fetch(sendRequest(makePayload()), CALLMEBOT_ENV);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body, {
    ok: true,
    sent: 1,
    failed: 0,
    total: 1,
    results: [{ studentId: "10A-01", ok: true }],
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.method, "GET");
  const url = new URL(calls[0].url);
  assert.equal(url.origin + url.pathname, "https://api.callmebot.com/whatsapp.php");
  assert.equal(url.searchParams.get("phone"), "+919876543210");
  assert.equal(url.searchParams.get("apikey"), "123456");
  assert.equal(
    url.searchParams.get("text"),
    buildFeeReminderMessage({ ...makePayload(), student: makeStudent() })
  );
  assert.match(url.searchParams.get("text"), /\*St\. Xavier's Public School, Jaipur\*/);
  assert.match(url.searchParams.get("text"), /Balance Due: \*₹18,000\*/);
  assert.deepEqual(sleeps, []);
});

test("bulk reminders are sent one by one with a delay between them", async () => {
  const texts = [];
  const sleeps = [];
  const students = [
    makeStudent(),
    makeStudent({ id: "10A-02", name: "Kabir Rathore", rollNo: "10A-02", parentName: "Mrs. Sunita Rathore" }),
    makeStudent({ id: "10A-03", name: "Aarav Khandelwal", rollNo: "10A-03", parentName: "Mr. Manish Khandelwal", paidFee: 10000 }),
  ];
  const worker = createWorker({
    fetchImpl: async (url) => {
      texts.push(new URL(url).searchParams.get("text"));
      return new Response("Message sent", { status: 200 });
    },
    sleep: async (ms) => { sleeps.push(ms); },
  });
  const res = await worker.fetch(sendRequest(makePayload(students)), CALLMEBOT_ENV);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.sent, 3);
  assert.equal(body.failed, 0);
  assert.equal(texts.length, 3);
  assert.match(texts[0], /Ananya Gupta/);
  assert.match(texts[1], /Kabir Rathore/);
  assert.match(texts[2], /Balance Due: \*₹8,000\*/);
  assert.deepEqual(sleeps, [1200, 1200]);
});

test("partial provider failure returns 207 and keeps provider details out of the response", async () => {
  let call = 0;
  const worker = createWorker({
    fetchImpl: async () => {
      call += 1;
      return call === 1
        ? new Response("Message sent", { status: 200 })
        : new Response("upstream exploded for 123456", { status: 500 });
    },
    sleep: async () => {},
  });
  const students = [
    makeStudent(),
    makeStudent({ id: "10A-02", name: "Kabir Rathore", rollNo: "10A-02", parentName: "Mrs. Sunita Rathore" }),
  ];
  const res = await worker.fetch(sendRequest(makePayload(students)), CALLMEBOT_ENV);
  assert.equal(res.status, 207);
  const text = await res.text();
  assert.equal(text.includes("123456"), false);
  assert.equal(text.includes("exploded"), false);
  const body = JSON.parse(text);
  assert.equal(body.ok, false);
  assert.equal(body.sent, 1);
  assert.equal(body.failed, 1);
  assert.match(body.error, /1 of 2 reminders could not be sent/);
  assert.deepEqual(body.results, [
    { studentId: "10A-01", ok: true },
    { studentId: "10A-02", ok: false, error: "WhatsApp provider rejected the message (HTTP 500)." },
  ]);
});

test("CallMeBot HTTP 200 rejection text is treated as a failed send", async () => {
  const worker = createWorker({
    fetchImpl: async () => new Response("APIKey is invalid", { status: 200 }),
  });
  const res = await worker.fetch(sendRequest(makePayload()), CALLMEBOT_ENV);
  assert.equal(res.status, 502);
  const body = await res.json();
  assert.equal(body.ok, false);
  assert.equal(body.sent, 0);
  assert.equal(body.failed, 1);
  assert.equal(body.results[0].ok, false);
});

test("request validation rejects bad bodies, limits and non-pending students", async () => {
  const worker = createWorker({ fetchImpl: async () => new Response("ok") });
  const badPayloads = [
    null,
    {},
    makePayload([]),
    makePayload(Array.from({ length: 26 }, (_, i) => makeStudent({ id: `S-${i}`, rollNo: `R-${i}` }))),
    makePayload([makeStudent({ totalFee: "18000" })]),
    makePayload([makeStudent({ paidFee: -5 })]),
    makePayload([makeStudent({ paidFee: 18000 })]),
    makePayload([makeStudent(), makeStudent()]),
    makePayload([makeStudent({ parentName: "" })]),
  ];
  for (const payload of badPayloads) {
    const res = await worker.fetch(sendRequest(payload), CALLMEBOT_ENV);
    assert.equal(res.status, 400, JSON.stringify(payload));
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(typeof body.error, "string");
  }

  const invalidJson = await worker.fetch(
    new Request("https://reminders.example/api/reminders/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not json",
    }),
    CALLMEBOT_ENV
  );
  assert.equal(invalidJson.status, 400);
});

test("CORS allows the configured site and blocks unknown browser origins", async () => {
  const worker = createWorker({ fetchImpl: async () => new Response("ok") });

  const preflight = await worker.fetch(
    new Request("https://reminders.example/api/reminders/send", {
      method: "OPTIONS",
      headers: {
        Origin: ALLOWED_ORIGIN,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      },
    }),
    CALLMEBOT_ENV
  );
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), ALLOWED_ORIGIN);
  assert.match(preflight.headers.get("Access-Control-Allow-Headers"), /Content-Type/i);

  const blocked = await worker.fetch(
    sendRequest(makePayload(), { origin: "https://evil.example" }),
    CALLMEBOT_ENV
  );
  assert.equal(blocked.status, 403);
  assert.equal(blocked.headers.get("Access-Control-Allow-Origin"), null);

  const blockedPreflight = await worker.fetch(
    new Request("https://reminders.example/api/reminders/send", {
      method: "OPTIONS",
      headers: { Origin: "https://evil.example" },
    }),
    CALLMEBOT_ENV
  );
  assert.equal(blockedPreflight.status, 403);
});

test("per-IP rate limit blocks bursts with 429 and Retry-After", async () => {
  const worker = createWorker({
    fetchImpl: async () => new Response("Message sent"),
    sleep: async () => {},
  });
  const env = { ...CALLMEBOT_ENV, RATE_LIMIT_PER_IP: "2" };
  const twoStudents = [
    makeStudent(),
    makeStudent({ id: "10A-02", name: "Kabir Rathore", rollNo: "10A-02", parentName: "Mrs. Sunita Rathore" }),
  ];
  const first = await worker.fetch(sendRequest(makePayload(twoStudents), { ip: "198.51.100.7" }), env);
  assert.equal(first.status, 200);

  const second = await worker.fetch(sendRequest(makePayload(), { ip: "198.51.100.7" }), env);
  assert.equal(second.status, 429);
  assert.ok(Number(second.headers.get("Retry-After")) > 0);
  const body = await second.json();
  assert.match(body.error, /limit reached/i);

  const otherIp = await worker.fetch(sendRequest(makePayload(), { ip: "198.51.100.8" }), env);
  assert.equal(otherIp.status, 200);
});

test("mock provider is local-only and captures the built messages", async () => {
  const mockSink = [];
  const worker = createWorker({ mockSink, sleep: async () => {} });
  const env = { REMINDER_PROVIDER: "mock", ALLOWED_ORIGINS: ALLOWED_ORIGIN };
  const res = await worker.fetch(sendRequest(makePayload()), env);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.sent, 1);
  assert.equal(mockSink.length, 1);
  assert.match(mockSink[0], /Ananya Gupta/);
});

test("Twilio provider posts a WhatsApp message using basic auth", async () => {
  const calls = [];
  const worker = createWorker({
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ sid: "SM123" }), { status: 201 });
    },
  });
  const env = {
    REMINDER_PROVIDER: "twilio",
    DEMO_WHATSAPP_NUMBER: "919876543210",
    TWILIO_ACCOUNT_SID: "AC123",
    TWILIO_AUTH_TOKEN: "secret-token",
    TWILIO_WHATSAPP_FROM: "whatsapp:+14155238886",
    ALLOWED_ORIGINS: ALLOWED_ORIGIN,
  };
  const res = await worker.fetch(sendRequest(makePayload()), env);
  assert.equal(res.status, 200);
  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    "https://api.twilio.com/2010-04-01/Accounts/AC123/Messages.json"
  );
  assert.equal(
    calls[0].init.headers.Authorization,
    "Basic " + Buffer.from("AC123:secret-token").toString("base64")
  );
  const params = new URLSearchParams(calls[0].init.body);
  assert.equal(params.get("From"), "whatsapp:+14155238886");
  assert.equal(params.get("To"), "whatsapp:+919876543210");
  assert.match(params.get("Body"), /Ananya Gupta/);
});
