---
name: new-admin-page
description: Use when building a real admin screen in qc-admin-web (a route under /dashboard). Uses the module registry, requireAccess, the design system and the generated admin API client.
---

# New admin page

Read `docs/routes-and-access.md` and `docs/data-layer.md` first. Short version:

1. Find the entry in `src/config/modules.ts` (code like `M02.1`, route, permission). Don't invent routes; if it's missing, add it there (`modules.test.ts` checks the shape).
2. Create `src/app/(admin)/dashboard/<module>/<resource>/page.tsx` (record: `[id]/page.tsx`). It replaces the `[...rest]` placeholder.
3. First line of the page or its `layout.tsx`: `await requireAccess('<code>');` (`routes-guarded.test.ts` fails without it). Action buttons check `can(user.permissions, '<module>.<action>')`.
4. Feature code in `src/features/<module>/`:
   - `components/`: one component per file; create and edit share one `<thing>-form.tsx` (TanStack Form + Zod).
   - `api/`: one hook per operation: `use-<things>-list.ts`, `use-create-<thing>.ts`, `use-update-<thing>.ts`, `use-delete-<thing>.ts`, calling `unwrap(browserApi().GET(...))`. Server components use `createBackendClient()`.
   - `schemas/`: Zod per entity.
5. UI only from `@kiranamart/ui-web` (DataTable, PageHeader, EmptyState, ...) and token classes. No local colours or restyling. No hand-written fetch calls or backend types.
6. Add a Vitest test next to the component/hook (`*.test.tsx`).
7. Check before you say done:
   ```bash
   pnpm lint && pnpm typecheck && pnpm test && pnpm build
   ```
