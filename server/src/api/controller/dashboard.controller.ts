import { asyncHandler } from "../../utils/asynchandler.js";
import { apiResponse } from "../../utils/apiResponse.js";
import { getDashboardData } from "../../modules/dashboard/dashboard.service.js";

export const getDashboard = asyncHandler(async (req: any, res: any) => {
  const userId = req.user?.userId;
  const email = req.user?.email;
  if (!userId || !email) return apiResponse(res, 401, "Authentication is required");
  const dashboard = await getDashboardData(userId, email);
  return apiResponse(res, 200, "Dashboard retrieved successfully", dashboard);
});
