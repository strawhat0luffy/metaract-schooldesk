import { normalizeDestinationNumber } from "./reminder.js";

export class ProviderError extends Error {
  constructor(message, { status = 0, retryable = true } = {}) {
    super(message);
    this.name = "ProviderError";
    this.status = status;
    this.retryable = retryable;
  }
}

const CALLMEBOT_ENDPOINT = "https://api.callmebot.com/whatsapp.php";
const CALLMEBOT_REJECTION =
  /\b(invalid|not allowed|not activated|not sent|denied|blocked|too many|rate limit|quota|daily limit|missing|only send)\b/i;

function getCallMeBotConfig(env) {
  const phone = normalizeDestinationNumber(env.DEMO_WHATSAPP_NUMBER ?? "");
  const apiKey = (env.CALLMEBOT_API_KEY ?? "").trim();
  return { phone, apiKey };
}

async function sendViaCallMeBot(env, message, fetchImpl) {
  const { phone, apiKey } = getCallMeBotConfig(env);
  if (!phone || !/^\d{4,12}$/.test(apiKey)) {
    throw new ProviderError("CallMeBot is not configured.", {
      retryable: false,
    });
  }

  const url = new URL(CALLMEBOT_ENDPOINT);
  url.searchParams.set("phone", `+${phone}`);
  url.searchParams.set("text", message);
  url.searchParams.set("apikey", apiKey);

  let response;
  try {
    response = await fetchImpl(url.toString(), {
      method: "GET",
      headers: { Accept: "text/plain, */*" },
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ProviderError("Could not reach the WhatsApp provider.");
  }

  const body = await response.text().catch(() => "");
  if (!response.ok) {
    throw new ProviderError(
      `WhatsApp provider rejected the message (HTTP ${response.status}).`,
      { status: response.status }
    );
  }
  if (CALLMEBOT_REJECTION.test(body)) {
    throw new ProviderError("The WhatsApp provider did not accept the message.");
  }
  return { providerMessageId: null };
}

function getTwilioConfig(env) {
  const sid = (env.TWILIO_ACCOUNT_SID ?? "").trim();
  const token = (env.TWILIO_AUTH_TOKEN ?? "").trim();
  const from = (env.TWILIO_WHATSAPP_FROM ?? "").trim();
  const phone = normalizeDestinationNumber(env.DEMO_WHATSAPP_NUMBER ?? "");
  return { sid, token, from, phone };
}

async function sendViaTwilio(env, message, fetchImpl) {
  const { sid, token, from, phone } = getTwilioConfig(env);
  if (!sid || !token || !from || !phone) {
    throw new ProviderError("Twilio is not configured.", { retryable: false });
  }

  const body = new URLSearchParams({
    From: from.startsWith("whatsapp:") ? from : `whatsapp:${from}`,
    To: `whatsapp:+${phone}`,
    Body: message,
  });

  let response;
  try {
    response = await fetchImpl(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${btoa(`${sid}:${token}`)}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
        signal: AbortSignal.timeout(20_000),
      }
    );
  } catch {
    throw new ProviderError("Could not reach the WhatsApp provider.");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ProviderError(
      `WhatsApp provider rejected the message (HTTP ${response.status}).`,
      { status: response.status }
    );
  }
  return { providerMessageId: data?.sid ?? null };
}

/**
 * Picks the provider from explicit REMINDER_PROVIDER, or auto-detects from
 * whichever credentials are present. `mock` is meant for local testing only.
 */
export function resolveProvider(env, deps = {}) {
  const fetchImpl = deps.fetchImpl ?? ((...args) => fetch(...args));
  const sleep = deps.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const mockSink = deps.mockSink ?? [];

  const requested = (env.REMINDER_PROVIDER ?? "").trim().toLowerCase();
  const callMeBot = getCallMeBotConfig(env);
  const twilio = getTwilioConfig(env);

  const callMeBotReady = Boolean(
    callMeBot.phone && /^\d{4,12}$/.test(callMeBot.apiKey)
  );
  const twilioReady = Boolean(
    twilio.sid && twilio.token && twilio.from && twilio.phone
  );

  const mode =
    requested ||
    (callMeBotReady ? "callmebot" : twilioReady ? "twilio" : "none");

  if (mode === "callmebot") {
    return {
      name: "callmebot",
      configured: callMeBotReady,
      send: (message) => sendViaCallMeBot(env, message, fetchImpl),
    };
  }
  if (mode === "twilio") {
    return {
      name: "twilio",
      configured: twilioReady,
      send: (message) => sendViaTwilio(env, message, fetchImpl),
    };
  }
  if (mode === "mock") {
    return {
      name: "mock",
      configured: true,
      send: async (message) => {
        await sleep(0);
        mockSink.push(message);
        return { providerMessageId: `mock-${mockSink.length}` };
      },
    };
  }
  return {
    name: "none",
    configured: false,
    send: async () => {
      throw new ProviderError("Reminder service is not configured.", {
        retryable: false,
      });
    },
  };
}
