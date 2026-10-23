import { Router } from "express";
import '../../modules/auth/google.auth.js';
import passport from "passport";
import { deleteUser, loginuser, logoutUser, refreshSession } from "../controller/auth.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";

const authRouter = Router();

authRouter.get('/', (req, res) => {
  res.send(`<a href="/api/v1/auth/google">Login with Google</a>`);
});//this is only for testing purpose, remove it later after some amount frontend is ready

authRouter.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

authRouter.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/' }),
  loginuser
);
authRouter.post('/refresh', refreshSession);

authRouter.post('/logout', authenticate,logoutUser);
authRouter.delete('/delete', authenticate, deleteUser);


export default authRouter;
