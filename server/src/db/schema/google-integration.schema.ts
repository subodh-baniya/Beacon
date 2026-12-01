import { sql } from "drizzle-orm";
import {
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { projects } from "./projects.schema.js";
import { users } from "./users.js";

export const googleConnectionStatus = pgEnum("google_connection_status", [
  "connected",
  "reconnect_required",
  "disconnected",
]);

export const googleResourceType = pgEnum("google_resource_type", [
  "drive_folder",
  "gmail_label",
  "calendar",
]);

export const purposeForIntegration = pgEnum("purpose_type", [
  "drive",
  "email",
  "calendar",
  "all",
]);

export const projectGoogleConnections = pgTable("project_google_connections", {
  id:uuid("id")
  .primaryKey().notNull().defaultRandom(),

  projectId: uuid("project_id")
    .references(() => projects.id, { onDelete: "cascade" }).notNull(),

  connectedBy: uuid("connected_by")
    .references(() => users.id, { onDelete: "set null" }),

  googleAccountId: text("google_account_id").notNull(),
  googleEmail: text("google_email"),
  accessToken: text("access_token"),
  encryptedRefreshToken: text("refresh_token").notNull(),
  tokenExpiry: timestamp("token_expiry", { withTimezone: true }),
  scopes: text("scopes")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),

  status: googleConnectionStatus("status").notNull().default("connected"),
  
  purpose: purposeForIntegration("purpose")
  .array()
  .notNull()
  .default(sql`ARRAY['all']::purpose_type[]`),
    
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),  
},
  (table) => [
    unique("project_google_connection_unique").on(
      table.projectId,
      table.googleAccountId,
    ),
  ],
  );

export const projectGoogleResources = pgTable(
  "project_google_resources",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),

    googleConnectionId: uuid("google_connection_id")
      .notNull()
      .references(() => projectGoogleConnections.id, {
        onDelete: "cascade",
      }),

    resourceType: googleResourceType("resource_type").notNull(),

    providerResourceId: text("provider_resource_id").notNull(),

    resourceName: text("resource_name"),

    addedBy: uuid("added_by").references(() => users.id, {
      onDelete: "set null",
    }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("project_google_resource_unique").on(
      table.projectId,
      table.resourceType,
      table.providerResourceId,
    ),
  ],
);

export const googleOAuthStates = pgTable("google_oauth_states", {
  state: varchar("state", { length: 128 }).primaryKey(),

  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),

  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),

  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});


