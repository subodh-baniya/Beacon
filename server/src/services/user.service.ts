import { redisClient } from "../config/redis.config.js";
import { createUser, deleteUserById, getUserByEmail, getUserById, getWorkspaceForOwner, createWorkspace } from "../modules/auth/user.repository.js";
import { generateAccessToken, generateRefreshToken } from "./token.service.js";
import jwt from "jsonwebtoken";

export class UserService {

    static generateRefreshToken(payload: object): string {
        return jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn: '1h' });
    }

    static generateAccessToken(payload: object): string {
        return jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn: '15m' });
    }

    



}
