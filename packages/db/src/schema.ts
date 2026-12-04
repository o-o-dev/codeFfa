import { relations, sql } from "drizzle-orm";
import {
  index,
  pgTableCreator,
  primaryKey,
  pgEnum,
  check,
  unique,
} from "drizzle-orm/pg-core";
import { type AdapterAccount } from "next-auth/adapters";

/**
 * This is an example of how to use the multi-project schema feature of Drizzle ORM. Use the same
 * database instance for multiple projects.
 *
 * @see https://orm.drizzle.team/docs/goodies#multi-project-schema
 */
export const createTable = pgTableCreator((name) => `chaos_${name}`);

export const difficultyEnum = pgEnum("chaos_difficulty", [
  "easy",
  "medium",
  "hard",
  "expert",
  "good_luck",
]);

export const modeEnum = pgEnum("chaos_mode", ["chaos", "team"]);

export const statusEnum = pgEnum("chaos_room_status", [
  "lobby",
  "playing",
  "results",
  "closed",
]);

export const roleEnum = pgEnum("chaos_room_role", ["player", "spectator"]);

export const users = createTable("user", (d) => ({
  id: d
    .varchar({ length: 255 })
    .notNull()
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: d.varchar({ length: 255 }),
  email: d.varchar({ length: 255 }).notNull(),
  emailVerified: d
    .timestamp({
      mode: "date",
      withTimezone: true,
    })
    .$defaultFn(() => /* @__PURE__ */ new Date()),
  image: d.varchar({ length: 255 }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
}));

export const accounts = createTable(
  "account",
  (d) => ({
    userId: d
      .varchar({ length: 255 })
      .notNull()
      .references(() => users.id),
    type: d.varchar({ length: 255 }).$type<AdapterAccount["type"]>().notNull(),
    provider: d.varchar({ length: 255 }).notNull(),
    providerAccountId: d.varchar({ length: 255 }).notNull(),
    refresh_token: d.text(),
    refresh_token_expires_in: d.integer(),
    access_token: d.text(),
    expires_at: d.integer(),
    token_type: d.varchar({ length: 255 }),
    scope: d.varchar({ length: 255 }),
    id_token: d.text(),
    session_state: d.varchar({ length: 255 }),
  }),
  (t) => [
    primaryKey({ columns: [t.provider, t.providerAccountId] }),
    index("account_user_id_idx").on(t.userId),
  ],
);

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const sessions = createTable(
  "session",
  (d) => ({
    sessionToken: d.varchar({ length: 255 }).notNull().primaryKey(),
    userId: d
      .varchar({ length: 255 })
      .notNull()
      .references(() => users.id),
    expires: d.timestamp({ mode: "date", withTimezone: true }).notNull(),
  }),
  (t) => [index("t_user_id_idx").on(t.userId)],
);

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const verificationTokens = createTable(
  "verification_token",
  (d) => ({
    identifier: d.varchar({ length: 255 }).notNull(),
    token: d.varchar({ length: 255 }).notNull(),
    expires: d.timestamp({ mode: "date", withTimezone: true }).notNull(),
  }),
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

export const players = createTable("player", (d) => ({
  id: d.uuid().primaryKey(),
  userId: d
    .varchar({ length: 255 })
    .unique()
    .references(() => users.id, { onDelete: "set null" }),
  displayName: d.varchar({ length: 50 }).notNull(),
  createdAt: d
    .timestamp({ mode: "date", withTimezone: true, precision: 6 })
    .defaultNow()
    .notNull(),
}));

type TestCase = {
  args: unknown[];
  expected: unknown;
};

type CompareMode =
  | { mode: "exact" }
  | { mode: "unordered" }
  | { mode: "float_tol"; tol?: number };

export type ProblemTests = {
  compare: CompareMode;
  visible: TestCase[];
  hidden: TestCase[];
};

export const problems = createTable(
  "problem",
  (d) => ({
    id: d.integer().primaryKey().generatedAlwaysAsIdentity(),
    slug: d.varchar({ length: 255 }).unique().notNull(),
    title: d.varchar({ length: 255 }).notNull(),
    promptMd: d.text().notNull(),
    difficulty: difficultyEnum().notNull(),
    starterCode: d.text().notNull(),
    entryFunction: d.text().notNull(),
    tests: d.jsonb().$type<ProblemTests>().notNull(),
    timeLimitMs: d.integer().default(2000).notNull(),
    isPublic: d.boolean().default(true).notNull(),
  }),
  (t) => [
    check(
      "problem_time_limit_range",
      sql`${t.timeLimitMs} BETWEEN 100 and 5000`,
    ),
  ],
);

export type RoomSettings = {
  durationSec: number;
  maxPlayers: number;
  visibility: "public" | "private";
  editCooldownMs: number;
  lineLocks: boolean;
  saboteur: boolean;
  runCooldownMs: number;
  governance: "anarchy" | "democracy";
};

export const rooms = createTable("room", (d) => ({
  id: d.uuid().primaryKey().defaultRandom(),
  code: d.varchar({ length: 6 }).unique().notNull(),
  mode: modeEnum().notNull(),
  status: statusEnum().default("lobby").notNull(),
  hostPlayerId: d
    .uuid()
    .references(() => players.id, { onDelete: "no action" })
    .notNull(),
  problemId: d
    .integer()
    .references(() => problems.id, { onDelete: "no action" }),
  settings: d.jsonb().$type<Partial<RoomSettings>>().default({}).notNull(),
  createdAt: d
    .timestamp({ mode: "date", withTimezone: true, precision: 6 })
    .defaultNow()
    .notNull(),
  closedAt: d.timestamp({ mode: "date", withTimezone: true, precision: 6 }),
}));

export const roomPlayers = createTable(
  "room_player",
  (d) => ({
    roomId: d
      .uuid()
      .references(() => rooms.id, { onDelete: "no action" })
      .notNull(),
    playerId: d
      .uuid()
      .references(() => players.id, { onDelete: "no action" })
      .notNull(),
    role: roleEnum().notNull(),
    color: d.varchar({ length: 7 }).notNull(),
    joinedAt: d
      .timestamp({ mode: "date", withTimezone: true, precision: 6 })
      .defaultNow()
      .notNull(),
    leftAt: d.timestamp({ mode: "date", withTimezone: true, precision: 6 }),
  }),
  (t) => [
    primaryKey({ columns: [t.roomId, t.playerId] }),
    unique("room_player_color").on(t.roomId, t.color),
  ],
);
