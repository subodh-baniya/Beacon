import { redisClient } from "../../config/redis.config.js";
import { createUser, deleteUserById, getUserByEmail, getUserById} from "../auth/user.repository.js";
import { generateAccessToken, generateRefreshToken, refreshToken} from "../../services/token.service.js";
import jwt from "jsonwebtoken";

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
        const existingUser = await getUserByEmail(user.email);
        if(existingUser)  {
            return existingUser; 
        }
        const newUser = await createUser(user);
        if (!newUser) {
            throw new Error('Failed to create user');
        }
        console.log('New user created:', newUser);
        return newUser;
    }


    static async loginSuccess(user: any) {
        const payload = {
            userId: user.id,
            email: user.email
        };

        const accessToken = generateAccessToken({userId: payload.userId});
        const refreshToken = generateRefreshToken(payload);
        return {accessToken, refreshToken};    
    }

    static async logout(userId: string) {
        await redisClient.del(userId);
    }

    static async deleteUser(userId: string) {
        await deleteUserById(userId);
    }

    static getrefreshedToken(refreshTokenValue: string) {
        const {newAccessToken, newRefreshToken}= refreshToken(refreshTokenValue);
        return {newAccessToken, newRefreshToken};
    }

}

