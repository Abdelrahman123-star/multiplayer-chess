const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const prisma = require("./prisma");
require("dotenv").config();

// Serialize/deserialize (required by Passport)
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser((id, done) => done(null, id));

// Google OAuth Strategy
passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL: process.env.GOOGLE_CALLBACK_URL,
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                // Find user by email
                let user = await prisma.user.findUnique({
                    where: { email: profile.emails[0].value },
                });

                // If not found → create new user
                if (!user) {
                    user = await prisma.user.create({
                        data: {
                            username: `${profile.displayName.replace(/\s/g, "")}_${profile.id}`,
                            email: profile.emails[0].value,
                            password: "", // no password for OAuth
                            role: "USER",
                        },
                    });
                }

                // Pass user to controller
                done(null, user);
            } catch (err) {
                done(err, null);
            }
        }
    )
);

module.exports = passport;
