import {
    pgTable,
    uuid,
    varchar,
    text,
    timestamp,
    pgEnum,
    uniqueIndex,
} from "drizzle-orm/pg-core";

import { projects,userRoles } from "./projects.schema.js";
import { users } from "./users.js";


export const invitationStatus = pgEnum("invitation_status", [
    "pending",
    "accepted",
    "revoked",
]);

export const projectInvitations = pgTable(
    "project_invitations",
    {
        id: uuid("id").defaultRandom().primaryKey(),

        projectId: uuid("project_id")
            .notNull()
            .references(() => projects.id, { onDelete: "cascade" }),

        email: varchar("email", { length: 255 })
            .notNull(),

        role: userRoles("role")
            .notNull(),

        tokenHash: text("token_hash")
            .notNull()
            .unique(),

        invitedBy: uuid("invited_by")
            .notNull()
            .references(() => users.id),

        status: invitationStatus("status")
            .notNull()
            .default("pending"),

        expiresAt: timestamp("expires_at", {
            withTimezone: true,
        }).notNull(),

        acceptedAt: timestamp("accepted_at", {
            withTimezone: true,
        }),

        createdAt: timestamp("created_at", {
            withTimezone: true,
        }).notNull().defaultNow(),
    },
    (table) => [
        uniqueIndex("project_invitation_pending_unique")
            .on(table.projectId, table.email, table.status),
    ],
);