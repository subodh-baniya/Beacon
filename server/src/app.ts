import 'dotenv/config';
import express, { type ErrorRequestHandler } from 'express';
import { apiResponse } from './utils/apiResponse.js';
import cookieParser from 'cookie-parser';
import passport from 'passport';
import cors from 'cors';
import 'dotenv/config';

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

app.use(express.static('./public'));
app.use(cookieParser());
app.set('trust proxy', 1);

import './config/redis.config.js';


import authRouter from './api/routes/auth.routes.js';
import userRouter from './api/routes/user.routes.js';
import dashboardRouter from './api/routes/dashboard.routes.js';
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/dashboard', dashboardRouter);

import { projectsRouter } from './api/routes/projects.routes.js';
app.use('/api/v1/projects', projectsRouter);

import { invitationRouter } from './api/routes/invitation.routes.js';
app.use('/api/v1/invitations', invitationRouter);

import { googleRouter}  from './integration/routes/google.oauth.routes.js';
import googleDriveRouter from './integration/routes/google.drive.routes.js';
import googleUserIntegrationRouter from './integration/routes/google.user-integration.routes.js';
app.use('/api/v1/integrations/google', googleRouter);
import { googleDataRouter } from './integration/routes/google.data.routes.js';
app.use('/api/v1/integrations/google', googleDataRouter);

import { githubRouter } from './integration/routes/github.routes.js';
app.use('/api/v1/integrations/github', githubRouter);
app.use('/api/v1', googleDriveRouter);
app.use('/api/v1', googleUserIntegrationRouter);

const apiErrorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const statusCode = typeof error === 'object' && error !== null && 'status' in error
    && typeof error.status === 'number' && error.status >= 400 && error.status < 600
    ? error.status
    : 500;
  const message = statusCode < 500 && error instanceof Error
    ? error.message
    : 'The request could not be completed';
  return apiResponse(res, statusCode, message);
};

app.use(apiErrorHandler);


export default app;
