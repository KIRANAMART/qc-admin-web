# Data layer: how admin web talks to the backend (KAN-58)

```
client component
  └─ useXxx() hook (TanStack Query)            src/features/<module>/api/use-xxx.ts
       └─ unwrap(browserApi().GET('/path'))     typed by @kiranamart/api-admin
            └─ /api/backend/admin/v1/path       src/app/api/backend/[...path]/route.ts
                 └─ forwardToBackend()          adds Authorization: Bearer <httpOnly cookie>, X-Request-Id
                      └─ ADMIN_API_URL/admin/v1/path   (qc-backend)
server component / route handler
  └─ createBackendClient().GET('/path')         direct, server-side only
```

## Rules
- **One hook per operation and one file per hook** in `src/features/<module>/api/`: `use-orders-list.ts`, `use-order.ts`, `use-create-order.ts`, `use-update-order.ts`, `use-delete-order.ts`. Query keys start with the module name, e.g. `['orders', 'list', filters]`.
- **Always `unwrap()`.** It returns `data` or throws `ApiError` (`status`, `code`, `message` = problem `detail`, `requestId`, `fieldErrors`). A network failure is `status 0`.
- **No local 401/403 code.** `handleApiError` (wired in `src/lib/query-client.ts`) handles it for every query and mutation:
  - 401: one logout (`POST /api/auth/logout`), then a redirect to `/login?next=<current page>`
  - 403: toast "You don't have access to this." with the request id
  - anything else: toast with the backend message and the request id. Repeated messages update one toast. A query with `meta: { handlesOwnErrors: true }` shows its own message instead (401 still ends the session).
- **Retries:** queries retry network errors and 5xx at most 2 times, and never retry 4xx. Mutations never retry, because a write must not run twice. Default `staleTime` is 60 s.
- **Forms:** show `error.fieldErrors` (from 400 VALIDATION_FAILED) next to the fields.
- **Proxy limits:** only `/admin/v1/*` is reachable, and `.`/`..` segments are refused. Only safe headers are passed in either direction: no cookies go to the backend, and no `Set-Cookie` comes back. If the backend is down, the proxy returns 502 `BACKEND_UNAVAILABLE`.

## Example: the sample module
- `src/features/system/api/use-backend-health.ts`: `GET /health`, refetched every 30 s
- `src/features/system/components/backend-status-card.tsx`: Online/Offline card on the overview page
