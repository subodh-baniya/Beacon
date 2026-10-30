import jwt from 'jsonwebtoken';
import { redisClient } from '../config/redis.config.js';
import crypto from "node:crypto";

export function generateRefreshToken(payload: object): string {
    if(!payload){
        throw new Error('Payload is required');
    }
        return jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn: '15d' });
}
export function generateAccessToken(payload: object): string {
    if(!payload){
        throw new Error('Payload is required');
    }
        return jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn: '15m' });
}

export function verifyToken(token: string): boolean {
    if (!token) {
        throw new Error('Token is required');
    } 

    try {
            return jwt.verify(token, process.env.JWT_SECRET as string) !== null;
        } catch (error) {
            return false;
        }
        }

export function refreshToken(token: string){
    if(!token){
        throw new Error('Refresh token is required');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { [key: string]: any };
    const storedToken=redisClient.get(`session:${decoded.userId}:${token}`);

    if(!storedToken){
        throw new Error('Refresh token is not valid or has expired');
    }

    const payload = { userId: decoded.userId, email: decoded.email };
    const newAccessToken = generateAccessToken({userId: payload.userId});
    const newRefreshToken = generateRefreshToken(payload);
    redisClient.set(`session:${decoded.userId}:${newRefreshToken}`, 'valid', 'EX', 3600);
    redisClient.del(`session:${decoded.userId}:${token}`);
    return { newRefreshToken, newAccessToken };

}


export const generateInvitationToken = () => {
    const token = crypto.randomBytes(32).toString("hex");

    const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    return {
        token,
        tokenHash,
    };
};

    

    
