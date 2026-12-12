import  {asyncHandler}  from "../../utils/asynchandler.js";
import { createGoogleOAuthClient, encryptGoogleToken, decryptGoogleToken, googleScopesForPurpose } from "../services/google.services.client.js"
import { getGoogleConnectionStatus, listVisibleGoogleConnections, requireProjectRole } from "../services/google.services.access.js";
import crypto from "node:crypto";
import { insertGoogleOauthState, deleteExpiredGoogleOauthStates,deleteGoogleOauthState } from "../repositary/googleOauthState.repositary.js";
import { apiResponse } from "../../utils/apiResponse.js";
import { google } from "googleapis";
import { getUniqueProjectConnections, insertOrUpdateProjectConnection } from "../repositary/projectconnections.repositary.js";


export const connectGoogleAccount=asyncHandler(async(req:any, res:any) => {
const { projectId,purpose } = req.params;
    if (!["drive", "email", "calendar"].includes(purpose)) {
      return res.status(400).json({ message: "Unsupported Google integration purpose" });
    }
    if(!projectId){
      return res.status(400).json({ message: "Project ID is required" });
    }
    const userId = req.user?.userId;
    if(!userId){
      return res.status(400).json({ message: "User ID is required",user:req.user });
    }

    await requireProjectRole(userId, projectId, purpose === "drive" ? ["owner"] : ["owner", "supervisor", "member"]);

    // Keep purpose inside the random state value so the callback can recover it from the validated DB record.
    const state = `${crypto.randomBytes(32).toString("hex")}.${purpose}`;
    await deleteExpiredGoogleOauthStates();
    await insertGoogleOauthState(state, userId, projectId);

    const client = createGoogleOAuthClient();
    const url = client.generateAuthUrl({
      access_type: "offline",
      include_granted_scopes: false,
      prompt: "consent",
      scope: googleScopesForPurpose(purpose as "drive" | "email" | "calendar"),
      state
    });
    return apiResponse(res, 200, `Google OAuth URL generated`,{ url });
})


export const callback=asyncHandler(async(req:any, res:any) => {
    const state = String(req.query.state ?? "");
    const code = String(req.query.code ?? "");
    if (!code){
    return apiResponse(res, 400, `Authorization code is required`,{});
    }

    const [pending]=await deleteGoogleOauthState(state);
    if(!pending){
    return apiResponse(res, 400, `Invalid or expired state`,{});
    }

    const purpose = state.slice(state.lastIndexOf(".") + 1);
    if (!["drive", "email", "calendar"].includes(purpose)) {
      return apiResponse(res, 400, "Invalid Google OAuth purpose", {});
    }
    await requireProjectRole(
      pending.userId,
      pending.projectId,
      purpose === "drive" ? ["owner"] : ["owner", "supervisor", "member"],
    );
    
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
     purpose: [...new Set([...(previous?.purpose ?? []), purpose])],
     encryptedRefreshToken,
     tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
     scopes: tokens.scope?.split(" ") ?? googleScopesForPurpose(purpose as "drive" | "email" | "calendar"),
     status: "connected",
     updatedAt: new Date(),
    });

    if (!inserted) {
      return apiResponse(res, 500, `Failed to connect Google account`,{});
    }

    return res.redirect(`${process.env.CLIENT_URL}/projects/${encodeURIComponent(pending.projectId)}?google=connected`);
})

export const getStatusOfConnection=asyncHandler(async(req:any, res:any)=>{
    const { projectId, googleAccountId } = req.params;
    const { userId } = req.user;
    await requireProjectRole(userId, projectId, ["owner", "supervisor","member"]);
    const status = await getGoogleConnectionStatus(projectId, googleAccountId);
    if (!status) {
      return apiResponse(res, 404, `Connection not found`,{});
    }
    return apiResponse(res, 200, `Connection status retrieved successfully`, status);

})

export const getProjectGoogleAccounts = asyncHandler(async (req: any, res: any) => {
  const { projectId } = req.params;
  const userId = req.user?.userId;
  if (!userId) return apiResponse(res, 401, "Authentication is required");
  await requireProjectRole(userId, projectId, ["owner", "supervisor", "member"]);
  const connections = await listVisibleGoogleConnections(projectId, userId);
  return apiResponse(res, 200, "Google connections retrieved successfully", connections);
});
