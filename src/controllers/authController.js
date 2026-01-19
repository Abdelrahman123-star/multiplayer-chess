const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");
require("dotenv").config();

// --------------------------- SIGNUP ---------------------------
exports.signup = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Check if user/email already exists
        const existingUser = await prisma.user.findFirst({
            where: { OR: [{ email }, { username }] },
        });
        if (existingUser) {
            return res.status(400).json({ message: "Username or email already exists" });
        }

        //  Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        //  Create new user in DB with default role USER
        const user = await prisma.user.create({
            data: {
                username,
                email,
                password: hashedPassword,
                role: "USER",
            },
        });

        // Respond with success
        res.status(201).json({ message: "User created successfully", userId: user.id });
    } catch (error) {
        console.error("Signup Error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// --------------------------- LOGIN ---------------------------
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        //  Find user by email
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return res.status(400).json({ message: "Invalid email" });

        //  Compare passwords
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: "Invalid password" });

        // Sign JWT token
        const token = jwt.sign(
            { userId: user.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        // Respond with token
        res.status(200).json({ token });
    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// ---------------- GOOGLE LOGIN ----------------
exports.googleCallback = (req, res) => {
    try {
        // User is attached to req by Passport
        const user = req.user;

        // Sign JWT
        const token = jwt.sign(
            { userId: user.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );

        // Log JWT for testing
        console.log("Google Login JWT:", token);

        const FRONTEND_URL = "http://localhost:5173";
        res.redirect(`${FRONTEND_URL}/oauth-success?token=${token}`);

    } catch (err) {
        console.error("Google callback error:", err);
        res.status(500).send("Something went wrong");
    }
};

// --------------------------- GET PROFILE ---------------------------
exports.getProfile = async (req, res) => {
    try {
        const userId = parseInt(req.params.id);

        // Get user with game counts
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                email: true,
                eloRating: true,
                _count: {
                    select: {
                        whiteGames: true,
                        blackGames: true,
                    },
                },
            },
        });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Format response
        res.status(200).json({
            id: user.id,
            username: user.username,
            email: user.email,
            eloRating: user.eloRating,
            gamesAsWhite: user._count.whiteGames,
            gamesAsBlack: user._count.blackGames,
        });
    } catch (error) {
        console.error("Get Profile Error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// --------------------------- GET ME ---------------------------
exports.getMe = async (req, res) => {
    try {
        const userId = req.user.userId;
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                email: true,
                eloRating: true,
            },
        });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.status(200).json(user);
    } catch (error) {
        console.error("Get Me Error:", error);
        res.status(500).json({ message: "Server error" });
    }
};
