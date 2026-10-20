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
import './modules/auth/google.auth.js';

app.get('/', (req, res) => {
  res.send(`<a href="/auth/google">Login with Google</a>`);
});

app.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

app.get('/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/login' }),
  (req, res) => {
    
  }
);


export default app;