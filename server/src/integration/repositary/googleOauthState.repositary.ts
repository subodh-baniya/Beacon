import  db  from "../../config/db.connect.js";
import { googleOAuthStates } from "../../db/schema/google-integration.schema.js";
import { and, lt,eq,gt } from "drizzle-orm";

export const insertGoogleOauthState = async (state: string, userId: string,projectId: string) => {
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); 
  return await db.insert(googleOAuthStates).values({ state, userId, projectId, expiresAt });
}

export const deleteExpiredGoogleOauthStates = async () => {
  return await db.delete(googleOAuthStates).where(lt(googleOAuthStates.expiresAt, new Date()));
}

export const deleteGoogleOauthState = async (state: string) => {
  return await db.delete(googleOAuthStates).where(and(
    eq(googleOAuthStates.state, state),
    gt(googleOAuthStates.expiresAt, new Date()),
  )).returning();
}
