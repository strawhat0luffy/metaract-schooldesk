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
- **Students & Fees** — Class attendance with WhatsApp parent alerts, and fee register with printable receipts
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

## Tech Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS 4
- Lucide React icons
- React Context (centralized state)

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
npm run lint   # Zero errors, zero warnings
npm run build  # Zero TypeScript errors
```

Visual cleanliness verified at 1280px laptop and 1024px tablet widths:
- No horizontal table scrollbars
- No text truncation on buttons
- No overlapping badges

## Deployment

The demo is a static export hosted on GitHub Pages at https://strawhat0luffy.github.io/metaract-schooldesk/. Every push to `main` builds and deploys through `.github/workflows/deploy.yml`.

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
