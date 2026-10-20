import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { UserService } from '../../services/user.service.js';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID as string;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET as string;
const GOOGLE_CALLBACK_URL = process.env.GOOGLE_CALLBACK_URL as string;

if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_CALLBACK_URL) {
  throw new Error('Missing Google OAuth environment variables');
}

passport.use(new GoogleStrategy({
    clientID: GOOGLE_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
    callbackURL: GOOGLE_CALLBACK_URL
  },
  
  function(accessToken:string, refreshToken:string, profile:any, cb:Function) {
    const user={
        username: profile.displayName,
        email: profile.emails[0].value,
        provider: 'google',
        providerAccountId: profile.id,
        emailVerified: profile.emails[0].verified
    };
    UserService.createUser(user)
      .then((newUser) => {
        console.log('User created or retrieved:', newUser);
        cb(null, newUser);
      })
      .catch((err) => {
        cb(err);
      });
   
  }
));

