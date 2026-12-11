import { Router } from "express";
import authenticate from "../../middleware/auth.middleware.js";
import { getDashboard } from "../controller/dashboard.controller.js";

const dashboardRouter = Router();
dashboardRouter.get("/", authenticate, getDashboard);

export default dashboardRouter;
