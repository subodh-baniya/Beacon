import  {asyncHandler}  from "../../utils/asynchandler.js";
import { createGoogleOAuthClient, encryptGoogleToken, decryptGoogleToken,GOOGLE_SCOPES } from "../services/google.services.client.js"
import { requireProjectRole } from "../services/google.services.access.js";
import crypto from "node:crypto";
import { insertGoogleOauthState, deleteExpiredGoogleOauthStates,deleteGoogleOauthState } from "../repositary/googleOauthState.repositary.js";
import { apiResponse } from "../../utils/apiResponse.js";
import { google } from "googleapis";
import { getProjectConnectionStatus, getUniqueProjectConnections, insertOrUpdateProjectConnection } from "../repositary/projectconnections.repositary.js";


export const connectGoogleAccount=asyncHandler(async(req:any, res:any) => {
const { projectId,purpose } = req.params;
    if(!projectId){
      return res.status(400).json({ message: "Project ID is required" });
    }
    const userId = req.user?.payload.userId;
    console.log("User ID:", userId, "Project ID:", projectId, "Request User:", req.user);
    if(!userId){
      return res.status(400).json({ message: "User ID is required",user:req.user });
    }

    await requireProjectRole(userId, projectId, ["owner", "supervisor","member"]);

    const state = crypto.randomBytes(32).toString("hex");
    await deleteExpiredGoogleOauthStates();
    await insertGoogleOauthState(state, userId, projectId);

    const client = createGoogleOAuthClient();
    const url = client.generateAuthUrl({
      access_type: "offline",
      include_granted_scopes: true,
      prompt: "consent",
      scope: GOOGLE_SCOPES,
      state,
      purpose
    });
    return apiResponse(res, 200, `Google OAuth URL generated`,{ url });
})


export const callback=asyncHandler(async(req:any, res:any) => {
    const state = String(req.query.state ?? "");
    const code = String(req.query.code ?? "");
    const {purpose}= req.query;
    if (!code){
    return apiResponse(res, 400, `Authorization code is required`,{});
    }

    const [pending]=await deleteGoogleOauthState(state);
    if(!pending){
    return apiResponse(res, 400, `Invalid or expired state`,{});
    }

    await requireProjectRole(pending.userId, pending.projectId, ["owner", "supervisor","member"]);
    
    const client=createGoogleOAuthClient();
    const { tokens } = await client.getToken(code);
    if(!tokens){
    return apiResponse(res, 400, `Failed to retrieve OAuth tokens`,{});
    }

     client.setCredentials(tokens);

    const profile = await google.oauth2({ version: "v2", auth: client }).userinfo.get();
    const accountId = profile.data.id;
    const email = profile.data.email;

    if(!accountId || !email){
    return apiResponse(res, 400, `Failed to retrieve user information`,{});
    }
   

    const [previous]= await getUniqueProjectConnections(pending.projectId, accountId);
    
    const storedRefreshToken = tokens.refresh_token ?? previous?.encryptedRefreshToken;
        if (!storedRefreshToken) {
             return apiResponse(res, 400, `Refresh token is required`,{});  }
        let encryptedRefreshToken: string;
        if (storedRefreshToken.startsWith("v1:")) {
          decryptGoogleToken(storedRefreshToken);
          encryptedRefreshToken = storedRefreshToken;
        } else {
          encryptedRefreshToken = encryptGoogleToken(storedRefreshToken);
        }

    const [inserted] = await insertOrUpdateProjectConnection({
     projectId: pending.projectId,
     connectedBy: pending.userId,
     googleAccountId: accountId,
     googleEmail: email ?? null,
     accessToken: null,
     purpose: purpose,
     encryptedRefreshToken,
     tokenExpiry: null,
     scopes: tokens.scope?.split(" ") ?? GOOGLE_SCOPES,
     status: "connected",
     updatedAt: new Date(),
    });

    if (!inserted) {
      return apiResponse(res, 500, `Failed to connect Google account`,{});
    }

    return apiResponse(res, 200, "Google account connected successfully", {
  data: {
    id: inserted.id,
    projectId: inserted.projectId,
    googleAccountId: inserted.googleAccountId,
    googleEmail: inserted.googleEmail,
    purpose: inserted.purpose,
    scopes: inserted.scopes,
    status: inserted.status,
    createdAt: inserted.createdAt,
    updatedAt: inserted.updatedAt,
  },
});
})

export const getStatusOfConnection=asyncHandler(async(req:any, res:any)=>{
    const { projectId, googleAccountId } = req.params;
    const { userId } = req.user;
    await requireProjectRole(userId, projectId, ["owner", "supervisor","member"]);
    const status = await getProjectConnectionStatus(projectId, googleAccountId);
    if (!status) {
      return apiResponse(res, 404, `Connection not found`,{});
    }
    return apiResponse(res, 200, `Connection status retrieved successfully`, {
      data: status,
    });

})