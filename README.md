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
| `pnpm lint` | oxlint |
| `pnpm format` | oxfmt |

## Theme
Built on [next-shadcn-dashboard-starter](https://github.com/Kiranism/next-shadcn-dashboard-starter) by Kiranism (MIT, licence kept in `third_party/`). Demo features (kanban, chat, AI chat, examples) and Clerk were removed. Our own Laravel auth comes in KAN-55.

## How we work
- Branch from a Jira ticket: `KAN-123-short-name`
- PR title: `KAN-123: Short title`
- Every PR must pass the automatic checks: Jira link, Jira acceptance criteria ticked, Definition of Done ticked, secret scan.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first PR, and the [working agreement](https://github.com/KIRANAMART/qc-ci-templates/blob/main/WORKING_AGREEMENT.md).

> This repository is **public**. Never commit secrets, keys, passwords or customer data.

## Jira
Tickets: https://kiranamartshop.atlassian.net/jira/software/projects/KAN/boards/2
