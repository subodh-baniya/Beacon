import  db  from '../../config/db.connect.js';
import { projectInvitations} from '../../db/schema/invitation.schema.js';
import { projects } from '../../db/schema/projects.schema.js';
import { users } from '../../db/schema/users.js';
import { eq ,and,gt} from 'drizzle-orm';

export const createInvitation = async (invitation: any) => {
    const result = await db.insert(projectInvitations)
        .values(invitation)
        .returning();
    const createdInvitation = result[0];
    if (!createdInvitation) {
        throw new Error("Failed to create invitation");
    }

    const project = await db.select({ name: projects.name })
        .from(projects)
        .where(eq(projects.id, createdInvitation.projectId));
    if (!project[0]) {
        throw new Error("Project not found for invitation");
    }

    return [{ ...createdInvitation, projectName: project[0].name }];
};

export const getInvitationByTokenHash = async (tokenHash: string) => {
    const result = await db.select().from(projectInvitations).where(eq(projectInvitations.tokenHash, tokenHash));
    return result[0];
}

export const updateInvitationStatus = async (invitationId: string,tokenHash: string, status: "pending" | "accepted" | "revoked") => {
    const result = await db.update(projectInvitations)
        .set({ status })
        .where(and(
            eq(projectInvitations.id, invitationId),
            eq(projectInvitations.tokenHash, tokenHash),
            eq(projectInvitations.status, "pending")
        ))
        .returning();
    return result[0];
};

export const getInvitationById = async (id: string) => {
    const result = await db.select().from(projectInvitations).where(eq(projectInvitations.id, id));
    return result[0];
}

export const getPendingInvitation = async (
    projectId: string,
    email: string
) => {
    return db.select()
        .from(projectInvitations)
        .where(
            and(
                eq(projectInvitations.projectId, projectId),
                eq(projectInvitations.email, email),
                eq(projectInvitations.status, "pending"),
                gt(projectInvitations.expiresAt, new Date())
            )
        );
};

export const deleteInvitationById = async (id: string) => {
    return db.delete(projectInvitations)
        .where(eq(projectInvitations.id, id))
        .returning();
};

export const getInvitationsByProjectId = async (projectId: string) => {
    return db.select()
        .from(projectInvitations)
        .where(eq(projectInvitations.projectId, projectId));
};

export const acceptInvitation = async (tx:any,tokenHash: string,invitationId: string,) => {
    const result = await tx.update(projectInvitations)
        .set({ status: "accepted",
                acceptedAt: new Date()
         })
        .where(and(
            eq(projectInvitations.id, invitationId),
            eq(projectInvitations.tokenHash, tokenHash),
            eq(projectInvitations.status, "pending"),
            gt(projectInvitations.expiresAt, new Date())
        ))
        .returning();
    const acceptedInvitation = result[0];
    if (!acceptedInvitation) {
        return acceptedInvitation;
    }

    const project = await tx.select({ name: projects.name })
        .from(projects)
        .where(eq(projects.id, acceptedInvitation.projectId));
    if (!project[0]) {
        throw new Error("Project not found for invitation");
    }

    return { ...acceptedInvitation, projectName: project[0].name };
}

export const updateInvitationtokenhash = async (id: string, tokenhash: any) => {
    const result = await db.update(projectInvitations)
        .set({ tokenHash:tokenhash })
        .where(eq(projectInvitations.id, id))
        .returning();
    return result[0];
};


export const getInvitationsForEmail = async (email: string) => {
    return db.select({
        id: projectInvitations.id,
        projectId: projectInvitations.projectId,
        projectName: projects.name,
        email: projectInvitations.email,
        role: projectInvitations.role,
        invitedBy: projectInvitations.invitedBy,
        inviterName: users.username,
        status: projectInvitations.status,
        expiresAt: projectInvitations.expiresAt,
        acceptedAt: projectInvitations.acceptedAt,
        createdAt: projectInvitations.createdAt,
    }).from(projectInvitations)
        .innerJoin(projects, eq(projects.id, projectInvitations.projectId))
        .leftJoin(users, eq(users.id, projectInvitations.invitedBy))
        .where(eq(projectInvitations.email, email));
};

