import jwt from 'jsonwebtoken';
import { redisClient } from '../config/redis.config.js';
import crypto from "node:crypto";

function getJwtSecret(): string {
    const secret = process.env.JWT_SECRET ?? process.env.AUTH_TOKEN_SECRET;
    if (!secret) throw new Error("JWT_SECRET must be configured");
    return secret;
}

export function generateRefreshToken(payload: object): string {
    if (!payload) {
        throw new Error('Payload is required');
    }
    return jwt.sign(payload, getJwtSecret(), { expiresIn: '15d' });
}
export function generateAccessToken(payload: object): string {
    if (!payload) {
        throw new Error('Payload is required');
    }
    return jwt.sign(payload, getJwtSecret(), { expiresIn: '15m' });
}

export function verifyToken(token: string): boolean {
    if (!token) {
        throw new Error('Token is required');
    }

    try {
        return jwt.verify(token, getJwtSecret()) !== null;
    } catch (error) {
        return false;
    }
}

export async function refreshToken(token: string) {
    if (!token) {
        throw new Error('Refresh token is required');
    }

    const decoded = jwt.verify(token, getJwtSecret()) as { userId: string; email: string };
    const sessionKey = `session:${decoded.userId}`;
    const payload = { userId: decoded.userId, email: decoded.email };
    const newAccessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken(payload);
    const tokenLifetimeSeconds = 15 * 24 * 60 * 60;

    // Compare and replace in one Redis operation so two concurrent refreshes cannot both succeed.
    const rotated = await redisClient.eval(
        `if redis.call('GET', KEYS[1]) == ARGV[1] then
            redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])
            return 1
        end
        return 0`,
        1,
        sessionKey,
        hashToken(token),
        hashToken(newRefreshToken),
        String(tokenLifetimeSeconds),
    );

    if (rotated !== 1) {
        throw new Error("Refresh token is not valid or has expired");
    }
    return { newRefreshToken, newAccessToken };

}

export const hashToken = (token: string) =>
    crypto.createHash("sha256").update(token).digest("hex");

export const generateInvitationToken = () => {
    const token = crypto.randomBytes(32).toString("hex");
    return { token, tokenHash: hashToken(token) };
};




