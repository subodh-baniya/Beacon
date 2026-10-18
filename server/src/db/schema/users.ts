import {
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    username: varchar("username").notNull(),
    age: integer("age"),
    email: varchar("email").notNull(),
    password: text("password"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [unique("users_email_unique").on(table.email)],
);

export const oauthAccount = pgTable(
  "oauth_accounts",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
  },
  (table) => [
    unique("oauth_accounts_provider_account_id_key").on(
      table.provider,
      table.providerAccountId,
    ),
  ],
);
