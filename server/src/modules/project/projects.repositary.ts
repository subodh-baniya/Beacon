import db from "../../config/db.connect.js";
import { projectMembers, projects } from "../../db/schema/projects.schema.js";
import { and, desc, eq, sql } from "drizzle-orm";
import { users } from "../../db/schema/users.js";
import { projectGoogleConnections } from "../../db/schema/google-integration.schema.js";

export const createProject =  (project: any) => {
    return db.transaction(async (tx) => {
        const newProject = await tx.insert(projects).values({
            name: project.name,
            description: project.description,
            ownerId: project.ownerId,
        }).returning();

        if(!newProject[0]) {
            throw new Error('Failed to create project');
        }

        const newProjectMember = await tx.insert(projectMembers).values({
            projectId: newProject[0].id,
            memberUserId: project.ownerId,
            role: 'owner',
        }).returning();

        if(!newProjectMember[0]) {
            throw new Error('Failed to add owner as a member of the project');
        }

        return newProject[0];
    });
    
}

export const getProjectById =  (id: string) => {
    return db.select().from(projects).innerJoin(projectMembers, eq(projects.ownerId, projectMembers.memberUserId)).where(eq(projects.id, id));
}

export const updateProject =  (project: any, ownerId: string) => {
    return db.update(projects).set({
        name: project.name,
        description: project.description,
    }).where(and(eq(projects.id, project.id), eq(projects.ownerId, ownerId))).returning();
}

export const deleteProject = (id: string,ownerId: string) => {
    return db.delete(projects).where(and(eq(projects.id, id), eq(projects.ownerId, ownerId))).returning();
}

export const getProjectsByOwnerId =  (ownerId: string) => {
    return db.select().from(projects).where(eq(projects.ownerId, ownerId));
}

export const addMemberToProject =  (tx:any,projectMember: any) => {
    return tx.insert(projectMembers).values({
        projectId: projectMember.projectId,
        memberUserId: projectMember.memberUserId,
        role: projectMember.role,
    }).returning();
}

export const getProjectMembers = (projectId: string) => {
    return db.select().from(projectMembers).where(eq(projectMembers.projectId, projectId));
}

export const removeMemberFromProject = (projectId: string, memberUserId: string) => {
    return db.delete(projectMembers).where(and(
        eq(projectMembers.projectId, projectId),
        eq(projectMembers.memberUserId, memberUserId),
    )).returning();
}

export const updateMemberRole = (
    projectId: string,
    memberUserId: string,
    newRole: "owner" | "member" | "supervisor",
) => {
    return db.update(projectMembers).set({
        role: newRole,
    }).where(and(
        eq(projectMembers.projectId, projectId),
        eq(projectMembers.memberUserId, memberUserId),
    )).returning();
}



export const getProjectsForMember = (userId: string) => {
    return db.select({
        id: projects.id,
        name: projects.name,
        description: projects.description,
        ownerId: projects.ownerId,
        ownerName: users.username,
        ownerEmail: users.email,
        createdAt: projects.createdAt,
        role: projectMembers.role,
        memberCount: sql<number>`(select count(*)::int from project_members where project_id = ${projects.id})`,
    })
    .from(projects)
    .innerJoin(projectMembers, and(
        eq(projectMembers.projectId, projects.id),
        eq(projectMembers.memberUserId, userId),
    ))
    .innerJoin(users, eq(users.id, projects.ownerId))
    .orderBy(desc(projects.createdAt));
};


export const getProjectMembersWithUsers = (projectId: string) => {
    return db.select({
        projectId: projectMembers.projectId,
        memberUserId: projectMembers.memberUserId,
        role: projectMembers.role,
        name: users.username,
        email: users.email,
        joinedAt: projectMembers.joinedAt,
    })
    .from(projectMembers)
    .innerJoin(users, eq(users.id, projectMembers.memberUserId))
    .where(eq(projectMembers.projectId, projectId));
};


export const getProjectOverviewForMember = (projectId: string, userId: string) => {
    return db.select({
        id: projects.id,
        name: projects.name,
        description: projects.description,
        ownerId: projects.ownerId,
        ownerName: users.username,
        ownerEmail: users.email,
        createdAt: projects.createdAt,
        currentUserRole: projectMembers.role,
        memberCount: sql<number>`(select count(*)::int from project_members where project_id = ${projects.id})`,
        integrationCount: sql<number>`(select count(*)::int from project_google_connections where project_id = ${projects.id} and status = 'connected')`,
    }).from(projects)
        .innerJoin(projectMembers, and(
            eq(projectMembers.projectId, projects.id),
            eq(projectMembers.memberUserId, userId),
        ))
        .innerJoin(users, eq(users.id, projects.ownerId))
        .where(eq(projects.id, projectId));
};
