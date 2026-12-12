import { boolean, pgEnum, pgTable, text, timestamp, uuid, varchar, primaryKey } from "drizzle-orm/pg-core";
import { projects } from "./projects.schema.js";
import { users } from "./users.js";

export const githubConnectionStatus = pgEnum("github_connection_status", ["connected", "reconnect_required"]);

export const githubOAuthStates = pgTable("github_oauth_states", {
  state: varchar("state", { length: 128 }).primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  codeVerifier: text("code_verifier").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const projectGithubConnections = pgTable("project_github_connections", {
  projectId: uuid("project_id").primaryKey().references(() => projects.id, { onDelete: "cascade" }),
  connectedBy: uuid("connected_by").references(() => users.id, { onDelete: "set null" }),
  githubAccountId: text("github_account_id").notNull(),
  githubLogin: text("github_login").notNull(),
  githubName: text("github_name"),
  status: githubConnectionStatus("status").notNull().default("connected"),
  encryptedAccessToken: text("access_token").notNull(),
  encryptedRefreshToken: text("refresh_token").notNull(),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }).notNull(),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectGithubRepositories = pgTable("project_github_repositories", {
  projectId: uuid("project_id").notNull().references(() => projectGithubConnections.projectId, { onDelete: "cascade" }),
  repositoryId: text("repository_id").notNull(),
  fullName: text("full_name").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  htmlUrl: text("html_url").notNull(),
  isPrivate: boolean("is_private").notNull().default(false),
  defaultBranch: text("default_branch").notNull(),
  language: text("language"),
  selectedBy: uuid("selected_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  primaryKey({ columns: [table.projectId, table.repositoryId] }),
]);
