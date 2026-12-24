import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./user";

/** Attempts with the speed timer, always on a 3x3. */
export const solveTimes = pgTable(
  "solve_times",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    durationMs: integer("duration_ms").notNull(),
    scramble: text("scramble").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("solve_times_user_created_idx").on(
      table.userId,
      table.createdAt.desc(),
    ),
  ],
);
