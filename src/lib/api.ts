import "server-only";
import { ZodError, type core } from "zod";
import { lessonProblemText } from "@/i18n/cube-text";
import { getText } from "@/i18n/server";
import { fill, type Messages } from "@/i18n/text";
import { auth } from "@/lib/auth";
import { env } from "@/lib/env";
import type { LessonProblem } from "@/lib/lesson-content";
import type { Permissions } from "@/lib/permissions";

type Detail = { field: string; message: string };

/** The message for each code is in `error` in src/i18n/messages. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: keyof Messages["error"],
    public details?: Detail[],
  ) {
    super(code);
  }
}

/** Why a value was refused, in the reader's language. */
function explain(m: Messages, issue: core.$ZodIssue): string {
  const reasons: Record<string, string> = m.invalid;
  const fields: Record<string, string> = m.field;
  const field = String(issue.path[0] ?? "");
  const { move, problem } = ("params" in issue ? (issue.params ?? {}) : {}) as {
    move?: string;
    problem?: LessonProblem;
  };
  return fill(reasons[issue.message] ?? m.invalid.data, {
    field: fields[field] ?? field,
    n: String(
      ("maximum" in issue && issue.maximum) ||
        ("minimum" in issue && issue.minimum) ||
        "",
    ),
    ...(move && { move }),
    ...(problem && {
      line: problem.line,
      problem: lessonProblemText(m, problem),
    }),
  });
}

/** The answer for a request that failed. */
async function failure(error: ApiError | ZodError | null) {
  const { m } = await getText();
  const code =
    error instanceof ApiError
      ? error.code
      : error
        ? "VALIDATION_ERROR"
        : "INTERNAL_ERROR";
  const details =
    error instanceof ZodError
      ? error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: explain(m, issue),
        }))
      : error?.details;
  return Response.json(
    { error: { code, message: m.error[code], details } },
    { status: error instanceof ApiError ? error.status : error ? 422 : 500 },
  );
}

type Session = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;

// Shared HTTP concerns only. Domain rules and Drizzle queries live in services.
// For endpoints that guests may use too; `session` is null for them.
export async function withApi(
  request: Request,
  handler: (session: Session | null) => Promise<Response>,
) {
  let response: Response;
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
      query: { disableCookieCache: true },
    });
    // Better Auth protects its own endpoints. Custom cookie-authenticated mutations need this check too.
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      if (
        request.headers.get("origin") !== new URL(env.BETTER_AUTH_URL).origin ||
        request.headers.get("sec-fetch-site") === "cross-site"
      )
        throw new ApiError(403, "FORBIDDEN_ORIGIN");
    }
    response = await handler(session);
  } catch (error) {
    const expected = error instanceof ApiError || error instanceof ZodError;
    // Do not return database errors, connection strings, or private values to clients.
    if (!expected)
      console.error(
        "Unexpected API failure:",
        error instanceof Error ? error.name : "UnknownError",
      );
    response = await failure(expected ? error : null);
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

// For endpoints that need an account.
export function withApiSession(
  request: Request,
  handler: (session: Session) => Promise<Response>,
) {
  return withApi(request, (session) => {
    if (!session) throw new ApiError(401, "UNAUTHORIZED");
    return handler(session);
  });
}

// Same contract as withApiSession, plus a role check before the handler runs.
// Endpoints that reach across accounts must use this, not a UI-only check.
export function withApiPermission(
  request: Request,
  permissions: Permissions,
  handler: (session: Session) => Promise<Response>,
) {
  return withApiSession(request, async (session) => {
    const { success } = await auth.api.userHasPermission({
      body: { userId: session.user.id, permissions },
    });
    if (!success) throw new ApiError(403, "FORBIDDEN");
    return handler(session);
  });
}

export async function readJson(request: Request): Promise<unknown> {
  const contentType = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (contentType !== "application/json")
    throw new ApiError(415, "INVALID_JSON");
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, "INVALID_JSON");
  }
}
