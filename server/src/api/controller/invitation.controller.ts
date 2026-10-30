import { Invitationservice } from "../../modules/invitations/invitation.service.js";
import { generateInvitationToken, hashToken } from "../../services/token.service.js";
import { apiResponse } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asynchandler.js";

const invitationRoles = ["member", "supervisor"] as const;
const invitationStatuses = ["pending", "accepted", "revoked"] as const;

export const createInvitation = asyncHandler(async (req: any, res: any) => {
    const { projectId, email, role, expiresAt } = req.body;
    const invitedBy = req.user?.userId;

    if (!projectId || !email || !role || !invitedBy) {
        return apiResponse(res, 400, "Missing required fields: projectId, email, role");
    }

    if (!invitationRoles.includes(role)) {
        return apiResponse(res, 400, "Invalid invitation role");
    }

    const expiration = expiresAt ? new Date(expiresAt) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    if (Number.isNaN(expiration.getTime()) || expiration <= new Date()) {
        return apiResponse(res, 400, "expiresAt must be a valid future date");
    }

    const { token, tokenHash } = generateInvitationToken();
    const invitation = await Invitationservice.createInvitation({
        projectId,
        email: String(email).trim().toLowerCase(),
        role,
        tokenHash,
        invitedBy,
        expiresAt: expiration,
    });

    return apiResponse(res, 201, "Invitation created successfully", {
        invitation,
        token,
    });
});

export const getInvitationById = asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    if (!id) {
        return apiResponse(res, 400, "Invitation id is required");
    }

    const invitation = await Invitationservice.getInvitationById(id);
    return apiResponse(res, 200, "Invitation found", invitation);
});

export const getInvitationByToken = asyncHandler(async (req: any, res: any) => {
    const { token } = req.params;
    if (!token) {
        return apiResponse(res, 400, "Invitation token is required");
    }

    const invitation = await Invitationservice.getInvitationByTokenHash(hashToken(token));
    return apiResponse(res, 200, "Invitation found", invitation);
});

export const getInvitationsByProjectId = asyncHandler(async (req: any, res: any) => {
    const { projectId } = req.params;
    if (!projectId) {
        return apiResponse(res, 400, "Project id is required");
    }

    const invitations = await Invitationservice.getInvitationsByProjectId(projectId);
    return apiResponse(res, 200, "Invitations found", invitations);
});

export const getPendingInvitation = asyncHandler(async (req: any, res: any) => {
    const { projectId, email } = req.body;
    if (!projectId || !email) {
        return apiResponse(res, 400, "Missing required fields: projectId, email");
    }

    const invitations = await Invitationservice.getPendingInvitation(
        projectId,
        String(email).trim().toLowerCase(),
    );
    return apiResponse(res, 200, "Pending invitations found", invitations);
});

export const updateInvitationStatus = asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    const { token, status } = req.body;

    if (!id || !token || !status) {
        return apiResponse(res, 400, "Missing required fields: id, token, status");
    }

    if (!invitationStatuses.includes(status)) {
        return apiResponse(res, 400, "Invalid invitation status");
    }

    const invitation = await Invitationservice.updateInvitationStatus(
        id,
        hashToken(token),
        status,
    );
    return apiResponse(res, 200, "Invitation status updated successfully", invitation);
});

export const acceptInvitation = asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    const { token } = req.body;
    const user = req.user;

    if (!id || !token || !user?.userId || !user?.email) {
        return apiResponse(res, 400, "Missing required invitation or user information");
    }

    const member = await Invitationservice.acceptInvitation(
        hashToken(token),
        id,
        { id: user.userId, email: user.email },
    );
    return apiResponse(res, 200, "Invitation accepted successfully", member);
});

export const deleteInvitation = asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    if (!id) {
        return apiResponse(res, 400, "Invitation id is required");
    }

    const invitation = await Invitationservice.deleteInvitationById(id);
    return apiResponse(res, 200, "Invitation deleted successfully", invitation);
});