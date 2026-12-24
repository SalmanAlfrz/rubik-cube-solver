import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { INPUT_MODES } from "../../lib/types";
import { user } from "./user";

export const solves = pgTable(
  "solves",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    /** Empty for a solution without an account. */
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    /** Such as 3x3. */
    cubeSize: varchar("cube_size", { length: 3 }).notNull(),
    inputMode: varchar("input_mode", {
      length: 16,
      enum: INPUT_MODES,
    }).notNull(),
    cubeState: text("cube_state").notNull(),
    /** Moves separated by spaces. */
    solutionMoves: text("solution_moves").notNull(),
    moveCount: integer("move_count").notNull(),
    solverVersion: varchar("solver_version", { length: 40 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("solves_user_created_idx").on(table.userId, table.createdAt.desc()),
  ],
);
