import { Router } from "express";
import crypto from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { google } from "googleapis";
import db from "../config/db.connect.js";
import { oauthAccounts } from "../db/schema/users.js";
import {
  googleOAuthStates,
  projectGoogleConnections,
} from "../db/schema/google-integration.schema.js";
import authenticate from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asynchandler.js";
import {
  createGoogleOAuthClient,
  decryptGoogleToken,
  encryptGoogleToken,
  GOOGLE_SCOPES,
} from "./google.client.js";
import {
  IntegrationAccessError,
  requireProjectRole,
} from "./google.access.js";

export const googleOAuthRouter = Router();

googleOAuthRouter.get(
  "/projects/:projectId/connect",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    const { projectId } = req.params;
    if(!projectId){
      return res.status(400).json({ message: "Project ID is required" });
    }
    const userId = req.user?.userId;
    console.log("User ID:", userId, "Project ID:", projectId, "Request User:", req.user);
    if(!userId){
      return res.status(400).json({ message: "User ID is required",user:req.user });
    }

    await requireProjectRole(userId, projectId, ["owner", "supervisor","member"]);

    const state = crypto.randomBytes(32).toString("hex");
    await db.delete(googleOAuthStates).where(lt(googleOAuthStates.expiresAt, new Date()));
    await db.insert(googleOAuthStates).values({
      state,
      userId,
      projectId,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    const client = createGoogleOAuthClient();
    const url = client.generateAuthUrl({
      access_type: "offline",
      include_granted_scopes: true,
      prompt: "consent",
      scope: GOOGLE_SCOPES,
      state,
    });
    res.json({ url });
  }),
);

googleOAuthRouter.get(
  "/callback",
  asyncHandler(async (req: any, res: any) => {
    const state = String(req.query.state ?? "");
    const code = String(req.query.code ?? "");
    const [pending] = await db.delete(googleOAuthStates)
      .where(and(
        eq(googleOAuthStates.state, state),
        gt(googleOAuthStates.expiresAt, new Date()),
      ))
      .returning();

    if (!pending) {
      throw new IntegrationAccessError(400, "Invalid or expired Google connection request");
    }
    if (req.query.error) {
      const cancelledUrl = new URL("/workspace", process.env.CLIENT_URL ?? "http://localhost:3000");
      cancelledUrl.searchParams.set("google", "cancelled");
      return res.redirect(cancelledUrl.toString());
    }
    if (!code) throw new IntegrationAccessError(400, "Google did not return an authorization code");

    await requireProjectRole(pending.userId, pending.projectId, ["owner", "supervisor","member"]);
    const client = createGoogleOAuthClient();
    const { tokens } = await client.getToken(code);
    if (!tokens.access_token) {
      throw new IntegrationAccessError(400, "Google did not return an access token");
    }
    client.setCredentials(tokens);

    const profile = await google.oauth2({ version: "v2", auth: client }).userinfo.get();
    const accountId = profile.data.id;
    const email = profile.data.email;
    if (!accountId) throw new IntegrationAccessError(400, "Google account ID was not returned");

    const [loginAccount] = await db.select({ providerAccountId: oauthAccounts.providerAccountId })
      .from(oauthAccounts)
      .where(and(
        eq(oauthAccounts.userId, pending.userId),
        eq(oauthAccounts.provider, "google"),
      ));
    if (!loginAccount || loginAccount.providerAccountId !== accountId) {
      throw new IntegrationAccessError(403, "Connect the Google account used to sign in to Beacon");
    }

    const [previous] = await db.select().from(projectGoogleConnections)
      .where(eq(projectGoogleConnections.projectId, pending.projectId));
    const storedRefreshToken = tokens.refresh_token ?? previous?.encryptedRefreshToken;
    if (!storedRefreshToken) {
      throw new IntegrationAccessError(400, "Google did not return a refresh token; reconnect and approve access");
    }
    let encryptedRefreshToken: string;
    if (storedRefreshToken.startsWith("v1:")) {
      decryptGoogleToken(storedRefreshToken);
      encryptedRefreshToken = storedRefreshToken;
    } else {
      encryptedRefreshToken = encryptGoogleToken(storedRefreshToken);
    }

    await db.insert(projectGoogleConnections).values({
      projectId: pending.projectId,
      connectedBy: pending.userId,
      googleAccountId: accountId,
      googleEmail: email ?? null,
      accessToken: null,
      encryptedRefreshToken,
      tokenExpiry: null,
      scopes: tokens.scope?.split(" ") ?? GOOGLE_SCOPES,
      status: "connected",
      updatedAt: new Date(),
    }).onConflictDoUpdate({
      target: projectGoogleConnections.projectId,
      set: {
        connectedBy: pending.userId,
        googleAccountId: accountId,
        googleEmail: email ?? null,
        accessToken: null,
        encryptedRefreshToken,
        tokenExpiry: null,
        scopes: tokens.scope?.split(" ") ?? GOOGLE_SCOPES,
        status: "connected",
        updatedAt: new Date(),
      },
    });

    const successUrl = new URL("/workspace", process.env.CLIENT_URL ?? "http://localhost:3000");
    successUrl.searchParams.set("google", "connected");
    successUrl.searchParams.set("projectId", pending.projectId);
    res.redirect(successUrl.toString());
  }),
);

googleOAuthRouter.get(
  "/projects/:projectId/status",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await requireProjectRole(req.user.userId, req.params.projectId, ["owner", "supervisor", "member"]);
    const [connection] = await db.select({
      email: projectGoogleConnections.googleEmail,
      status: projectGoogleConnections.status,
      scopes: projectGoogleConnections.scopes,
      updatedAt: projectGoogleConnections.updatedAt,
    }).from(projectGoogleConnections)
      .where(eq(projectGoogleConnections.projectId, req.params.projectId));
    res.json(connection ?? { status: "not_connected" });
  }),
);
