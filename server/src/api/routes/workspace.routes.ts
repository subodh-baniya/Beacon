import { Router } from 'express';
import { getServiceStatus, getWorkspaceProfile } from '../controller/workspace.controller.js';
import { authenticate } from '../../middleware/auth.middleware.js';

const workspaceRouter = Router();
workspaceRouter.get('/profile', authenticate, getWorkspaceProfile);
workspaceRouter.get('/services', authenticate, getServiceStatus);

export default workspaceRouter;
