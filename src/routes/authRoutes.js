const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const passport = require("../config/passport");

// ---------------- NORMAL AUTH ----------------
router.post("/signup", authController.signup);
router.post("/login", authController.login);
// ---------------- GOOGLE OAUTH ----------------
// Step 1: Redirect to Google
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));

// Step 2: Google callback
router.get(
    "/google/callback",
    passport.authenticate("google", { session: false, failureRedirect: "/auth/google/failure" }),
    authController.googleCallback
);

// Failure route
router.get("/google/failure", (req, res) => {
    res.status(401).send("Google login failed");
});

// ---------------- PROFILE ----------------
const authMiddleware = require("../middlewares/authMiddleware");
router.get("/me", authMiddleware, authController.getMe);
router.get("/profile/:id", authController.getProfile);


module.exports = router;
