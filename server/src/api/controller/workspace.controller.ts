import { UserService } from '../../services/user.service.js';
import { apiResponse } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asynchandler.js';

export const getWorkspaceProfile = asyncHandler(async (req: any, res: any) => {
  const result = await UserService.getWorkspaceProfile(req.user);
  return apiResponse(res, 200, 'Workspace profile loaded', result);
});

export const getServiceStatus = asyncHandler(async (_req: any, res: any) => {
  // Google APIs return 401 without user consent; that still confirms the upstream service is reachable.
  const check = async (url: string) => {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
      return response.ok || response.status === 401 || response.status === 403;
    } catch {
      return false;
    }
  };
  const [drive, calendar] = await Promise.all([
    check('https://www.googleapis.com/drive/v3/about?fields=user'),
    check('https://www.googleapis.com/calendar/v3/users/me/calendarList'),
  ]);
  return apiResponse(res, 200, 'Google service availability', { drive, calendar });
});
