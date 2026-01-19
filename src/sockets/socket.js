const jwt = require("jsonwebtoken");
const { Chess } = require("chess.js");

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const activeGames = {};
const gamePresence = {};

function initSocket(io) {
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth.token;
            if (!token) return next(new Error("No token"));

            const payload = jwt.verify(token, process.env.JWT_SECRET);
            socket.user = payload; // { userId, role }
            next();
        } catch {
            next(new Error("Invalid token"));
        }
    });

    io.on("connection", (socket) => {
        console.log("🔌 User connected:", socket.user.userId);

        /* ======================
           JOIN GAME
        ====================== */
        socket.on("join_game", async ({ gameId }) => {
            const room = `game_${gameId}`;
            socket.join(room);

            if (!gamePresence[room]) gamePresence[room] = new Set();
            gamePresence[room].add(socket.user.userId);

            io.to(room).emit("presence_update", {
                players: Array.from(gamePresence[room]),
            });

            if (!activeGames[room]) {
                const game = await prisma.game.findUnique({
                    where: { id: Number(gameId) },
                });

                const chess = new Chess(
                    game.fen === "start" ? undefined : game.fen
                );
                activeGames[room] = chess;
            }
        });

        /* ======================
           MAKE MOVE (SECURE)
        ====================== */
        socket.on("make_move", async ({ gameId, from, to }) => {
            const room = `game_${gameId}`;
            const userId = socket.user.userId;
            const chess = activeGames[room];

            if (!chess) {
                return socket.emit("move_error", "Game not loaded");
            }

            const game = await prisma.game.findUnique({
                where: { id: Number(gameId) },
            });

            if (!game || game.status !== "ACTIVE") {
                return socket.emit("move_error", "Game not active");
            }

            /* ======================
               PLAYER CHECK
            ====================== */
            const isWhite = userId === game.whitePlayerId;
            const isBlack = userId === game.blackPlayerId;

            if (!isWhite && !isBlack) {
                return socket.emit("move_error", "Spectators cannot move");
            }

            /* ======================
               TURN CHECK
            ====================== */
            const turn = chess.turn(); // 'w' or 'b'

            if (turn === "w" && !isWhite) {
                return socket.emit("move_error", "Not your turn");
            }

            if (turn === "b" && !isBlack) {
                return socket.emit("move_error", "Not your turn");
            }

            /* ======================
               APPLY MOVE
            ====================== */
            try {
                const move = chess.move({
                    from,
                    to,
                    promotion: "q",
                });

                if (!move) {
                    return socket.emit("move_error", "Illegal move");
                }

                // SAVE MOVE TO DB
                try {
                    await prisma.move.create({
                        data: {
                            gameId: Number(gameId),
                            from: move.from,
                            to: move.to,
                            notation: move.san,
                            moveNumber: chess.history().length,
                        },
                    });
                } catch (dbErr) {
                    console.error("❌ Failed to save move:", dbErr);
                }

                await prisma.game.update({
                    where: { id: Number(gameId) },
                    data: { fen: chess.fen() },
                });

                io.to(room).emit("game_update", {
                    fen: chess.fen(),
                    lastMove: move,
                });
            } catch (err) {
                socket.emit("move_error", "Move failed");
            }

            /* ======================
               CHECK GAME END
            ====================== */
            let winnerId = null;
            let endReason = null;

            if (chess.isCheckmate()) {
                const loserTurn = chess.turn(); // 'w' or 'b'
                winnerId =
                    loserTurn === "w"
                        ? game.blackPlayerId
                        : game.whitePlayerId;

                endReason = "CHECKMATE";
            }

            if (chess.isDraw()) {
                endReason = "DRAW";
            }

            if (endReason) {
                await prisma.game.update({
                    where: { id: Number(gameId) },
                    data: {
                        status: "FINISHED",
                        winnerId,
                        endReason,
                        fen: chess.fen(),
                    },
                });

                io.to(room).emit("game_over", {
                    winnerId,
                    endReason,
                    fen: chess.fen(),
                });

                return; // 🚨 VERY IMPORTANT
            }
        });

        /* ======================
           RESIGN
        ====================== */
        socket.on("resign", async ({ gameId }) => {
            const userId = socket.user.userId;
            const game = await prisma.game.findUnique({ where: { id: Number(gameId) } });

            if (!game || game.status !== "ACTIVE") return;
            if (userId !== game.whitePlayerId && userId !== game.blackPlayerId) return;

            const winnerId = userId === game.whitePlayerId ? game.blackPlayerId : game.whitePlayerId;

            await prisma.game.update({
                where: { id: Number(gameId) },
                data: {
                    status: "FINISHED",
                    winnerId: winnerId,
                    endReason: "RESIGN", // Fixed from RESIGNATION
                },
            });

            io.to(`game_${gameId}`).emit("game_over", {
                winnerId,
                endReason: "RESIGN",
            });
        });

        /* ======================
           DRAW OFFER & ACCEPT
        ====================== */
        socket.on("offer_draw", ({ gameId }) => {
            // Relay offer to opponent
            socket.to(`game_${gameId}`).emit("draw_offered");
        });

        socket.on("accept_draw", async ({ gameId }) => {
            const userId = socket.user.userId;
            const game = await prisma.game.findUnique({ where: { id: Number(gameId) } });

            if (!game || game.status !== "ACTIVE") return;
            if (userId !== game.whitePlayerId && userId !== game.blackPlayerId) return;

            await prisma.game.update({
                where: { id: Number(gameId) },
                data: {
                    status: "FINISHED",
                    endReason: "DRAW",
                },
            });

            io.to(`game_${gameId}`).emit("game_over", {
                winnerId: null,
                endReason: "DRAW",
            });
        });

        /* ======================
           END GAME DUE TO DISCONNECT
        ====================== */
        socket.on("end_game_disconnect", async ({ gameId, winnerId }) => {
            try {
                const game = await prisma.game.findUnique({
                    where: { id: Number(gameId) },
                });

                if (!game || game.status !== "ACTIVE") {
                    return;
                }

                // Update game status
                await prisma.game.update({
                    where: { id: Number(gameId) },
                    data: {
                        status: "FINISHED",
                        winnerId: Number(winnerId),
                        endReason: "TIMEOUT", // Using TIMEOUT for disconnect
                    },
                });

                // Emit game over
                io.to(`game_${gameId}`).emit("game_over", {
                    winnerId: Number(winnerId),
                    endReason: "TIMEOUT",
                });

                console.log(`🏁 Game ${gameId} ended due to disconnect. Winner: ${winnerId}`);
            } catch (err) {
                console.error("❌ Error ending game due to disconnect:", err);
            }
        });

        socket.on("disconnect", () => {
            for (const room in gamePresence) {
                if (gamePresence[room].has(socket.user.userId)) {
                    gamePresence[room].delete(socket.user.userId);
                    io.to(room).emit("presence_update", {
                        players: Array.from(gamePresence[room]),
                    });
                }
            }
        });
    });
}

module.exports = initSocket;
