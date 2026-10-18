import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import * as oidc from "openid-client";
import { findOrCreateGoogleUser, findUserById } from "./auth.repository.js";

const issuer = "beacon-api";
const audience = "beacon-client";
const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;
let googleConfig: oidc.Configuration | undefined;

export const oauthCookieNames = ["oauth_state", "oauth_nonce", "oauth_verifier"] as const;
export const sessionCookieName = "session";

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function sessionSecret(): string {
  const secret = requiredEnv("AUTH_TOKEN_SECRET");
  if (Buffer.byteLength(secret) < 32) throw new Error("AUTH_TOKEN_SECRET must be at least 32 bytes long");
  return secret;
}

async function getGoogleConfig(): Promise<oidc.Configuration> {
  if (!googleConfig) {
    googleConfig = await oidc.discovery(
      new URL("https://accounts.google.com"),
      requiredEnv("GOOGLE_CLIENT_ID"),
      requiredEnv("GOOGLE_CLIENT_SECRET"),
    );
  }
  return googleConfig;
}

function randomValue(): string {
  return randomBytes(32).toString("base64url");
}

function safeEqual(leftValue: string, rightValue: string): boolean {
  const left = Buffer.from(leftValue);
  const right = Buffer.from(rightValue);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function createGoogleAuthorization() {
  const config = await getGoogleConfig();
  const state = randomValue();
  const nonce = randomValue();
  const verifier = randomValue();
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const url = oidc.buildAuthorizationUrl(config, {
    redirect_uri: requiredEnv("GOOGLE_CALLBACK_URL"),
    scope: "openid email profile",
    response_type: "code",
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  return { url, state, nonce, verifier };
}

export async function completeGoogleAuthorization(
  callbackSearch: string,
  expectedState: string,
  expectedNonce: string,
  verifier: string,
): Promise<number> {
  const config = await getGoogleConfig();
  const callback = new URL(requiredEnv("GOOGLE_CALLBACK_URL"));
  const callbackUrl = new URL(callback);
  callbackUrl.search = callbackSearch;
  const returnedState = callbackUrl.searchParams.get("state");
  if (!returnedState || !safeEqual(returnedState, expectedState)) throw new Error("Invalid OAuth state");

  const tokens = await oidc.authorizationCodeGrant(config, callbackUrl, {
    pkceCodeVerifier: verifier,
    expectedState,
    expectedNonce,
  });
  const claims = tokens.claims();
  if (!claims?.sub || typeof claims.email !== "string" || claims.email_verified !== true) {
    throw new Error("Google did not provide a verified account");
  }

  const email = claims.email.trim().toLowerCase();
  const username = typeof claims.name === "string" && claims.name.trim()
    ? claims.name.trim()
    : email.split("@")[0] || email;
  return findOrCreateGoogleUser(claims.sub, email, username);
}

export function createSession(userId: number): string {
  return jwt.sign({ sub: String(userId) }, sessionSecret(), {
    algorithm: "HS256",
    expiresIn: "7d",
    issuer,
    audience,
  });
}

export function sessionMaxAge(): number {
  return sessionDurationMs;
}

export async function getSessionUser(token: string): Promise<Awaited<ReturnType<typeof findUserById>>> {
  const payload = jwt.verify(token, sessionSecret(), {
    algorithms: ["HS256"],
    issuer,
    audience,
  });
  if (typeof payload === "string" || typeof payload.sub !== "string" || !/^[1-9]\d*$/.test(payload.sub)) {
    throw new Error("Invalid session");
  }
  const id = Number(payload.sub);
  if (!Number.isSafeInteger(id)) throw new Error("Invalid session");
  return findUserById(id);
}
