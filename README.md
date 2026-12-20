# qc-admin-web

Admin web portal for company staff (Next.js + shadcn/ui, modules M01 to M16).

Part of the **KiranaMart** quick commerce platform. Work is tracked in Jira project **KAN**.

## Run locally
Needs Node 22 (see `.nvmrc`) and pnpm 10 (`corepack enable`).

The design system packages `@kiranamart/tokens` and `@kiranamart/ui-web` come from GitHub Packages. Once per machine, create a GitHub token (classic) with only `read:packages` and add it to your **user** `~/.npmrc` (never to the repo):

```bash
echo "//npm.pkg.github.com/:_authToken=YOUR_TOKEN" >> ~/.npmrc
```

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
| `DOCKER_BUILDKIT=1 docker build --secret id=npmrc,src=$HOME/.npmrc -t qc-admin-web:local .` | Production Docker image (KAN-60); run it with the command below |
| `pnpm lint` | oxlint |
| `pnpm format` | oxfmt |

## Theme
Colours, fonts and components come from the KiranaMart design system ([qc-design-system](https://github.com/KIRANAMART/qc-design-system)): green theme, Plus Jakarta Sans, light and dark mode. To change the look, change the tokens there, release a new version and bump `@kiranamart/tokens` here.

Built on [next-shadcn-dashboard-starter](https://github.com/Kiranism/next-shadcn-dashboard-starter) by Kiranism (MIT, licence kept in `third_party/`). Demo features (kanban, chat, AI chat, examples) and the starter's third-party auth were removed. Login uses our own auth layer (KAN-55): see "Local login" below.

## Local login
Until the backend auth API exists, the portal uses a mock login (`AUTH_MODE=mock`).

```bash
cp .env.example .env.local
# then fill in AUTH_SESSION_SECRET (openssl rand -base64 32) and MOCK_ADMIN_PASSWORD (any 8+ chars)
pnpm dev
```

Open http://localhost:3000/dashboard: you are sent to `/login`. To try another role's sidebar, sign in as `<role>@kiranamart.local` (e.g. `store_manager@kiranamart.local`, `finance@kiranamart.local`) with the same password; roles are listed in `src/lib/rbac/roles.mock.ts`. Sign in with `MOCK_ADMIN_EMAIL` (or `MOCK_ADMIN_PHONE`) and `MOCK_ADMIN_PASSWORD`. The session lives in httpOnly cookies `qc_admin_at` (15 min) and `qc_admin_rt` (7 days, rotated). Mock mode refuses to start when `APP_ENV=production`.

## Routes and access
Modules, routes and permissions come from `src/config/modules.ts` (doc 13). See [docs/routes-and-access.md](docs/routes-and-access.md) for the route convention, how to add a screen, permissions and the middleware (security headers, request id, login rate limit).

## How we work
- Branch from a Jira ticket: `KAN-123-short-name`
- PR title: `KAN-123: Short title`
- Every PR must pass the automatic checks: Jira link, Jira acceptance criteria ticked, Definition of Done ticked, secret scan.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before your first PR, and the [working agreement](https://github.com/KIRANAMART/qc-ci-templates/blob/main/WORKING_AGREEMENT.md).

> This repository is **public**. Never commit secrets, keys, passwords or customer data.

## Jira
Tickets: https://kiranamartshop.atlassian.net/jira/software/projects/KAN/boards/2

## Docker (KAN-60)

The image is the Next.js standalone server, runs as the non-root `node` user and has a health check on `/api/health`.
All settings come from environment variables at runtime (nothing is baked in):

```bash
DOCKER_BUILDKIT=1 docker build --secret id=npmrc,src=$HOME/.npmrc -t qc-admin-web:local .
docker run --rm -p 3100:3000 \
  -e AUTH_MODE=mock -e APP_ENV=local \
  -e AUTH_SESSION_SECRET="$(openssl rand -base64 32)" \
  -e MOCK_ADMIN_EMAIL=admin@kiranamart.local -e MOCK_ADMIN_PASSWORD=<your local mock password> \
  -e ADMIN_API_URL=http://host.docker.internal:8001 \
  qc-admin-web:local
```

Open http://localhost:3100/login. Mock auth is refused when `APP_ENV=production`. The npm token is only mounted during
`pnpm install` (BuildKit secret) and never ends up in the image. Deploy to dev comes in KAN-75.

