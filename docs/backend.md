# Backend standard

Every endpoint follows the same path. Saving a solution, for example:

```text
HTTP request
  → src/app/api/solves/route.ts
  → withApiSession: Better Auth session and mutation origin check
  → src/validators/solves.ts: validate the JSON body
  → src/services/solves.service.ts: domain rules and Drizzle queries
  → src/db/schema/solves.ts: PostgreSQL table
```

## Responsibilities

- **Routes** own HTTP: authenticate, parse/validate, call a service, and choose response status. Application routes do not query Drizzle or PostgreSQL directly.
- **Services** own application rules and database queries. They receive the verified session's user ID as a separate argument. Every user-owned read, update, and delete filters by it in SQL. Updates/deletes use one scoped statement, avoiding a separate ownership check that could race. Services never accept a request, return a Response, redirect, or read cookies.
- **Validators** define allowed input and inferred TypeScript types. Strict schemas reject unknown fields, including submitted owner IDs. Their messages are shown to people, so they are in Indonesian. PATCH requires at least one editable field. Database IDs and query parameters are validated before queries.
- **Schemas** define tables, indexes, defaults, and relationships. Each table has its own file; `src/db/schema/index.ts` exports them all for Drizzle Kit, the pool, and Better Auth. Table files import dependencies directly from sibling files, avoiding circular barrel imports.
- **Shared HTTP helpers** in `src/lib/api.ts` provide session checks, JSON parsing, errors, and private response caching. Better Auth's own `/api/auth/*` handler stays delegated to Better Auth and its Drizzle adapter.

Authenticate every entrypoint before calling a service. `withApiSession` performs an authoritative Better Auth lookup and returns JSON 401 for an absent, expired, or revoked session. `withApi` is for endpoints that guests may use too; its handler receives `null` instead of a session. If a Server Component needs a service, first call `requireSession()` or `getSession()` there; browser operations use API routes.

## Endpoints

| Method and path                              | Who     | Result                                                                      |
| -------------------------------------------- | ------- | --------------------------------------------------------------------------- |
| `POST /api/solve`                            | anyone  | `{ moves, solverVersion, moveCount, elapsedMs }`; `method` may be `m-slice` |
| `GET /api/solve?size=3`                      | anyone  | 204; gets the solver ready for a cube of that size                          |
| `GET /api/lessons`, `GET /api/lessons/:slug` | anyone  | published lessons; `status` is null for guests                              |
| `PUT /api/lessons/:slug/progress`            | account | saves `belum`, `sedang`, or `selesai`                                       |
| `GET /api/patterns`                          | anyone  | the pattern library                                                         |
| `GET`, `POST /api/solves`                    | account | own saved solutions; saving checks that the moves solve it                  |
| `GET`, `DELETE /api/solves/:id`              | account | one own solution                                                            |
| `GET`, `POST /api/times`                     | account | own times: count, best, and the latest 100                                  |
| `DELETE /api/times/:id`                      | account | removes one own time                                                        |
| `GET`, `POST /api/admin/lessons`             | admin   | all lessons with drafts; `POST` answers 409 for a used slug                 |
| `PATCH`, `DELETE /api/admin/lessons/:id`     | admin   | changes some fields, or removes the lesson                                  |
| `GET`, `POST /api/admin/patterns`            | admin   | all patterns; the slug comes from the name                                  |
| `PATCH`, `DELETE /api/admin/patterns/:id`    | admin   | replaces the pattern's fields; the slug stays the same                      |

`POST` and `PATCH` accept `Content-Type: application/json`. Every mutation, including DELETE and the public `/api/solve`, requires an `Origin` header matching `BETTER_AUTH_URL`; browsers send it for same-origin fetches, command-line clients must set it. Results come in `data`. IDs are UUIDs and timestamps are ISO strings.

Errors use `{ "error": { "code": "...", "message": "..." } }`, with field `details` for validation errors and impossible cubes. Statuses are 400 for malformed JSON, 401 for missing sessions, 403 for rejected origins or roles, 404 for missing or unowned records, 409 for a used slug, 415 for unsupported content types, 422 for invalid input, 503 when too many cubes are already waiting for the same solver thread, and 500 for unexpected failures. Missing and unowned records have identical responses. Database exceptions and private values are not returned. Responses use `Cache-Control: private, no-store`.

## Role-based access

Ownership answers "is this row mine?". Roles answer "may this account do more than that?". Here, the `admin` role manages lessons and patterns.

```text
src/lib/permissions.ts   statement (resources → actions) and roles built from it
src/lib/auth.ts          admin({ ac, roles, defaultRole, adminRoles })
src/lib/auth-client.ts   adminClient({ ac, roles }) for UI-only checks
src/lib/session.ts       requirePermission / hasPermission for pages
src/lib/api.ts           withApiPermission for API routes
```

A statement lists every resource and the actions it allows. A role is a subset:

```ts
export const statement = {
  ...defaultStatements, // Better Auth's own user and session management
  lessons: ["manage"],
  patterns: ["manage"],
} as const;

export const ac = createAccessControl(statement);

export const roles = {
  user: ac.newRole({ lessons: [], patterns: [] }),
  admin: ac.newRole({
    ...adminAc.statements,
    lessons: ["manage"],
    patterns: ["manage"],
  }),
};
```

Roles live in `user.role` as a string; a comma-separated list such as `admin,support` grants the union. Signup cannot set it — the column is `input: false` — so an account can never promote itself. Every new account gets `defaultRole`.

Grant a role to an existing account:

```sh
npm run role:set -- someone@example.com admin
```

Guard the server, in both places:

```ts
// API route: 401 without a session, 403 without the permission.
export function GET(request: Request) {
  return withApiPermission(request, { lessons: ["manage"] }, async () =>
    Response.json({ data: await listAllLessons() }),
  );
}

// Page or Server Action: renders not-found, so the route stays invisible.
const { user } = await requirePermission({ lessons: ["manage"] });
```

Both helpers read the stored role, so revoking a role takes effect on the next request rather than when the session expires. Hiding a link with `hasPermission` or the client's `authClient.admin.checkRolePermission` is presentation only; it never replaces the server check.

Service functions that need a role are grouped under a comment that says so. They are only safe behind a permission check.

The admin plugin also adds `banned`, `banReason`, `banExpires`, and `session.impersonatedBy`, plus its own `/api/auth/admin/*` endpoints for user management. Those are guarded by the `user` and `session` actions in `defaultStatements`, which only `admin` holds here.

## Extend it

1. Create a table file under `src/db/schema/` and export it from `index.ts`. Leave existing auth table names and fields unchanged.
2. Define strict input schemas under `src/validators/`.
3. Add a server-only `*.service.ts` under `src/services/` with all domain queries. Require the authenticated user ID for user-owned operations.
4. Add thin API route handlers using `withApiSession`, or `withApiPermission` when the endpoint reaches past the caller's own rows, then call them from the frontend.
5. Generate a new migration with `npm run db:generate`, inspect it, and apply with `npm run db:migrate`. Keep SQL and metadata together; do not edit applied migrations.
6. Run `npm run check`, `npm run build`, and `npm run test:e2e`. Add tests for CRUD, rejected input, anonymous access, and cross-account isolation like `e2e/api.spec.ts`. Tests use their own disposable PostgreSQL server.
