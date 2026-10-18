import { and, eq } from "drizzle-orm";
import db from "../../config/db.connect.js";
import { oauthAccount, users } from "../../db/schema/users.js";

export async function findOrCreateGoogleUser(
  googleId: string,
  email: string,
  username: string,
): Promise<number> {
  return db.transaction(async (transaction) => {
    const [account] = await transaction
      .select({ userId: oauthAccount.userId })
      .from(oauthAccount)
      .where(and(eq(oauthAccount.provider, "google"), eq(oauthAccount.providerAccountId, googleId)))
      .limit(1);
    if (account) return account.userId;

    // Google supplies a verified email, so returning users with an existing account
    // can securely add this provider identity to that account.
    const [existingUser] = await transaction
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    let user = existingUser;
    if (!user) {
      [user] = await transaction
        .insert(users)
        .values({ username, email, password: null })
        .onConflictDoNothing({ target: users.email })
        .returning({ id: users.id });
    }

    if (!user) {
      const [racingAccount] = await transaction
        .select({ userId: oauthAccount.userId })
        .from(oauthAccount)
        .where(and(eq(oauthAccount.provider, "google"), eq(oauthAccount.providerAccountId, googleId)))
        .limit(1);
      if (racingAccount) return racingAccount.userId;
      [user] = await transaction
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      if (!user) throw new Error("Unable to create or find the Google user.");
    }

    const [linkedAccount] = await transaction
      .insert(oauthAccount)
      .values({ userId: user.id, provider: "google", providerAccountId: googleId })
      .onConflictDoNothing({ target: [oauthAccount.provider, oauthAccount.providerAccountId] })
      .returning({ userId: oauthAccount.userId });
    if (linkedAccount) return linkedAccount.userId;

    const [racingAccount] = await transaction
      .select({ userId: oauthAccount.userId })
      .from(oauthAccount)
      .where(and(eq(oauthAccount.provider, "google"), eq(oauthAccount.providerAccountId, googleId)))
      .limit(1);
    if (racingAccount) return racingAccount.userId;
    throw new Error("Unable to link the Google account.");
  });
}

export async function findUserById(id: number) {
  const [user] = await db
    .select({ id: users.id, username: users.username, email: users.email })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return user;
}
