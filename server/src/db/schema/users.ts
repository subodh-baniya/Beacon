import {
  boolean,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: uuid("id")
      .primaryKey()
      .defaultRandom().unique(),

    username: varchar("username", { length: 50 }),

    email: varchar("email", { length: 255 })
      .notNull(),

    passwordHash: text("password_hash"),

    emailVerified: boolean("email_verified")
      .notNull()
      .default(false),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("users_email_unique").on(table.email),
  ],
);

export const oauthAccounts = pgTable(
  "oauth_accounts",
  {
    id: uuid("id")
      .defaultRandom().primaryKey().unique(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),

    provider: varchar("provider", { length: 50 })
      .notNull(),

    providerAccountId: varchar("provider_account_id")
      .notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("oauth_accounts_provider_account_id_key").on(
      table.provider,
      table.providerAccountId,
    ),
  ],
);


