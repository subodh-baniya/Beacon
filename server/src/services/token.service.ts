import jwt from 'jsonwebtoken';

export function generateRefreshToken(payload: object): string {
        return jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn: '1h' });
}
export function generateAccessToken(payload: object): string {
        return jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn: '15m' });
}

export function verifyToken(token: string): boolean {
        try {
            return jwt.verify(token, process.env.JWT_SECRET as string) !== null;
        } catch (error) {
            return false;
        }
        }

export function  refreshToken(token: string): string | null {
        try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
                if(!decoded) {
                    throw new Error('Invalid token');
                }
                const payload = { id: (decoded as any).id, email: (decoded as any).email };
                return generateAccessToken(payload);
                

        }catch (error: any) {
            throw new Error('Error refreshing token',error);
        }


}        

    

    