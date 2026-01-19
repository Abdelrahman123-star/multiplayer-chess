// const express = require("express");
// const app = express();
// const authRoutes = require("./routes/authRoutes");
// const passport = require("./config/passport");
// const cookieSession = require("cookie-session");
// const cors = require("cors");

// const gameRoutes = require("./routes/gameRoutes");


// // Middleware
// app.use(express.json());

// // Cookie session middleware
// app.use(
//     cookieSession({
//         name: "session",
//         keys: [process.env.COOKIE_KEY],
//         maxAge: 24 * 60 * 60 * 1000, // 24 hours
//     }),
//     cors({
//         origin: "http://localhost:5173",
//         credentials: true,
//     })

// );

// // Initialize Passport
// app.use(passport.initialize());
// app.use(passport.session());

// // Health check route
// app.get("/", (req, res) => {
//     res.send("Chess API is running");
// });

// app.use("/games", gameRoutes);


// app.use("/auth", authRoutes);

// module.exports = app;


const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const initSocket = require("./sockets/socket");

const authRoutes = require("./routes/authRoutes");
const gameRoutes = require("./routes/gameRoutes");

const socketAuth = require("./middlewares/socketAuth");


const app = express();

/** MIDDLEWARE */
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true,
}));
app.use(express.json());

/** ROUTES */
app.use("/auth", authRoutes);
app.use("/games", gameRoutes);

/** HTTP SERVER (IMPORTANT)
 * Socket.IO must attach to the HTTP server, NOT app.listen
 */
const server = http.createServer(app);

/** SOCKET.IO SERVER */
const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173",
        methods: ["GET", "POST"],
    },
});

// Initialize socket
initSocket(io);
// Socket auth middleware
io.use(socketAuth);
/** SOCKET CONNECTION TEST */
io.on("connection", (socket) => {
    console.log(
        "🟢 Socket connected:",
        socket.id,
        "User:",
        socket.user.userId
    );

    socket.on("joinGame", ({ gameId }) => {
        socket.join(`game_${gameId}`);
        console.log(`♟️ User ${socket.user.userId} joined game ${gameId}`);
    });

    socket.on("disconnect", () => {
        console.log("🔴 Socket disconnected:", socket.id);
    });
});

/** START SERVER */
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});
