# qc-admin-web

Admin web portal for KiranaMart company staff (super admin, city head, store manager, ...). Modules M01 to M16 from doc 13. Built on Next.js 16 (App Router), React 19, TypeScript, Tailwind 4 and shadcn/ui, starting from the MIT next-shadcn-dashboard-starter (licence in `third_party/`).

## Commands (pnpm only, Node 22)
| Task | Command |
|---|---|
| Install | `pnpm install` |
| Run (dev) | `pnpm dev` then open http://localhost:3000/dashboard/overview |
| Build | `pnpm build` |
| Type check | `pnpm typecheck` |
| Lint | `pnpm lint` (oxlint) |
| Format | `pnpm format` (oxfmt) |
| **Unit tests** | `pnpm test` (Vitest + Testing Library, files `src/**/*.test.ts(x)`) |
| **Smoke tests** | `pnpm test:e2e` (Playwright, `e2e/`; builds and starts the app on port 3100 with mock auth; `design-system.spec.ts` checks colours/font come from `@kiranamart/tokens`) |
| Docker image | `DOCKER_BUILDKIT=1 docker build --secret id=npmrc,src=$HOME/.npmrc -t qc-admin-web:local .`, run: see README "Docker" (port 3100, mock auth env). `/api/health` is public |

Husky runs lint-staged (oxfmt) on commit and `pnpm build` on push.

CI (`.github/workflows/pr-checks.yml`): governance, `quality / Node quality (lint, typecheck, test, build)`, "Playwright smoke" and "Docker image (build + health check)" (KAN-60: image builds, healthy, `/login` served, mock login opens the dashboard, non-root, no token). Deploy to dev is KAN-75. `preview.yml` (KAN-30): every PR from a KAN-* branch pushes an arm64 image tagged with the head SHA and gets a sticky comment with `https://admin-pr-<N>.<dev domain>` (qc-gitops apps/previews.yaml deploys it, PR close deletes it).

Images (KAN-28): the PR job `image / Image (build, scan, sign)` builds the image and fails on CRITICAL vulnerabilities; `.github/workflows/image.yml` pushes to `ghcr.io/kiranamart/qc-admin-web` on main and `v*` tags (tag = commit SHA), signs it with cosign keyless and attaches the SBOM. Shared workflow: qc-ci-templates `container-image.yml`.

## Structure and rules
- Routes: `/dashboard/<module>/<resource>` (kebab-case, plural, `[id]` for records) in `src/app/(admin)/dashboard/`; public pages in `src/app/(auth)/`. Feature code in `src/features/<module>` (components, api, schemas); shared UI in `src/components`. Full rules: [docs/routes-and-access.md](docs/routes-and-access.md).
- Modules, routes and permissions come from one registry, `src/config/modules.ts` (doc 13). Every admin page calls `await requireAccess('<code>')` (`src/lib/rbac/guard.ts`) itself or in its layout; a test enforces it. Unbuilt routes are served by `[...rest]` (404/403/placeholder).
- UI components and colours come from the design system (KAN-56): `@kiranamart/ui-web` + `@kiranamart/tokens` (qc-design-system, GitHub Packages). Import shared components from `@kiranamart/ui-web`; `src/components/ui` keeps only admin-only pieces not in the design system yet. Don't restyle components or add colours locally; change qc-design-system and bump the version. Theme = tokens (light/dark via next-themes), no theme picker.
- Installing `@kiranamart/*` needs a GitHub token with `read:packages` in your user `~/.npmrc` (`//npm.pkg.github.com/:_authToken=...`). The repo `.npmrc` holds only the registry line; never commit a token.
- Sidebar and Cmd+K are built on the server from the registry and the user's permissions (KAN-57). A page a role can't access returns 403 (`forbidden()`), a switched-off release (`FEATURE_R2`) 404.
- `src/proxy.ts` is the middleware: session check, `X-Request-Id`, security headers, login rate limit (429 + Retry-After).
- Data from the backend goes through the generated `/admin/v1` API client `@kiranamart/api-admin` (KAN-46; built from qc-backend `openapi/admin-v1.json`). Don't hand-write fetch calls or types for the backend; when the API changes, update the package version.
  - Server components / route handlers: `createBackendClient()` in `src/lib/api/backend.ts` (`ADMIN_API_URL`).
  - Client components: TanStack Query hooks in `src/features/<module>/api/use-*.ts` that call `unwrap(browserApi().GET(...))` (`src/lib/api/browser-client.ts`). The browser client goes through the proxy route `src/app/api/backend/[...path]` (`src/lib/api/forward-to-backend.ts`), which adds the access token from the httpOnly cookie, so tokens and the backend URL never reach the browser (KAN-58).
  - Errors are `ApiError` (problem+json `code`, `detail`, `request_id`). `src/lib/query-client.ts` retries only network/5xx (max 2), never mutations, and sends every error to `handleApiError`: 401 logs out and redirects to `/login?next=`, 403 and others show a toast with the request id. Screens don't add their own 401 handling. Full rules: [docs/data-layer.md](docs/data-layer.md).
