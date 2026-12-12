import { Router } from 'express';
import authenticate from '../../middleware/auth.middleware.js';
import { getCurrentUser } from '../controller/auth.controller.js';

const userRouter = Router();
userRouter.get('/me', authenticate, getCurrentUser);

export default userRouter;
