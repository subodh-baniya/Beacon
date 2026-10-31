import db from "../../config/db.connect.js";
import { addMemberToProject } from "../project/projects.repositary.js";
import { acceptInvitation, createInvitation,deleteInvitationById,getInvitationById, getInvitationByTokenHash, getInvitationsByProjectId, getPendingInvitation, updateInvitationStatus } from "./invitation.repositary.js";

export class Invitationservice{

    static async createInvitation(invitation: any) {
        const newInvitation = await createInvitation(invitation);
        if(!newInvitation[0]) {
            throw new Error('Failed to create invitation');
        }
        return newInvitation[0];
    }

    static async getInvitationByTokenHash(tokenHash: string) {
        const invitation = await getInvitationByTokenHash(tokenHash);
        if(!invitation) {
            throw new Error('Invitation not found');
        }
        return invitation;
    }
    static async getInvitationById(id: string) {
        const invitation = await getInvitationById(id);
        if(!invitation) {
            throw new Error('Invitation not found');
        }
        return invitation;
    }

    static async updateInvitationStatus(invitationId: string,tokenHash: string, status: "pending" | "accepted" | "revoked") {
        const updatedInvitation = await updateInvitationStatus(invitationId,tokenHash, status);
        if(!updatedInvitation) {
            throw new Error('Failed to update invitation status');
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
            throw new Error("Invalid, expired, or already used invitation");
        }

        if (invitation.email.toLowerCase() !== user.email.toLowerCase() ) {
            throw new Error("This invitation belongs to another email address");
        }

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
        if(!pendingInvitations || pendingInvitations.length === 0) {
            throw new Error('No pending invitations found');
        }
        return pendingInvitations;
    }

    static async deleteInvitationById(id: string) {
        const deletedInvitation = await deleteInvitationById(id);
        if(!deletedInvitation || deletedInvitation.length === 0) {
            throw new Error('Failed to delete invitation');
        }
        return deletedInvitation[0];
    }

    static async getInvitationsByProjectId(projectId: string) {
        const invitations = await getInvitationsByProjectId(projectId);
        if(!invitations || invitations.length === 0) {
            throw new Error('No invitations found for this project');
        }
        return invitations;
    }




}