- Auth (KAN-55, KAN-164): `src/lib/auth` with an adapter (`AUTH_MODE=mock` locally and in tests, `laravel` = qc-backend `/admin/v1/auth` via `@kiranamart/api-admin`); failures are `AuthError` codes (`src/lib/auth/errors.ts`). Public pages in `src/app/(auth)`: `/login`, `/forgot-password`, `/reset-password?token=`, `/set-password?token=` (staff invite, KAN-171), `/session-expired?next=`, `/logged-out`; screens in `src/features/auth` (IAM-W1 wireframes). A 401 goes to `/session-expired`; header user menu Sign out goes to `/logged-out`. Tokens live only in httpOnly cookies set by `src/app/api/auth/*`; `src/proxy.ts` sends visitors without a session to `/login`, and the dashboard layout verifies the token. Never store tokens in localStorage or read them in client code.
- Maps (KAN-264, KAN-268): screens get the map from `useMapAdapter()` and the search from `<AddressSearch>` in `src/features/maps`, never a map library directly. Server pages pass `mapConfig()`. `MAP_PROVIDER` (runtime): empty = no map, the location is typed; `fake` = drawn test map (tests, refused in production); `google` = Google Maps with `GOOGLE_MAPS_BROWSER_KEY` (public). The address search runs on our server (`/api/maps/address-search`, 20 a minute per user) with the secret `GOOGLE_MAPS_SERVER_KEY`; never send that key to the browser or a log. Keys: qc-gitops `docs/google-maps.md`. An adapter has three maps: `PinMap` (one pin), `AreaMap` (areas, read only) and `AreaEditorMap` (draw one store's service area, KAN-265; both providers draw with `area-drawing.tsx`). Area maths (overlap, trim, crossing lines) is in `lib/area-geometry.ts`; the backend checks again on save.
- Vendor applications (KAN-318): `src/features/vendor-applications`, `/dashboard/partners/vendors/onboarding` (+ `/[id]`). KYC files come through our own route `POST /api/vendor-applications/{id}/documents/{documentId}/file`, never the storage link, and are drawn on a canvas (PDFs with `pdfjs-dist`; `scripts/copy-pdf-files.mjs` copies its worker to `public/pdfjs` before `dev` and `build`). No Download button on purpose. The backend writes an audit entry each time an application, a file or an account number is opened, so don't refetch these.
- Vendors (KAN-319): `src/features/vendors`, `/dashboard/partners/vendors` (+ `/[id]`, `/locations`, `/areas`, `/staff`, `/edit`). The backend writes an audit entry each time a vendor is opened, so the `(tabs)` layout loads it once with `useVendor` and the tabs read it from `useVendorPage` context; don't refetch it. Locations and staff are read only for admins. Areas on a map: `AreaMap` of `useMapAdapter()`.
- Catalog masters (KAN-374): `src/features/catalog-masters`, one folder each for `categories`, `brands`, `attributes`, `tax-classes`, plus `shared` (drag order, side panel, image field, delete dialogs). Only staff with platform scope can change them; others look. Attributes and tax classes open in a side panel from the URL. Images go through our own route `POST /api/catalog/images`, because the storage has no CORS.
- Products (KAN-375): `src/features/products`, `/dashboard/catalog/products` (+ `/new`, `/new?copy=`, `/[id]`, `/[id]/edit?field=`; `[id]` is the number or the id). Create, edit and copy share `product-form.tsx`; sections read it with `useProductForm()`. `lib/asked-attributes.ts` (what a category asks) and `lib/gaps.ts` (what Active needs) follow the backend, which checks again. PATCH sends every field and the version. The field name is the id on the page, so use names no side panel has (`productName`, not `name`).
- Media library (KAN-375): `src/features/media`, `/dashboard/catalog/media?image=`. New photos go through `POST /api/catalog/images`, a new file for a picture through `POST /api/catalog/images/[id]/replace` (up to 10 MB, so `experimental.proxyClientMaxBodySize` is 11 MB). `sendPhoto` uses XMLHttpRequest for the progress; use `useUploads` and `CropDialog` for new screens.
- Product requests (KAN-376): `src/features/catalog-approvals`, `/dashboard/catalog/approvals` (+ `/[id]?product=`, `/[id]/approve`). Only `catalog.approvals.approve` with platform scope decides. "Approve as new" is the product form with a `ProductFormTask` (`src/features/products/form-task.ts`): use that to give the form another purpose, don't copy it. A decision that comes too late (409) locks the page until it is loaded again.
- Import and export (KAN-376): `src/features/catalog-import`, `/dashboard/catalog/import` (+ `?panel=export`, `/new`, `/[id]`). The browser checks the CSV first (`lib/csv-file.ts`), the backend decides. The file goes through our own route `POST /api/catalog/imports`. One page shows every state of an import and asks again every 3 seconds only while the backend works on it.
- Prices (KAN-445): `src/features/pricing`, one folder per screen: `price-list` (`/dashboard/pricing?store=&set=`), `mrp-requests`, `rules` + `limits` (one page, two tabs), `history`, `price-files` (`/dashboard/pricing/import`). Rupees become paise only in `shared/schemas/rupees.ts`; money in state and in requests is always paise with GST. The backend decides a price: rules are previewed there, never worked out here. An unusual price is saved after a second question (409 `PRICE_NEEDS_CONFIRMATION`). Rule progress and file status are asked again only while the backend works. Dev e2e against the real backend, up to the product page of the shop: `e2e-dev/pricing.spec.ts` (KAN-449).
- Fees, commission, cash on delivery (KAN-446): in `src/features/pricing`: `fees` (`/dashboard/pricing/fees?tab=&place=`), `cod` (its third tab), `commission` (`/dashboard/finance/commission?rate=<vendor id>`, only scope "All cities", else 403) and `settings` (what they share: confirm dialog with note, change history, 409 banner, example bill). Each place says in `may_edit` who can change it; don't work that out here. The example bill is only a preview, the real bill comes from the backend. Amounts of a fee that is off are sent too, so they are kept.
- Coupons (KAN-447): `src/features/pricing/coupons`, `/dashboard/pricing/coupons?status=&history=` (+ `/new?copy=`, `/[id]/edit`, `/report?range=&coupon=`), all with `requireAccess('M07.4')`. Add, edit and copy share `coupon-form.tsx`; `schemas/coupon.ts` checks the values, the backend checks again. After the first use the offer is locked (`offer_locked`), then a copy is the way to other values. Dates are typed and shown in Indian time (`lib/ist.ts`), whatever the time zone of the computer. The preview is only an example, the discount comes from the backend.
- Inventory (KAN-504): `src/features/inventory`, one folder per screen: `stock` (`/dashboard/inventory?store=&status=&adjust=&level=&reserved=`), `adjustments` (`?id=`), `ledger` (`?product=<stock item id>`), `counts` (`/audits`, `/audits/[number]`), `low-stock` (`/alerts?store=all&levels=1`). `useStoreOfPage()` + `<StoreGate>` pick the store of a page; `inventoryAbilities(user)` says what the person may do. After any change of pieces call `refreshStock`. An adjustment sends `seen_on_hand` and one `idempotency_key` per panel, so a lost answer never takes pieces out twice. While counting, never show the expected number and never load the lines again: `use-counting.ts` keeps numbers without a connection in localStorage and sends them later with the time they were typed.
- Buying (KAN-505): also in `src/features/inventory`: `suppliers`, `purchase-orders` (`/new?store=&items=<pack size ids>&supplier=`, `/[number]`, `/edit`), `inward` (goods receipts, `/[number]?line=`, `/finish`) and `batches` (`?status=&days=&adjust=&batch=&product=`, `?store=all`). Rights: `buyingAbilities(user)`. What can be done with an order is only in `purchase-orders/lib/order-actions.ts`; money there is a preview, the backend works it out. The rules of counting a delivery are in `inward/schemas/count-goods.ts`, the last day to sell in `shared/lib/sell-until.ts` (both follow the backend, which checks again). `use-receiving.ts` keeps counted products without a connection in localStorage and sends them later. After an order or a delivery changed call `refreshOrders`. Pages that are printed: `PrintButton` + `@media print` in `globals.css`.
- A link that looks like a button: `cn(buttonVariants({ variant }))`. Without `cn` the outline variant has no border.
- Forms: TanStack Form + Zod schemas. Tables: TanStack Table via `src/components/data-table`.
- Redirects in route handlers use `redirectTo(path)` (`src/lib/http/redirect.ts`, relative Location) and the CSRF check compares Origin with Host/X-Forwarded-Host: inside Docker `req.url` is `http://0.0.0.0:3000`, not the browser's URL.

## How we work (all KiranaMart repos)
- Every change starts from a Jira ticket in project **KAN** (kiranamartshop.atlassian.net).
- Branch: `KAN-123-short-name` from `main`. PR title (= squash commit) is a conventional commit with the key as scope: `feat(KAN-123): ...`, `fix(KAN-123): ...` (KAN-21).
- Releases (KAN-21): after a feat/fix merge, release-please opens `chore(main): release X.Y.Z`; merging it tags `vX.Y.Z` and updates `CHANGELOG.md`. Never edit versions or tags by hand.
- Never push to `main`. Open a PR and fill the template: paste the Jira acceptance criteria the bot posts, tick only what is really done, tick the Definition of Done.
- PR checks that must be green: Jira key in branch/title, Jira acceptance criteria ticked, Definition of Done ticked, secret scan (gitleaks), plus this repo's own quality job.
- Rules: [CONTRIBUTING.md](CONTRIBUTING.md) and the [working agreement](https://github.com/KIRANAMART/qc-ci-templates/blob/main/WORKING_AGREEMENT.md).

## Design docs (source of truth for requirements)
| Doc | Link |
|---|---|
| 01 BRD | https://claude.ai/artifact/JTCgwKczSLmZze9zcMJ43w |
| 02 Questionnaire and decision register | https://claude.ai/artifact/R8cbQzzZYrVgCoAWe9CrpC |
| 03 SRS | https://claude.ai/artifact/6rgPpw854w5VnDjYR7HTc4 |
| 04 Solution architecture HLD/LLD | https://claude.ai/artifact/1MQMzWm4Z4xTzq8EPTjha4 |
| 05 App architecture web and mobile | https://claude.ai/artifact/HMGKFegPAH3rUNrb1WpBnM |
| 06 DB design and ERD | https://claude.ai/artifact/79VxMBMY1ZtptHvjjP1XgG |
| 07 API and integration contracts | https://claude.ai/artifact/SrZXjdhHknnDG26tfYYETu |
| 08 Business workflows and state machines | https://claude.ai/artifact/NW66Hq5jYQi6ZNrWCbZSsp |
| 09 Security and privacy | https://claude.ai/artifact/9VoP5hiviHzfj2SzLc8iim |
| 10 DevOps and deployment | https://claude.ai/artifact/Hf4o6Vg9S92mU7pN2972Nd |
| 11 Roadmap and milestones | https://claude.ai/artifact/PvrnXChC1ZoqnMXayCXooi |
| 12 Claude Code skills and plugins | https://claude.ai/artifact/Jgd5AU6LWepc7fUMK91z93 |
| 13 Admin web modules and theme | https://claude.ai/artifact/7Y8944sJj8UgRVEte1MGqF |
| 14 Sprint 0 kickoff plan | https://claude.ai/artifact/Bq1ZFCtqpp8H64za8uCxFi |

## Never do
- **This repo is public.** Never commit secrets, API keys, tokens, passwords, `.env` files or customer data. Secrets live in AWS Secrets Manager; local values go in `.env` (git-ignored).
- Never push to `main`, force-push shared branches, or merge without green checks and a review.
- Never edit generated code by hand (generated API clients, lockfiles except through the package manager).
- Never disable, skip or delete a test or check to make CI pass. Fix the cause.
- Never add a dependency without saying why in the PR.
