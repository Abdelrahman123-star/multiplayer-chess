const { Chess } = require("chess.js");
const prisma = require("../config/prisma");

module.exports = function gameSocket(io, socket) {
    socket.on("join_game", async ({ gameId }) => {
        socket.join(`game_${gameId}`);
    });

    socket.on("make_move", async ({ gameId, from, to }) => {
        const moveLogId = `${from}->${to}`;
        console.log(`\n♟️ [SOCKET] Received make_move: Game ${gameId}, Move ${moveLogId}`);

        try {
            // LOGGING DEBUG INFO
            console.log("🔍 [SOCKET] Socket User Object:", socket.user);

            const userId = socket.user.userId; // FIXED: Access userId instead of id
            if (!userId) {
                console.error("❌ [SOCKET] User ID missing from socket.user!");
                return;
            }

            const id = parseInt(gameId, 10);
            if (isNaN(id)) {
                console.error(`❌ [SOCKET] Invalid gameId format: ${gameId}`);
                return;
            }

            // Load game
            const game = await prisma.game.findUnique({
                where: { id: id },
            });

            if (!game) {
                console.error(`❌ [SOCKET] Game ${id} not found in DB.`);
                return;
            }

            // Authorization
            if (userId !== game.whitePlayerId && userId !== game.blackPlayerId) {
                console.error(`❌ [SOCKET] Unauthorized: User ${userId} is not a player in game ${id}. (White: ${game.whitePlayerId}, Black: ${game.blackPlayerId})`);
                return;
            }

            // Load chess engine
            const chess = new Chess(game.fen === "start" ? undefined : game.fen);

            // Enforce turn
            const isWhiteTurn = chess.turn() === "w";
            const expectedPlayer = isWhiteTurn ? game.whitePlayerId : game.blackPlayerId;

            if (userId !== expectedPlayer) {
                console.warn(`⚠️ [SOCKET] Turn Mismatch: It's ${isWhiteTurn ? 'White' : 'Black'}'s turn (User ${expectedPlayer}), but User ${userId} tried to move.`);
                return;
            }

            // Attempt move
            const moveResult = chess.move({
                from,
                to,
                promotion: "q",
            });

            if (!moveResult) {
                console.error(`❌ [SOCKET] Invalid Move: ${moveLogId} is illegal for FEN: ${game.fen}`);
                return;
            }

            // Save move
            try {
                const savedMove = await prisma.move.create({
                    data: {
                        gameId: id,
                        from,
                        to,
                        notation: moveResult.san,
                        moveNumber: chess.history().length,
                    },
                });
                console.log(`✅ [SOCKET] Move Saved to DB: ID ${savedMove.id}, Notation ${savedMove.notation}`);
            } catch (dbErr) {
                console.error("❌ [SOCKET] DB Write Failed:", dbErr);
            }

            // Update game state
            await prisma.game.update({
                where: { id: id },
                data: {
                    fen: chess.fen(),
                    status: chess.isGameOver() ? "FINISHED" : "ACTIVE",
                    winnerId: chess.isCheckmate()
                        ? chess.turn() === "w"
                            ? game.blackPlayerId
                            : game.whitePlayerId
                        : null,
                },
            });
            console.log(`🔄 [SOCKET] Game State Updated. New FEN: ${chess.fen()}`);

            // Broadcast update
            io.to(`game_${gameId}`).emit("game_update", {
                fen: chess.fen(),
                move: moveResult,
            });
            console.log(`📡 [SOCKET] Update Broadcasted to room game_${gameId}\n`);

        } catch (err) {
            console.error("❌ [SOCKET] UNCAUGHT EXCEPTION in make_move:", err);
        }
    });
};
