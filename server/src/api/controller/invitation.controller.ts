import { Invitationservice } from "../../modules/invitations/invitation.service.js";
import { EmailService } from "../../services/email.service.js";
import { generateInvitationToken, hashToken } from "../../services/token.service.js";
import { apiResponse } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asynchandler.js";
import { ProjectService } from "../../modules/project/project.service.js";

const invitationRoles = ["member", "supervisor"] as const;
const invitationStatuses = ["pending", "accepted", "revoked"] as const;

export const createInvitation = asyncHandler(async (req: any, res: any) => {
    const { projectId, email, role} = req.body;
    const invitedBy = req.user?.userId;

    if (!projectId || !email || !role || !invitedBy) {
        return apiResponse(res, 400, "Missing required fields: projectId, email, role");
    }

    if (!invitationRoles.includes(role)) {
        return apiResponse(res, 400, "Invalid invitation role");
    }
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return apiResponse(res, 400, "A valid invitation email is required");
    }

    const projectMembers = await ProjectService.getProjectMembers(projectId);
    const currentMember = projectMembers.find((member: any) => member.memberUserId === invitedBy);
    if (!currentMember) return apiResponse(res, 403, "You do not have access to this project");
    if (currentMember.role !== "owner" && !(currentMember.role === "supervisor" && role === "member")) {
        return apiResponse(res, 403, "You are not allowed to invite this role");
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const pendingInvitations = await Invitationservice.getPendingInvitation(projectId, normalizedEmail);
    if (pendingInvitations.length > 0) {
        return apiResponse(res, 409, "A pending invitation already exists for this email");
    }

    // Old expired rows still have status=pending, so revoke them before creating a fresh invitation.
    const existingInvitations = await Invitationservice.getInvitationsByProjectId(projectId);
    const now = new Date();
    for (const existing of existingInvitations) {
        if (existing.email.toLowerCase() === normalizedEmail && existing.status === "pending" && existing.expiresAt <= now) {
            await Invitationservice.updateInvitationStatus(existing.id, existing.tokenHash, "revoked");
        }
    }

    const expiration = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const { token, tokenHash } = generateInvitationToken();
    const invitation = await Invitationservice.createInvitation({
        projectId,
        email: normalizedEmail,
        role,
        tokenHash,
        invitedBy,
        expiresAt: expiration,
    });

    try {
        await EmailService.sendInvitationEmail({
            email: invitation.email,
            projectName: invitation.projectName,
            invitationId: invitation.id,
            token,
            expiresAt: invitation.expiresAt,
        });
    } catch (emailError) {
        await Invitationservice.updateInvitationStatus(invitation.id, tokenHash, "revoked");
        throw emailError;
    }

    const { tokenHash: _tokenHash, ...safeInvitation } = invitation;
    return apiResponse(res, 201, "Invitation created successfully", {
        invitation: safeInvitation,
        token,
    });
});

export const getInvitationsForCurrentUser = asyncHandler(async (req: any, res: any) => {
    const email = String(req.user?.email ?? "").trim().toLowerCase();
    if (!email) return apiResponse(res, 401, "Authenticated email is required");

    const requestedStatus = req.query.status ? String(req.query.status) : undefined;
    const allowedStatuses = ["pending", "accepted", "revoked", "expired"];
    if (requestedStatus && !allowedStatuses.includes(requestedStatus)) {
        return apiResponse(res, 400, "Invalid invitation status filter");
    }

    const now = new Date();
    const invitations = await Invitationservice.getInvitationsForEmail(email);
    const matchingInvitations = invitations.filter((invitation: any) => {
        const expired = invitation.status === "pending" && invitation.expiresAt <= now;
        if (!requestedStatus) return true;
        if (requestedStatus === "expired") return expired;
        if (requestedStatus === "pending") return invitation.status === "pending" && !expired;
        return invitation.status === requestedStatus;
    }).map((invitation: any) => {
        const { tokenHash: _tokenHash, ...safeInvitation } = invitation;
        return invitation.status === "pending" && invitation.expiresAt <= now
            ? { ...safeInvitation, status: "expired" }
            : safeInvitation;
    });

    return apiResponse(res, 200, "Invitations retrieved successfully", matchingInvitations);
});

export const getInvitationById = asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    if (!id) {
        return apiResponse(res, 400, "Invitation id is required");
    }

    const invitation = await Invitationservice.getInvitationById(id);
    const memberRecords = await ProjectService.getProjectMembers(invitation.projectId);
    const currentMember = memberRecords.find((member: any) => member.memberUserId === req.user?.userId);
    const isInvitee = invitation.email.toLowerCase() === String(req.user?.email ?? "").toLowerCase();
    if (!isInvitee && currentMember?.role !== "owner" && currentMember?.role !== "supervisor") {
        return apiResponse(res, 403, "You cannot view this invitation");
    }
    const { tokenHash: _tokenHash, ...safeInvitation } = invitation;
    return apiResponse(res, 200, "Invitation found", safeInvitation);
});

