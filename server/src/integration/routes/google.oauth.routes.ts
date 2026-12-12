import { Router } from "express";
import authenticate from "../../middleware/auth.middleware.js";
import { callback, connectGoogleAccount, getProjectGoogleAccounts, getStatusOfConnection } from "../controller/google.oauth.controller.js";
import { IntegrationAccessError } from "../services/google.services.access.js";

const googleRouter=Router();

googleRouter.get("/projects/:projectId/:purpose/connect",authenticate,connectGoogleAccount)
googleRouter.get("/callback",callback)
googleRouter.get("/projects/:projectId/:googleAccountId/status",authenticate,getStatusOfConnection)
googleRouter.get("/projects/:projectId/status",authenticate,getProjectGoogleAccounts)
googleRouter.use((error: any, _req: any, res: any, next: any) => {
  if (error instanceof IntegrationAccessError) return res.status(error.status).json({ message: error.message });
  return next(error);
});




export { googleRouter }
