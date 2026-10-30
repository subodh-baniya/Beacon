import  db  from '../../config/db.connect.js';
import { projectInvitations} from '../../db/schema/invitation.schema.js';
import { eq ,and,gt} from 'drizzle-orm';

export const createInvitation = async (invitation: any) => {
    return db.insert(projectInvitations)
        .values(invitation)
        .returning();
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
            eq(projectInvitations.tokenHash, tokenHash)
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
    return result[0];
}

export const updateInvitationtokenhash = async (id: string, tokenhash: any) => {
    const result = await db.update(projectInvitations)
        .set({ tokenHash:tokenhash })
        .where(eq(projectInvitations.id, id))
        .returning();
    return result[0];
};

