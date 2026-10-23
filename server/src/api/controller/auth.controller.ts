import { redisClient } from '../../config/redis.config.js';
import { UserService } from '../../services/user.service.js';
import { apiResponse } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asynchandler.js';
import jwt from 'jsonwebtoken';
import { generateAccessToken } from '../../services/token.service.js';
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
}
export const loginuser = asyncHandler(async (req:any,res:any) => {
    const user = req.user;
    if (!user) {
        return res.status(401).json({ message: 'User not authenticated' });
    }
  const tokens = await UserService.loginSuccess(user);
  if (!tokens) {
    return res.status(500).json({ message: 'Failed to generate tokens' });
  }
  res.cookie('accessToken', tokens.accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
  res.cookie('refreshToken', tokens.refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
  await redisClient.set(`session:${user.id}`, tokens.refreshToken, 'EX', 7 * 24 * 60 * 60);
  return res.redirect(`${process.env.CLIENT_URL}/`);

})

export const refreshSession = asyncHandler(async (req: any, res: any) => {
  const token = req.cookies?.refreshToken;
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return apiResponse(res, 401, 'Session expired');
  try {
    const claims = jwt.verify(token, secret) as { userId: string; email: string };
    const storedToken = await redisClient.get(`session:${claims.userId}`);
    if (storedToken !== token) return apiResponse(res, 401, 'Session expired');
    const accessToken = generateAccessToken({ userId: claims.userId, email: claims.email });
    res.cookie('accessToken', accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
    return apiResponse(res, 200, 'Session refreshed');
  } catch {
    return apiResponse(res, 401, 'Session expired');
  }
});

export const logoutUser = asyncHandler(async (req:any,res:any) => {
  const userId = req.user?.userId;
  if (!userId) {
    return res.status(400).json({ message: 'User ID is required' });
  }
  await UserService.logout(userId);
  res.clearCookie('refreshToken', cookieOptions);
  res.clearCookie('accessToken', cookieOptions);
  return apiResponse(res, 200, 'Logout successful');
});

export const deleteUser = asyncHandler(async (req:any,res:any) => {
  const userId = req.user?.userId;
  if (!userId) {
    return res.status(400).json({ message: 'User ID is required' });
  }
  await UserService.deleteUser(userId);
  res.clearCookie('refreshToken', cookieOptions);
  res.clearCookie('accessToken', cookieOptions);
  return apiResponse(res, 200, 'User deleted successfully');
});


