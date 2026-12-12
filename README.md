# qc-admin-web

Admin web portal for company staff (Next.js + shadcn/ui, modules M01 to M16).

Part of the **KiranaMart** quick commerce platform. Work is tracked in Jira project **KAN**.

## Run locally
Needs Node 22 (see `.nvmrc`) and pnpm 10 (`corepack enable`).

```bash
pnpm install
cp env.example.txt .env.local   # optional; set NEXT_PUBLIC_SENTRY_DISABLED=true to skip Sentry
pnpm dev                        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `pnpm dev` | Dev server |
| `pnpm build` | Production build |
| `pnpm typecheck` | TypeScript check |
| `pnpm test` | Unit and component tests (Vitest) |
| `pnpm test:e2e` | Playwright smoke tests (first time: `pnpm exec playwright install chromium`) |
| `pnpm lint` | oxlint |
| `pnpm format` | oxfmt |

## Theme
Built on [next-shadcn-dashboard-starter](https://github.com/Kiranism/next-shadcn-dashboard-starter) by Kiranism (MIT, licence kept in `third_party/`). Demo features (kanban, chat, AI chat, examples) and the starter's third-party auth were removed. Login uses our own auth layer (KAN-55): see "Local login" below.

## Local login
Until the backend auth API exists, the portal uses a mock login (`AUTH_MODE=mock`).

```bash
cp .env.example .env.local
# then fill in AUTH_SESSION_SECRET (openssl rand -base64 32) and MOCK_ADMIN_PASSWORD (any 8+ chars)
pnpm dev
```

Open http://localhost:3000/dashboard: you are sent to `/login`. Sign in with `MOCK_ADMIN_EMAIL` (or `MOCK_ADMIN_PHONE`) and `MOCK_ADMIN_PASSWORD`. The session lives in httpOnly cookies `qc_admin_at` (15 min) and `qc_admin_rt` (7 days, rotated). Mock mode refuses to start when `APP_ENV=production`.

## How we work
- Branch from a Jira ticket: `KAN-123-short-name`
- PR title: `KAN-123: Short title`
- Every PR must pass the automatic checks: Jira link, Jira acceptance criteria ticked, Definition of Done ticked, secret scan.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first PR, and the [working agreement](https://github.com/KIRANAMART/qc-ci-templates/blob/main/WORKING_AGREEMENT.md).

> This repository is **public**. Never commit secrets, keys, passwords or customer data.

## Jira
Tickets: https://kiranamartshop.atlassian.net/jira/software/projects/KAN/boards/2
