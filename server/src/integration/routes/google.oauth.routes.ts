import { Router } from "express";
import authenticate from "../../middleware/auth.middleware.js";
import { callback, connectGoogleAccount, getStatusOfConnection } from "../controller/google.oauth.controller.js";

const googleRouter=Router();

googleRouter.get("/projects/:projectId/:purpose/connect",authenticate,connectGoogleAccount)
googleRouter.get("/callback",callback)
googleRouter.get("/projects/:projectId/:googleAccountId/status",authenticate,getStatusOfConnection)




export { googleRouter }