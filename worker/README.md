# SchoolDesk Reminder Worker

A small Cloudflare Worker that lets the SchoolDesk demo send fee reminders to **one server-configured WhatsApp number**. The browser only calls this Worker; the destination number and WhatsApp provider key never reach the frontend.

## How it works

- `GET /api/health` — returns `{ ok, service, configured, provider }`. Never returns secrets or the phone number.
- Twilio is the default provider (`REMINDER_PROVIDER = "twilio"`); CallMeBot remains available as a free fallback.
- `POST /api/reminders/send` — accepts the school name, month label, and one or more students. The Worker builds each personalised message itself, sends every message to `DEMO_WHATSAPP_NUMBER`, and returns a per-student result.
- The browser does not choose a destination number. There is no number field in the UI and no `wa.me` click-to-chat flow.
- After a successful send, the demo records the reminder in its local activity log and shows a confirmation toast.

## API

```http
POST /api/reminders/send
Content-Type: application/json

{
  "schoolName": "St. Xavier's Public School, Jaipur",
  "monthLabel": "December 2026",
  "students": [
    {
      "id": "stu-001",
      "name": "Ananya Gupta",
      "className": "Class 10-A",
      "rollNo": "10A-01",
      "parentName": "Mr. Rajiv Gupta",
      "totalFee": 18000,
      "paidFee": 0
    }
  ]
}
```

Single successful response:

```json
{
  "ok": true,
  "sent": 1,
  "failed": 0,
  "total": 1,
  "results": [{ "studentId": "stu-001", "ok": true }]
}
```

Bulk sends are processed one at a time with a short gap between messages (`SEND_DELAY_MS`, default 1200 ms) so a burst is not rejected by the WhatsApp provider.

| Status | Meaning |
| --- | --- |
| `200` | Every requested reminder was delivered to the provider. |
| `207` | Some reminders were delivered and some failed; retry only the failed students. |
| `400` | Invalid JSON or payload. |
| `403` | Origin not in `ALLOWED_ORIGINS`. |
| `429` | Rate limit reached; includes `Retry-After`. |
| `502` | The provider rejected or failed the request. |
| `503` | Server is missing provider secrets. |

## Provider setup: Twilio (default, fastest)

Twilio's WhatsApp sandbox is the quickest reliable route for a live demo. It needs a free Twilio trial account and a one-time sandbox join from the destination phone.

1. Create or sign in to a Twilio account and open **Messaging → Try it out → Send a WhatsApp message**.
2. Copy the **Account SID** and **Auth Token** from the Twilio Console.
3. On the destination phone (`DEMO_WHATSAPP_NUMBER`), send the sandbox join message shown on that page — for example `join <sandbox-code>` — to **+1 415 523 8886** on WhatsApp.
4. From the `worker/` folder, set the Worker secrets (the sandbox sender is always `whatsapp:+14155238886`):

   ```bash
   npx wrangler secret put TWILIO_ACCOUNT_SID
   npx wrangler secret put TWILIO_AUTH_TOKEN
   npx wrangler secret put TWILIO_WHATSAPP_FROM   # whatsapp:+14155238886
   npx wrangler secret put DEMO_WHATSAPP_NUMBER   # destination with country code, no +
   ```

5. Deploy:

   ```bash
   npx wrangler deploy
   ```

`wrangler.toml` defaults to `REMINDER_PROVIDER = "twilio"`. Trial messages arrive immediately with a small "sent via Twilio trial" footer. A custom sender that removes the footer needs a Twilio WhatsApp sender approved by Meta and a paid Twilio setup.

## Provider setup: CallMeBot (free fallback)

CallMeBot is a free personal-use WhatsApp relay, but activation can be unreliable: if the bot does not reply within 2 minutes, its instructions say to try again after 24 hours.

1. On the friend's phone, save the CallMeBot bot number: **+34 644 44 21 48**.
2. Send that WhatsApp account this exact message: `I allow callmebot to send me messages`.
3. The bot replies with a message like `API Activated for your phone number. Your APIKEY is 123123`. Keep that key private.
4. Set `REMINDER_PROVIDER = "callmebot"` in `wrangler.toml`, then set the secrets:

   ```bash
   npx wrangler secret put DEMO_WHATSAPP_NUMBER
   npx wrangler secret put CALLMEBOT_API_KEY
   npx wrangler deploy
   ```

The phone parameter sent to CallMeBot is always `DEMO_WHATSAPP_NUMBER` and the API key must belong to that same number — CallMeBot only delivers to the number that enabled it.

## Configuration

Non-secret variables live in `wrangler.toml`:

| Variable | Default | Purpose |
| --- | --- | --- |
| `REMINDER_PROVIDER` | `twilio` | `twilio`, `callmebot`, or `mock`. |
| `ALLOWED_ORIGINS` | GitHub Pages + local dev origins | Comma-separated browser origins allowed by CORS. |
| `SEND_DELAY_MS` | `1200` | Gap between bulk messages. |
| `RATE_LIMIT_PER_IP` | `60` | Messages per IP per 10 minutes. |
| `RATE_LIMIT_GLOBAL` | `300` | Messages per hour across all callers. |

Do not put real numbers or API keys in `wrangler.toml`. Keep them in Cloudflare secrets.

## Local development

```bash
cd worker
npx wrangler dev --port 8787 --var REMINDER_PROVIDER:mock --var DEMO_WHATSAPP_NUMBER:919876543210 --var CALLMEBOT_API_KEY:test-key
```

With `mock`, no WhatsApp message is sent and no delay is added. Point the frontend at `http://127.0.0.1:8787` by setting `NEXT_PUBLIC_REMINDER_API_URL` before `npm run build`.

Run the Worker tests (no network calls):

```bash
cd worker
npm test
```

## Connect the frontend

After deploying, set a GitHub Actions repository **variable** (not a secret) in `strawhat0luffy/metaract-schooldesk`:

- `NEXT_PUBLIC_REMINDER_API_URL` = your deployed Worker URL, for example `https://metaract-schooldesk-reminders.<your-subdomain>.workers.dev`

The Pages workflow passes it into the static build. Without it, the UI still renders but sending shows "The reminder service is not connected yet."

## Security notes

- The Worker is the only place that knows the destination number and provider key.
- `POST /api/reminders/send` is intentionally usable by the static demo without a login so the client demo works from any device. Abuse is limited by CORS origin allowlisting, payload size caps (maximum 25 students per request), in-memory per-IP and global rate limits, and the single fixed destination number. In-memory limits are best-effort per Worker isolate, which is sufficient for a demo; add Cloudflare WAF/rate-limiting rules or a shared access token if it becomes a public production service.
- Logs contain only counts and generic status messages, never phone numbers, message bodies, or API keys.
