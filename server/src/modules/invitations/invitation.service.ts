import db from "../../config/db.connect.js";
import { addMemberToProject } from "../project/projects.repositary.js";
import { projectMembers } from "../../db/schema/projects.schema.js";
import { eq, and } from "drizzle-orm";
import { acceptInvitation, createInvitation,deleteInvitationById,getInvitationById, getInvitationByTokenHash, getInvitationsByProjectId, getInvitationsForEmail, getPendingInvitation, updateInvitationStatus } from "./invitation.repositary.js";

export class InvitationServiceError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

export class Invitationservice{

    static async createInvitation(invitation: any) {
        const newInvitation = await createInvitation(invitation);
        if(!newInvitation[0]) {
            throw new InvitationServiceError(500, 'Failed to create invitation');
        }
        return newInvitation[0];
    }

    static async getInvitationByTokenHash(tokenHash: string) {
        const invitation = await getInvitationByTokenHash(tokenHash);
        if(!invitation) {
            throw new InvitationServiceError(404, 'Invitation not found');
        }
        return invitation;
    }
    static async getInvitationById(id: string) {
        const invitation = await getInvitationById(id);
        if(!invitation) {
            throw new InvitationServiceError(404, 'Invitation not found');
        }
        return invitation;
    }

    static async updateInvitationStatus(invitationId: string,tokenHash: string, status: "pending" | "accepted" | "revoked") {
        const updatedInvitation = await updateInvitationStatus(invitationId,tokenHash, status);
        if(!updatedInvitation) {
            throw new InvitationServiceError(409, 'Invitation is no longer pending');
        }
        return updatedInvitation;
    }

    static async acceptInvitation(
    tokenHash: string,
    invitationId: string,
    user: { id: string; email: string }
) {
    return await db.transaction(async (tx) => {
        const invitation = await acceptInvitation(
            tx,
            tokenHash,
            invitationId
        );

        if (!invitation) {
            throw new InvitationServiceError(410, "Invalid, expired, or already used invitation");
        }

        if (invitation.email.toLowerCase() !== user.email.toLowerCase() ) {
            throw new InvitationServiceError(403, "This invitation belongs to another email address");
        }

        const [existingMember] = await tx.select({ memberUserId: projectMembers.memberUserId })
            .from(projectMembers)
            .where(and(
                eq(projectMembers.projectId, invitation.projectId),
                eq(projectMembers.memberUserId, user.id),
            ));
        if (existingMember) throw new InvitationServiceError(409, "You are already a member of this project");

        const newMember = await addMemberToProject(tx, {
            projectId: invitation.projectId,
            memberUserId: user.id,
            role: invitation.role
        });

        return { invitation, member: newMember };
    });
}

    static async getPendingInvitation(projectId: string, email: string) {
        const pendingInvitations = await getPendingInvitation(projectId, email);
        return pendingInvitations ?? [];
    }

    static async deleteInvitationById(id: string) {
        const deletedInvitation = await deleteInvitationById(id);
        if(!deletedInvitation || deletedInvitation.length === 0) {
            throw new InvitationServiceError(404, 'Invitation not found');
        }
        return deletedInvitation[0];
    }

    static async getInvitationsForEmail(email: string) {
        return await getInvitationsForEmail(email);
    }

    static async getInvitationsByProjectId(projectId: string) {
        const invitations = await getInvitationsByProjectId(projectId);
        return invitations ?? [];
    }




}