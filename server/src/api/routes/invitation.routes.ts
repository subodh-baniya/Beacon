import { Router } from "express";
import authenticate from "../../middleware/auth.middleware.js";
import {
    acceptInvitation,
    createInvitation,
    deleteInvitation,
    getInvitationById,
    getInvitationByToken,
    getInvitationsByProjectId,
    getInvitationsForCurrentUser,
    getPendingInvitation,
    updateInvitationStatus,
} from "../controller/invitation.controller.js";

export const invitationRouter = Router();

invitationRouter.get("/", authenticate, getInvitationsForCurrentUser);

invitationRouter.post("/create-invitation", authenticate, createInvitation);
invitationRouter.get("/by-id/:id", authenticate, getInvitationById);
invitationRouter.get("/by-token/:token", authenticate, getInvitationByToken);
invitationRouter.get("/project/:projectId", authenticate, getInvitationsByProjectId);
invitationRouter.post("/pending", authenticate, getPendingInvitation);
invitationRouter.put("/:id/status", authenticate, updateInvitationStatus);
invitationRouter.post("/:id/accept", authenticate, acceptInvitation);
invitationRouter.delete("/:id", authenticate, deleteInvitation);