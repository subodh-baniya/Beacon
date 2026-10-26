import db from '../../config/db.connect.js';
import { eq } from 'drizzle-orm';
import { oauthAccounts, users } from '../../db/schema/users.js';
import { workspaces } from '../../db/schema/workspace.js';

export const getUserByEmail = async (email: string) => {
    const result=await db.select().from(users).where(eq(users.email, email));
    return result[0];
};

export const getUserById = async (id: string) => {
    const result=await db.select().from(users).where(eq(users.id, id));
    return result[0];
};

export const createUser=async (user:any) => { //later we can define a proper type for user

    return db.transaction(async (tx) => {
        const newUser = await tx.insert(users).values({
            username: user.username,
            email: user.email,
            passwordHash: user.passwordHash??null,
            emailVerified: user.emailVerified,
        }).returning();

        if(!newUser[0]) {
            throw new Error('Failed to create user');
        }

        const newOauthAccount = await tx.insert(oauthAccounts).values({
            userId: newUser[0].id,
            provider: user.provider,
            providerAccountId: user.providerAccountId,
        }).returning();

        if(!newOauthAccount[0]) {
            throw new Error('Failed to create oauth account');
        }

        return newUser[0];
    });
};

export const deleteUserById = async (id: string) => {
    return db.delete(users).where(eq(users.id, id));
};

export const getWorkspaceForOwner = async (ownerId: string) => {
    const result = await db.select().from(workspaces).where(eq(workspaces.ownerId, ownerId)).limit(1);
    return result[0] ?? null;
};

export const createWorkspace = async (ownerId: string, name: string) => {
    const result = await db.insert(workspaces).values({ ownerId, name }).returning();
    return result[0];
};

