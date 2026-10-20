import { redisClient } from "../config/redis.config.js";
import { createUser, getUserByEmail, getUserById } from "../modules/auth/user.repository.js";
import { generateAccessToken, generateRefreshToken } from "./token.service.js";

export class UserService {

    static async getUserById(userId: string) {
          const user = await getUserById(userId);
            if (!user) {
                throw new Error('User not found');
            }
            return user;
    }

    static async getUserByEmail(email: string) {
        const user = await getUserByEmail(email);
        if (!user) {
            throw new Error('User not found');
        }
        return user;
    }

    static async createUser(user: any) {
        const payload = {
            username: user.username,
            email: user.email,
            passwordHash: user.passwordHash ?? null,
            emailVerified: user.emailVerified ?? false,
            provider: user.provider,
            providerAccountId: user.id
        };

        const newUser = await createUser(payload);
        if (!newUser) {
            throw new Error('Failed to create user');
        }
        return newUser;
    }


    static async loginSuccess(user: any) {
        const payload = {
            userId: user.id,
            email: user.email
        };

        const accessToken = generateAccessToken(payload);
        const refreshToken = generateRefreshToken(payload);
        redisClient.set(`session:${user.id}:${refreshToken}`, 'valid', 'EX', 3600);
        return { accessToken, refreshToken };    
    }



}