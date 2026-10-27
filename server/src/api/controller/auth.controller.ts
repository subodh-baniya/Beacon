import { redisClient } from '../../config/redis.config.js';
import { UserService } from '../../modules/auth/user.service.js';
import { apiResponse } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asynchandler.js';
const options = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000 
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
  res.cookie('refreshToken', tokens.refreshToken, options);
  redisClient.set(user.id, tokens.refreshToken, 'EX', 7 * 24 * 60 * 60); 
  return apiResponse(res, 200, 'Login successful', { user:user,accessToken: tokens.accessToken });

})

export const logoutUser = asyncHandler(async (req:any,res:any) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(400).json({ message: 'User ID is required' });
  }
  await UserService.logout(userId);
  res.clearCookie('refreshToken', options);
  return apiResponse(res, 200, 'Logout successful');
});

export const deleteUser = asyncHandler(async (req:any,res:any) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(400).json({ message: 'User ID is required' });
  }
  await UserService.deleteUser(userId);
  res.clearCookie('refreshToken', options);
  return apiResponse(res, 200, 'User deleted successfully');
});