export const getInvitationByToken = asyncHandler(async (req: any, res: any) => {
    const { token } = req.params;
    if (!token) {
        return apiResponse(res, 400, "Invitation token is required");
    }

    const invitation = await Invitationservice.getInvitationByTokenHash(hashToken(token));
    const isInvitee = invitation.email.toLowerCase() === String(req.user?.email ?? "").toLowerCase();
    if (!isInvitee) return apiResponse(res, 403, "This invitation belongs to another email address");
    if (invitation.status !== "pending" || invitation.expiresAt <= new Date()) {
        return apiResponse(res, 410, "This invitation has expired or is no longer active");
    }
    const { tokenHash: _tokenHash, ...safeInvitation } = invitation;
    return apiResponse(res, 200, "Invitation found", safeInvitation);
});

export const getInvitationsByProjectId = asyncHandler(async (req: any, res: any) => {
    const { projectId } = req.params;
    if (!projectId) {
        return apiResponse(res, 400, "Project id is required");
    }

    const projectMembers = await ProjectService.getProjectMembers(projectId);
    const currentMember = projectMembers.find((member: any) => member.memberUserId === req.user?.userId);
    if (!currentMember) return apiResponse(res, 403, "You do not have access to this project");
    const requestedStatus = req.query.status ? String(req.query.status) : undefined;
    const allowedStatuses = ["pending", "accepted", "revoked", "expired"];
    if (requestedStatus && !allowedStatuses.includes(requestedStatus)) {
        return apiResponse(res, 400, "Invalid invitation status filter");
    }
    const now = new Date();

    const invitations = await Invitationservice.getInvitationsByProjectId(projectId);
    if (!["owner", "supervisor"].includes(currentMember.role)) {
        return apiResponse(res, 403, "You cannot view project invitations");
    }
    const filteredInvitations = invitations.filter((invitation: any) => {
        const expired = invitation.status === "pending" && invitation.expiresAt <= now;
        if (!requestedStatus) return true;
        if (requestedStatus === "expired") return expired;
        if (requestedStatus === "pending") return invitation.status === "pending" && !expired;
        return invitation.status === requestedStatus;
    });
    const safeInvitations = filteredInvitations.map(({ tokenHash: _tokenHash, ...invitation }: any) =>
        invitation.status === "pending" && invitation.expiresAt <= now
            ? { ...invitation, status: "expired" }
            : invitation,
    );
    return apiResponse(res, 200, "Invitations found", safeInvitations);
});

export const getPendingInvitation = asyncHandler(async (req: any, res: any) => {
    const { projectId } = req.body;
    const userEmail = String(req.user?.email ?? "").trim().toLowerCase();
    if (!projectId || !userEmail) {
        return apiResponse(res, 400, "A project ID and authenticated email are required");
    }
    if (req.body.email && String(req.body.email).trim().toLowerCase() !== userEmail) {
        return apiResponse(res, 403, "You can only view invitations addressed to your account");
    }

    const invitations = await Invitationservice.getPendingInvitation(projectId, userEmail);
    const safeInvitations = invitations.map(({ tokenHash: _tokenHash, ...invitation }: any) => invitation);
    return apiResponse(res, 200, "Pending invitations found", safeInvitations);
});

export const updateInvitationStatus = asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!id || status !== "revoked") {
        return apiResponse(res, 400, "Only pending invitations can be revoked");
    }

    const invitation = await Invitationservice.getInvitationById(id);
    const projectMembers = await ProjectService.getProjectMembers(invitation.projectId);
    const currentMember = projectMembers.find((member: any) => member.memberUserId === req.user?.userId);
    if (currentMember?.role !== "owner" && currentMember?.role !== "supervisor") {
        return apiResponse(res, 403, "You cannot revoke this invitation");
    }

    const revoked = await Invitationservice.updateInvitationStatus(id, invitation.tokenHash, "revoked");
    const { tokenHash: _tokenHash, ...safeInvitation } = revoked;
    return apiResponse(res, 200, "Invitation revoked successfully", safeInvitation);
});

export const acceptInvitation = asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    const { token } = req.body;
    const user = req.user;

    if (!id || !token || !user?.userId || !user?.email) {
        return apiResponse(res, 400, "Missing required invitation or user information");
    }

    const result = await Invitationservice.acceptInvitation(
        hashToken(token),
        id,
        { id: user.userId, email: user.email },
    );

    await EmailService.sendInvitationAcceptedEmail({
        email: result.invitation.email,
        projectName: result.invitation.projectName,
    });

    return apiResponse(res, 200, "Invitation accepted successfully", result.member);
});

export const deleteInvitation = asyncHandler(async (req: any, res: any) => {
    const { id } = req.params;
    if (!id) {
        return apiResponse(res, 400, "Invitation id is required");
    }

    const invitation = await Invitationservice.getInvitationById(id);
    const projectMembers = await ProjectService.getProjectMembers(invitation.projectId);
    const currentMember = projectMembers.find((member: any) => member.memberUserId === req.user?.userId);
    if (currentMember?.role !== "owner" && currentMember?.role !== "supervisor") {
        return apiResponse(res, 403, "You cannot revoke this invitation");
    }
    const revoked = await Invitationservice.updateInvitationStatus(id, invitation.tokenHash, "revoked");
    const { tokenHash: _tokenHash, ...safeInvitation } = revoked;
    return apiResponse(res, 200, "Invitation revoked successfully", safeInvitation);
});