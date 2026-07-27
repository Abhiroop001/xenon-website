import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { UserModel } from '../models/User.model.js';

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env['GOOGLE_CLIENT_ID'] || '',
      clientSecret: process.env['GOOGLE_CLIENT_SECRET'] || '',
      callbackURL: process.env['GOOGLE_CALLBACK_URL'] || 'http://localhost:8080/api/v1/auth/google/callback',
      scope: ['profile', 'email'],
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) {
          return done(new Error('Google profile does not contain an email.'), false);
        }

        let user = await UserModel.findOne({
          $or: [{ googleId: profile.id }, { email: email.toLowerCase() }],
        });

        if (user) {
          // If user logged in with email but now uses google, link the account
          if (!user.googleId) {
            user.googleId = profile.id;
            user.authProvider = 'google';
            user.isEmailVerified = true;
            await user.save();
          }
          return done(null, user);
        }

        // New user
        user = await UserModel.create({
          googleId: profile.id,
          fullName: profile.displayName || 'Google User',
          email: email.toLowerCase(),
          authProvider: 'google',
          isEmailVerified: true,
          avatarUrl: profile.photos?.[0]?.value,
          age: 18, // defaults required by schema
          phone: '',
          address: '',
        });

        return done(null, user);
      } catch (err) {
        return done(err, false);
      }
    }
  )
);

export default passport;
