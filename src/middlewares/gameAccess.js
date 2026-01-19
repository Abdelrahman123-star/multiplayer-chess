const prisma = require("../config/prisma");

module.exports = async function gameAccess(req, res, next) {
    try {
        const userId = req.user.userId;
        const gameId = parseInt(req.params.id);

        const game = await prisma.game.findUnique({
            where: { id: gameId },
            include: {
                moves: {
                    orderBy: { moveNumber: "asc" },
                },
                whitePlayer: {
                    select: { id: true, username: true, eloRating: true }
                },
                blackPlayer: {
                    select: { id: true, username: true, eloRating: true }
                }
            },
        });

        if (!game) {
            return res.status(404).json({ message: "Game not found" });
        }

        const isPlayer =
            game.whitePlayerId === userId || game.blackPlayerId === userId;

        if (!isPlayer) {
            return res.status(403).json({ message: "Access denied" });
        }

        req.game = game; // attach game for later use
        next();
    } catch (error) {
        console.error("Game access error:", error);
        res.status(500).json({ message: "Authorization failed" });
    }
};
