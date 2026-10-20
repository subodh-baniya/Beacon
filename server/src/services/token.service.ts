import jwt from 'jsonwebtoken';

export function generateRefreshToken(payload: object): string {
    if(!payload){
        throw new Error('Payload is required');
    }
        return jwt.sign(payload, process.env.JWT_SECRET as string, { expiresIn: '1h' });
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

export function  refreshAccessToken(token: string){
    if(!token){
        throw new Error('Access token is required');
    }
    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { [key: string]: any };
        const payload = { userId: decoded.userId, email: decoded.email };
        const newAccessToken = generateAccessToken(payload);
        return newAccessToken;
    }catch(error:any){
        throw new Error('Invalid refresh token',error.message);
    }

}


export function refreshRefreshToken(token: string){
    if(!token){
        throw new Error('Refresh token is required');
    }
    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { [key: string]: any };
        const payload = { userId: decoded.userId, email: decoded.email };
        const newRefreshToken = generateRefreshToken(payload);
        const newAccessToken = generateAccessToken(payload.userId);
        return {newRefreshToken,newAccessToken};
    }catch(error:any){
        throw new Error('Invalid refresh token',error.message);
    }

}

    

    