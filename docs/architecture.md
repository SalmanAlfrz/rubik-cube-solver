# Architecture

One app, one package, one PostgreSQL database. A monorepo or shared package layer is unnecessary for the base; derivatives begin as independent copies.

```text
src/
  app/
    page.tsx                    home, with a cube that solves itself
    isi-warna, scan, solusi/    enter colors, scan with the camera, follow the solution
    belajar, pola, timer/       academy, pattern library, speed timer
    riwayat, masuk, daftar/     saved solutions and times, accounts
    kelola/                     lesson and pattern management for admins
    api/                        thin HTTP handlers; see backend.md
  components/
    cube/                       3D cube (React Three Fiber), 2D cube, move tiles
    ui/                         shadcn/ui source, owned by this project
    solver, lessons, patterns, timer, history, manage, account/
  i18n/                         languages: messages/ for the pages, content/ for the lessons
  lib/
    cube/                       cube states, moves, scrambles, validity check
    lesson-content.ts           reads lesson text with its demo blocks
    scan.ts                     finds a cube side in the camera picture and reads its colors
    scan-cube.ts                follows the cube: which side was seen, which way to turn next
    api.ts, session.ts          sessions, permissions, origin, JSON errors
    permissions.ts              roles and what they may do
  solver/                       one module per cube size, no web or database code
    index.ts                    picks the module and checks every answer
    worker.ts                   runs it on its own threads
  services/                     application rules and all database queries
  validators/                   strict request validation and input types
  db/
    schema/                     one file per table, exported from index.ts
    seed/                       starting lessons and patterns
  instrumentation.ts            starts the solver threads with the server
drizzle/                        SQL migrations and migration metadata
scripts/                        setup, diagnosis, migrations, seeding
prototype/                      the static HTML prototype the pages came from
.agents/skills/                 workflows for coding assistants
```

## The solver

A cube state is a string of colors: the sides U, R, F, D, L, B, each from top left to bottom right. `checkCube` in `src/lib/cube/check.ts` explains why a state is impossible; the browser uses it for quick feedback and the server uses the same function for the real decision.

| Size       | Method                                                                  | Usual length    |
| ---------- | ----------------------------------------------------------------------- | --------------- |
| 2x2        | A table with the distance of every state, so the way is always shortest | at most 11      |
| 3x3        | Kociemba's two-phase algorithm from three directions and the inverse    | 18 or 19        |
| 3x3 with M | The same search, which may also turn the layer between left and right   | about 18        |
| 4x4        | Centers, then edge pairs, then as a 3x3                                 | about 55 to 65  |
| 5x5        | The same, with one more kind of center piece                            | about 85 to 100 |

The 3x3 search finds an answer of about 20 moves within a tenth of a second and then spends the rest of its time, two seconds, on shorter ones. `two-phase-tables.ts` holds what keeps it out of dead ends: the exact distance to the end of phase 1 for 2.2 billion states, in 35 MB per method thanks to the symmetry of the cube. When more than two cubes wait in line, each one gets less time.

Visitors choose the method on the solution page, and `POST /api/solve` takes it as `method`: `normal` or `m-slice`. M counts as one move. It carries the centers along, so a solution with M may end with another color on top.

The tables take a few seconds to build. `src/instrumentation.ts` starts two threads with the server: one for 2x2 and 3x3, and one for the bigger cubes, so a slow 5x5 never holds up a 3x3. On Vercel they start when someone opens the page for filling in colors instead ([deployment.md](deployment.md)). To add a size, write a module with `prepare` and `solve` and add it to `ENGINES` in `src/solver/index.ts`.

A move such as F only means something when everyone holds the cube the same way, so solutions always count from green in front and white on top. The last side someone scans is another one. The solution page therefore waits, with labels on those two centers (`HoldTag`), until the visitor asks for a move. Even sizes have no fixed centers and get words only.

## The camera

The scanner looks at the picture ten times a second, in the browser; no picture leaves the device. `readView` accepts a side only when it sees nine even patches with gaps between them, so a wall or a hand is never kept. A side that stays still for 0.6 seconds is kept by itself, and `guidance` picks the turn for the next one: five quarter turns show all six sides.

A hand shakes, so what the camera sees changes all the time. The instruction does not follow that: it changes only when a side is kept. The dots on the stickers show the rest.

People do not always turn the way they are told. `scanReducer` therefore keeps track of how likely each way of holding the cube is. When two turns in a row bring nothing new, it stops guessing and goes all round with five turns that work however the cube is held.

