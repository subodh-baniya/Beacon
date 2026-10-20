import { Router } from "express";
import '../../modules/auth/google.auth.js';
import passport from "passport";

const authRouter = Router();

authRouter.get('/', (req, res) => {
  res.send(`<a href="/api/v1/auth/google">Login with Google</a>`);
});

authRouter.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

authRouter.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login' }),
  (req, res) => {
    res.json({ message: 'Login successful', user: req.user });
  }
);

export default authRouter;
