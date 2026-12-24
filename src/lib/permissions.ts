import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

// Every resource an action can target. `defaultStatements` covers Better Auth's
// own user and session management; add a key per resource your app owns.
// Everyone reaches their own data through the session, so a role only has to
// grant what goes beyond that: here, managing lessons and patterns. Add a
// resource here first, then give roles a subset below.
export const statement = {
  ...defaultStatements,
  lessons: ["manage"],
  patterns: ["manage"],
} as const;

export const ac = createAccessControl(statement);

// A role is a subset of the statement. Keep `user` deliberately empty: the
// signed-in default should be able to do nothing beyond its own records.
export const roles = {
  user: ac.newRole({ lessons: [], patterns: [] }),
  admin: ac.newRole({
    ...adminAc.statements,
    lessons: ["manage"],
    patterns: ["manage"],
  }),
} as const;

export type AppRole = keyof typeof roles;

// Roles live in the `user.role` column as a string. Better Auth reads a
// comma-separated list, so "admin,support" grants the union of both.
export const DEFAULT_ROLE = "user" satisfies AppRole;
export const ADMIN_ROLES = ["admin"] satisfies AppRole[];

// The shape accepted by permission checks, e.g. { lessons: ["manage"] }.
export type Permissions = Partial<{
  [Resource in keyof typeof statement]: (typeof statement)[Resource][number][];
}>;
