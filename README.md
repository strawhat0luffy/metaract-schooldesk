# Metaract SchoolDesk

Clean, calm, ultra-easy-to-use interactive web demo of a School Management Platform built for Indian school principals and office clerks.

**Live demo:** https://strawhat0luffy.github.io/metaract-schooldesk/

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## What's Included

### Principal View (5 screens)
- **Today** — Overview with 3 summary cards, attention items, and frequent latecomers
- **Staff Attendance** — Digital register with 4-state status buttons, salary cut rules drawer, and substitute assignment
- **Salary & Leaves** — Monthly salary sheet with printable payslips, and leave request approvals
- **Students & Fees** — Class attendance with WhatsApp parent alerts, and fee register with printable receipts, server-sent WhatsApp fee reminders (single and Send to All), and a preview-only automatic reminder plan
- **More Features** — 8-module sales roadmap with explanation modals

### Teacher View (3 screens)
- **My Attendance & Salary** — Read-only attendance record with transparent math breakdown
- **Apply for Leave** — Submit leave requests that appear live in Principal's queue
- **My Class Attendance** — Mark Class 10-A attendance synced with Principal view

## Key Features

- **100% Live Sync** — Every action updates all screens instantly
- **Full Undo** — Every major action shows a calm toast with an Undo button
- **Visible Math** — Click any ₹ deduction to see exact arithmetic breakdown
- **localStorage Persistence** — State survives page refreshes
- **Reset Demo** — One-click restore to original sample data
- **School Customizer** — Click school name in header to customize before meetings
- **Change History** — Tamper-proof timestamped log of every edit
- **Print Support** — Payslips and fee receipts print cleanly via `window.print()`

## WhatsApp Fee Reminders (Server-Sent)

In **Principal → Students & Fees → Fee Register**, every overdue or partial student has a **Send Reminder** button, and **Send to All (13)** sits beside the total unpaid summary.

- Clicking **Send Reminder** opens a modal with the exact message preview (parent, student, class, roll number, total fee, paid, balance due). There is **no number field and no click-to-chat**: pressing **Send Reminder** calls the backend, which sends the message straight to the single demo number configured on the server.
- **Send to All (13)** lists every student with pending fees, shows the total due, previews a sample message, and sends each parent their own personalised reminder with a short gap between messages. The backend always uses the one configured demo number, never the parent's saved contact.
- While sending, the modal shows a delivery status and locks the buttons. Success closes the modal, adds entries to Change History, and shows a confirmation toast. If a bulk send is only partly delivered, the modal lists the failed students and retries only those.
- **Automatic Fee Reminders** card: a clearly labelled **Preview only** plan (Daily / Weekly / Monthly + time) saved in this browser. It does not schedule background jobs or send anything automatically; it only previews what recurring reminders would look like.

### Backend setup

The backend is a Cloudflare Worker in [`worker/`](worker/README.md). It sends through the **Twilio WhatsApp sandbox** by default, with CallMeBot as a free fallback. See [`worker/README.md`](worker/README.md) for full setup, API, and security notes.

1. In Twilio Console → **Messaging → Try it out → Send a WhatsApp message**, copy the Account SID and Auth Token, and have the destination phone send the sandbox join message to **+1 415 523 8886**.
2. Deploy the Worker and set its secrets:

   ```bash
   cd worker
   npm install
   npx wrangler secret put TWILIO_ACCOUNT_SID
   npx wrangler secret put TWILIO_AUTH_TOKEN
   npx wrangler secret put TWILIO_WHATSAPP_FROM   # whatsapp:+14155238886
   npx wrangler secret put DEMO_WHATSAPP_NUMBER
   npx wrangler deploy
   ```

3. The deployed Worker URL is `https://metaract-schooldesk-reminders.metaract-schooldesk-reminders.workers.dev`. It is wired into the Pages build through the GitHub Actions repository **variable** `NEXT_PUBLIC_REMINDER_API_URL`.
4. After changing secrets, no rebuild is needed; after changing the Worker URL, rerun the Pages workflow or push to `main`.

For local development against a mock Worker that sends nothing:

```bash
cd worker
npx wrangler dev --port 8787 --var REMINDER_PROVIDER:mock --var DEMO_WHATSAPP_NUMBER:919876543210
# in a second terminal, from the repo root:
$env:NEXT_PUBLIC_REMINDER_API_URL='http://127.0.0.1:8787'; npm run build
```

## Tech Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS 4
- Lucide React icons
- React Context (centralized state)
- Cloudflare Workers backend (`worker/`) for server-sent WhatsApp reminders

## Seed Data

- 14 staff members with realistic Indian names and salaries
- 3 classes × 12 students = 36 students
- INR ₹ formatted with Indian commas (₹1,18,000)
- 2 pending leave requests, 1 approved
- 7 overdue students (₹1,18,000 total), 6 partial, 23 paid

## Design Philosophy

Built for strict, non-technical Indian school principals (age 45–60) who must understand every screen in 5 seconds with zero training:

- Generous whitespace, large readable typography (15–16px body)
- Tall spacious table rows (min 56px height)
- Maximum 5–6 columns per table
- Zero decorative charts/graphs
- Zero SaaS jargon
- Calm light mode only (`#F8FAFC` background, `#1B365D` navy accent)
- Soft muted status colors (Emerald, Amber, Crimson)
- Plain language everywhere

## Verification

```bash
npm run lint                      # Zero errors, zero warnings
npm run build                     # Zero TypeScript errors
cd worker && npm test             # Worker API tests (no real messages sent)
```

Visual cleanliness verified at 1280px laptop and 1024px tablet widths:
- No horizontal table scrollbars
- No text truncation on buttons
- No overlapping badges

## Deployment

The frontend is a static export hosted on GitHub Pages at https://strawhat0luffy.github.io/metaract-schooldesk/. Every push to `main` builds and deploys through `.github/workflows/deploy.yml`, passing the `NEXT_PUBLIC_REMINDER_API_URL` repository variable into the build. The reminder backend is deployed separately to Cloudflare Workers as described in [`worker/README.md`](worker/README.md).

To reproduce the Pages build locally:

```bash
# macOS / Linux
NEXT_PUBLIC_BASE_PATH=/metaract-schooldesk npm run build

# Windows PowerShell
$env:NEXT_PUBLIC_BASE_PATH='/metaract-schooldesk'; npm run build
```

The generated `out/` folder can be served by any static file server.

---

Demo Prototype by Metaract Studio • metaract.studio
