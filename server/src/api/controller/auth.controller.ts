import { redisClient } from '../../config/redis.config.js';
import { UserService } from '../../modules/auth/user.service.js';
import { hashToken } from '../../services/token.service.js';
import { getUserById } from '../../modules/auth/user.repository.js';
import { apiResponse } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asynchandler.js';
const options = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 15 * 24 * 60 * 60 * 1000 
}
export const loginuser = asyncHandler(async (req:any,res:any) => {
    const user = req.user;
    if (!user) {
        return apiResponse(res, 400, 'User information is missing in the request');
    }
  const tokens = await UserService.loginSuccess(user);
  if (!tokens) {
    return apiResponse(res, 500, 'Failed to generate tokens');
  }
  res.cookie('refreshToken', tokens.refreshToken, options);
  await redisClient.set(`session:${user.id}`, hashToken(tokens.refreshToken), 'EX', 15 * 24 * 60 * 60); 
  const code=hashToken(tokens.accessToken);
  await redisClient.set(`accessToken:${code}:${user.id}`, tokens.accessToken, 'EX', 15 * 60);
  // return apiResponse(res, 200, 'Login successful', { user:user,accessToken: tokens.accessToken,successUrl:`${process.env.CLIENT_URL}/dashboard` });
 res.redirect(`${process.env.CLIENT_URL}/dashboard?accessToken=${code}?userId=${user.id}`);

})


export const getCurrentUser = asyncHandler(async (req: any, res: any) => {
  const userId = req.user?.userId;
  if (!userId) return apiResponse(res, 401, 'Authentication is required');

  const user = await getUserById(userId);
  if (!user) return apiResponse(res, 404, 'User not found');

  // Return only fields needed by the client; database credentials stay private.
  return apiResponse(res, 200, 'Profile retrieved successfully', {
    id: user.id,
    name: user.username,
    email: user.email,
    image: null,
    createdAt: user.createdAt,
  });
});

export const getAccessToken = asyncHandler(async (req:any,res:any) => {
  const userId=req.query.userId as string;
  const code=req.query.accessToken as string;
  if (!code) {
    return apiResponse(res, 400, 'Authorization code is required');
  }
  if (!userId) {
    return apiResponse(res, 400, 'User ID is required');
  }
  const accessToken = await redisClient.get(`accessToken:${code}:${userId}`);
  if (!accessToken) {
    return apiResponse(res, 404, 'Access token not found or expired');
  }
  return apiResponse(res, 200, 'Access token retrieved successfully', { accessToken });

})

export const logoutUser = asyncHandler(async (req:any,res:any) => {
  const userId = req.user?.userId;
  // Remove t
  // he active refresh session so the HTTP-only cookie can no longer be used.
  if (!userId) {
    return apiResponse(res, 400, 'User ID is required');
  }
  await UserService.logout(userId);
  res.clearCookie('refreshToken', options);
  return apiResponse(res, 200, 'Logout successful');
});

export const deleteUser = asyncHandler(async (req:any,res:any) => {
  const userId = req.user?.userId;
  if (!userId) {
    return apiResponse(res, 400, 'User ID is required');
  }
  await UserService.deleteUser(userId);
  res.clearCookie('refreshToken', options);
  return apiResponse(res, 200, 'User deleted successfully');
});

export const refreshToken = asyncHandler(async (req:any,res:any) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    return apiResponse(res, 400, 'Refresh token is required');
  }
  try {
    const tokens = await UserService.getrefreshedToken(refreshToken);
    if (!tokens) {
      res.clearCookie('refreshToken', options);
      return res.status(401).json({ message: 'Invalid refresh token' });
    }
    res.cookie('refreshToken', tokens.newRefreshToken, options);
    return apiResponse(res, 200, 'Token refreshed successfully', { accessToken: tokens.newAccessToken });
  } catch (error:any) {
    res.clearCookie('refreshToken', options);
    return res.status(401).json({ message: error.message });
  }
});