Red and orange are the hardest to tell apart. `colorsInLight` knows how the colors look on stickers and on two kinds of colored plastic, and `distance` counts hue more than brightness, because shadows and reflections change the hue least. `readCube` gives every color exactly nine stickers and prefers a cube that can exist, which corrects most misread stickers. Visitors can still change colors on the next page.

Reading always uses the picture as the camera sees it. The mirror only changes what is shown, so `camera-scan.tsx` swaps left and right for the dots, the arrow and the text together. `tests/scan.test.mjs` draws cubes in different light, with and without stickers, and scans them.

## Languages

`src/i18n/messages/id.ts` holds every text of the pages and is the source for the other languages; TypeScript reports a missing or extra text. `src/i18n/content/` translates the starting lessons and patterns, in the order of `sourceTexts()`. A text an admin wrote or changed has no translation and appears as written. Server code reads texts with `getText()`, client components with `useText()`.

The menu stores the choice in the `bahasa` cookie. Without it the app follows the browser, and Indonesian wins as soon as the browser lists it. Addresses are the same in every language. Arabic turns the page around (`dir="rtl"`), so use logical CSS such as `margin-inline-start`; the cube, the moves and the player stay left to right.

To add a language: add it to `LOCALES` in `locales.ts`, write `messages/<code>.ts` and `content/<code>.ts`, and list both in the `index.ts` next to them. `tests/i18n.test.mjs` checks values, plural forms and color letters. When you change an Indonesian text, change the other languages with it.

## Request flow

The browser form calls Better Auth through `/api/auth`. Better Auth validates credentials, hashes passwords, writes through Drizzle, and manages session cookies. The browser then returns to the page the visitor came from. Signout revokes the session through the same library.

`getSession()` is React-request-cached, not persistently cached between users. `requireSession()` redirects anonymous visitors to `/masuk`. The base does not implement a second token system, middleware cookie-only authorization, or a custom password hasher.

Authentication at a layout is a UI gate. New actions and APIs must authenticate independently and filter user-owned rows by `session.user.id`. Return 401 from APIs for missing sessions; do not redirect an API client to an HTML signin page. Return a not-found result for a row the user does not own.

Application requests follow **API route → session/validation → service → Drizzle**. The [backend guide](backend.md) defines the HTTP contract. Services receive a verified user ID and enforce ownership in their queries. The API layer owns request parsing, responses, mutation origin checks, and JSON errors. Database queries stay out of routes and components.

## Data and configuration

`.env.local` is ignored by Git. DATABASE_URL configures runtime PostgreSQL. MIGRATION_DATABASE_URL optionally supplies a direct connection for migrations. Process environment takes priority, followed by Next.js environment-file precedence. Setup appends only missing settings; external connections are preserved.

The application uses a node-postgres pool with five connections per process, timeouts, and an idle-error handler. Development hot reloads reuse the pool. Drizzle's pgTable schema uses PostgreSQL boolean and timestamptz types. Queries are asynchronous. Better Auth uses the pg adapter provider; the cookie prefix includes starter identity to coexist with other local apps.

With no supplied URL, setup creates random private credentials and a unique Compose project name, starts PostgreSQL 17 on an available loopback port, and waits for its healthcheck. A named Docker volume retains records across restarts. For a hosted database, setup skips Docker. Test commands always provision their own disposable PostgreSQL server with a random port; neither DATABASE_URL nor MIGRATION_DATABASE_URL from the app is used by tests.

Schema updates use `db:generate` then `db:migrate`. SQL and metadata must travel together. Startup does not run `db:push`, erase tables, or seed an account. Auth tables and migrations are part of the base's public maintenance contract.

## UI and future features

Server Components are the default. Client components are small interactive boundaries. Tailwind v4 tokens live in `globals.css`; shadcn components are normal editable source files. Motion respects reduced-motion preferences. System fonts avoid a build-time dependency on a font CDN.

The base's welcome and blank app pages are replaceable. Reuse auth, setup, database, and UI when adding dashboard or chatbot features. Do not put feature conditionals throughout the base: create a derivative and implement that app directly.

## Dependency compatibility

TypeScript 5.9 and ESLint 9 are pinned to the versions accepted by the Next.js lint plugins. shadcn/ui's current CLI uses the `cn` utility package; `src/lib/utils.ts` exposes that same helper to application code. The `@esbuild-kit/core-utils` override updates Drizzle Kit's legacy nested esbuild dependency to the patched 0.25.12 release. Verify migration generation and setup whenever changing that override.
