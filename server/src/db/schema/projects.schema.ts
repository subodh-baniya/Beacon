import {
    pgTable,
    pgEnum,
    text,
    timestamp,
    uuid,
    varchar,
    primaryKey,
} from "drizzle-orm/pg-core";

import { users } from "./users.js";

export const userRoles = pgEnum("user_roles", [
    "owner",
    "member",
    "supervisor",
]);

export const projects = pgTable("projects", {
    id: uuid("id")
        .primaryKey()
        .defaultRandom(),

    name: varchar("name", { length: 100 })
        .notNull(),

    description: text("description"),

    ownerId: uuid("owner_id")
        .notNull()
        .references(() => users.id),

    createdAt: timestamp("created_at", { withTimezone: true })
        .defaultNow(),
});

export const projectMembers = pgTable(
    "project_members",
    {
        projectId: uuid("project_id")
            .notNull()
            .references(() => projects.id, {
                onDelete: "cascade",
            }),

        memberUserId: uuid("member_user_id")
            .notNull()
            .references(() => users.id, {
                onDelete: "cascade",
            }),

        role: userRoles("role")
            .notNull()
            .default("member"),

        joinedAt: timestamp("joined_at", { withTimezone: true })
            .defaultNow(),
    },
    (table) => [
        primaryKey({
            columns: [table.projectId, table.memberUserId],
        }),
    ],
);