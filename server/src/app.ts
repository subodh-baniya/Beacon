import 'dotenv/config';
import express from 'express';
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
app.use('/api/v1/auth', authRouter);

import { projectsRouter } from './api/routes/projects.routes.js';
app.use('/api/v1/projects', projectsRouter);

import { invitationRouter } from './api/routes/invitation.routes.js';
app.use('/api/v1/invitations', invitationRouter);

import { googleOAuthRouter } from './integration/google.oauth.routes.js';
app.use('/api/v1/integrations/google', googleOAuthRouter);


export default app;
