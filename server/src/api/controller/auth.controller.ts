import { UserService } from '../../services/user.service.js';
import { apiResponse } from '../../utils/apiResponse.js';
const options = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
}
export const loginuser = async (req:any,res:any) => {
    const user = req.user;
    if (!user) {
        return res.status(401).json({ message: 'User not authenticated' });
    }
  const tokens = await UserService.loginSuccess(user);
  if (!tokens) {
    return res.status(500).json({ message: 'Failed to generate tokens' });
  }
  res.cookie('refreshToken', tokens.refreshToken, options);
  return apiResponse(res, 200, 'Login successful', { user:user,accessToken: tokens.accessToken });


}