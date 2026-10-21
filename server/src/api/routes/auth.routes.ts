import { Router } from "express";
import '../../modules/auth/google.auth.js';
import passport from "passport";
import { loginuser } from "../controller/auth.controller.js";

const authRouter = Router();

authRouter.get('/', (req, res) => {
  res.send(`<a href="/api/v1/auth/google">Login with Google</a>`);
});//this is only for testing purpose, remove it later after some amount frontend is ready

authRouter.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

authRouter.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login' }),
  loginuser
);



export default authRouter;
