import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import type { Permissions } from "@/lib/permissions";

export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

// Use at the data boundary too: a layout alone doesn't protect actions or APIs.
export async function requireSession(returnTo?: string) {
  const session = await getSession();
  if (!session)
    redirect(
      returnTo ? `/masuk?kembali=${encodeURIComponent(returnTo)}` : "/masuk",
    );
  return session;
}

// Reads the stored role, so a revoked role takes effect on the next request
// instead of when the session expires.
export async function hasPermission(userId: string, permissions: Permissions) {
  const { success } = await auth.api.userHasPermission({
    body: { userId, permissions },
  });
  return success;
}

// Page and Server Action guard. Renders not-found rather than a "forbidden"
// screen so a signed-in user cannot map out the routes they lack access to.
export async function requirePermission(
  permissions: Permissions,
  returnTo?: string,
) {
  const session = await requireSession(returnTo);
  if (!(await hasPermission(session.user.id, permissions))) notFound();
  return session;
}
