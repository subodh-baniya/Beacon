import jwt from 'jsonwebtoken';


export class UserService {

    static generateRefreshToken(payload: object): string {
        return jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn: '1h' });
    }

    static generateAccessToken(payload: object): string {
        return jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn: '15m' });
    }

    



}