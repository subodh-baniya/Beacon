import jwt from 'jsonwebtoken';
import {apiResponse} from '../utils/apiResponse.js';
import{ asyncHandler }from '../utils/asynchandler.js';


export const authenticate = asyncHandler(async (req: any, res: any, next: any) => {
  // Prefer the HttpOnly session cookie so browser code never needs to read a bearer token.
  const authHeader = req.headers.authorization;
  const token = req.cookies?.accessToken || (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null);
  if (!token) return apiResponse(res, 401, 'Authentication required');

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('Authentication is not configured');
    const decoded = jwt.verify(token, secret) as { userId: string; email: string };
    req.user = decoded;
    next();
  } catch (err:any) {
    return apiResponse(res, 401, 'Invalid or expired session');
  }
});
