# Routes, permissions and middleware (KAN-57)

## Route convention
- Every admin screen lives under `/dashboard/<module>/<resource>`: lower-case, kebab-case, plural nouns.
- A record is `[id]`: `/dashboard/orders/[id]`, its sub-pages hang below it: `/dashboard/orders/[id]/refund`.
- Actions (cancel, status update, block) are buttons/dialogs on a page, not routes.
- Routes come from doc 13 with the `/dashboard` prefix. Exceptions: M01.1 Overview is `/dashboard/overview` (`/dashboard` redirects there), M16.1 Login is `/login`.

## Folders (Next.js route groups: the brackets do not appear in the URL)
```
src/app/
  (auth)/login/                 public pages, no admin shell
  (admin)/dashboard/            admin shell: sidebar, header, Cmd+K
    layout.tsx                  checks the session, builds the sidebar for this user
    [...rest]/page.tsx          registry routing: 404 / 403 / "coming soon" placeholder
    forbidden.tsx, not-found.tsx
    overview/                   M01.1 (real screen)
    account/                    M16 My Account
      (settings)/               profile, security, appearance, notification settings (shared side nav)
      notifications/            M16.3
  api/auth/*                    BFF auth routes (KAN-55)
```

## One registry: `src/config/modules.ts`
16 modules, 108 entries (107 of doc 13, and `M05.10` Suppliers of KAN-501). Each entry: code (`M02.1`), title, kind (`page`, `detail`, `action`, `public`), release (`R1`, `R1-lite`, `R2`), route and permission (`<module>.<entry>`, e.g. `orders.list`, `orders.cancel`).
The sidebar, Cmd+K, breadcrumbs and route guards all read it. `src/config/modules.test.ts` enforces the convention.

## Adding a real screen
1. Create the folder for the registry route, e.g. `src/app/(admin)/dashboard/orders/page.tsx`. It now wins over the placeholder.
2. First line of the page (or of its segment `layout.tsx`): `await requireAccess('M02.1');`
   `src/lib/rbac/routes-guarded.test.ts` fails if a page is not guarded.
3. Buttons for actions check the action permission with `can(user.permissions, 'orders.cancel')`; the backend checks again.

## Permissions
- `can(permissions, code)` in `src/lib/rbac/can.ts` understands exact codes, `orders.*` and `*`.
- Until the backend RBAC (M11) exists, `src/lib/rbac/roles.mock.ts` gives each of the 9 roles its list, and the mock login offers one user per role: `<role>@kiranamart.local` (e.g. `store_manager@kiranamart.local`) with `MOCK_ADMIN_PASSWORD`.
- The sidebar only hides links. The real check is `requireAccess` on the server: no permission -> HTTP 403 page, hidden release -> 404.
- Release 2 modules are hidden until `FEATURE_R2=true`.

## Middleware (`src/proxy.ts`, Next.js 16's name for middleware)
- Session cookie check and redirects (KAN-55).
- `X-Request-Id` on every request and response (kept from the caller if valid).
- Security headers on every response (`src/lib/security/headers.ts`); HSTS on staging/production only. CSP comes with the deploy ticket.
- Login rate limit: per IP in the proxy (`LOGIN_RATE_LIMIT_PER_IP`, default 20/min) and per email/mobile in the login route (`LOGIN_RATE_LIMIT_PER_IDENTIFIER`, default 5/min); over the limit -> 429 + `Retry-After`. This is per server instance; the backend (KAN-72) enforces shared limits in Redis.
