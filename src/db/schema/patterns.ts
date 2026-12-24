import {
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { CATEGORIES, DIFFICULTIES } from "../../lib/types";
import { user } from "./user";

export const patterns = pgTable("patterns", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: text("name").notNull(),
  category: varchar("category", { length: 16, enum: CATEGORIES }).notNull(),
  /** Such as 3x3. */
  cubeSize: varchar("cube_size", { length: 3 }).notNull(),
  difficulty: varchar("difficulty", {
    length: 16,
    enum: DIFFICULTIES,
  }).notNull(),
  description: text("description").notNull(),
  algorithm: text("algorithm").notNull(),
  /** Stickers of a solved cube after the algorithm. */
  previewState: text("preview_state").notNull(),
  orderIndex: integer("order_index").notNull(),
  createdBy: text("created_by").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
