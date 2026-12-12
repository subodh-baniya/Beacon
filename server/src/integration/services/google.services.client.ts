
import { google } from "googleapis";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export function createGoogleOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_INTEGRATION_CALLBACK_URL,
  );
}

function getTokenEncryptionKey() {
  const key = process.env.TOKEN_ENC_KEY;
  if (!key || !/^[\da-f]{64}$/i.test(key)) {
    throw new Error("TOKEN_ENC_KEY must be a 64-character hexadecimal key");
  }
  return Buffer.from(key, "hex");
}

export function encryptGoogleToken(token: string) {
  if (!token) {
    throw new Error("Google token cannot be empty");
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getTokenEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1:${Buffer.concat([iv, authTag, ciphertext]).toString("base64")}`;
}

export function decryptGoogleToken(encryptedToken: string) {
  if (!encryptedToken.startsWith("v1:")) {
    throw new Error("Stored Google token is not encrypted with the current format");
  }
  const payload = Buffer.from(encryptedToken.slice(3), "base64");
  if (payload.length < 29) {
    throw new Error("Stored Google token has an invalid encrypted format");
  }
  const iv = payload.subarray(0, 12);
  const authTag = payload.subarray(12, 28);
  const ciphertext = payload.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", getTokenEncryptionKey(), iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

export const GOOGLE_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/drive",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
  "https://www.googleapis.com/auth/gmail.modify",
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/calendar.readonly",
];

export function googleScopesForPurpose(purpose: "drive" | "email" | "calendar") {
  const identityScopes = ["openid", "email", "profile"];
  const purposeScopes = {
    drive: ["https://www.googleapis.com/auth/drive"],
    email: ["https://www.googleapis.com/auth/gmail.modify", "https://www.googleapis.com/auth/gmail.send"],
    calendar: ["https://www.googleapis.com/auth/calendar.events", "https://www.googleapis.com/auth/calendar.readonly", "https://www.googleapis.com/auth/calendar.calendarlist.readonly"],
  };
  return [...identityScopes, ...purposeScopes[purpose]];
}
