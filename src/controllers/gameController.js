const prisma = require("../config/prisma");
const { Chess } = require("chess.js");

function loadGameChess(game) {
    const chess = new Chess();
    chess.load(game.fen);
    return chess;
}

exports.createGame = async (req, res) => {
    try {
        const userId = req.user.userId;
        const chess = new Chess();

        const game = await prisma.game.create({
            data: {
                whitePlayerId: userId,
                status: "WAITING",
                fen: chess.fen(),
            },
        });

        res.status(201).json(game);
    } catch (error) {
        console.error("Create game error:", error);
        res.status(500).json({ message: "Failed to create game" });
    }
};


exports.joinGame = async (req, res) => {
    try {
        const userId = req.user.userId;
        const gameId = parseInt(req.params.id);

        const game = await prisma.game.findUnique({
            where: { id: gameId },
        });

        if (!game) {
            return res.status(404).json({ message: "Game not found" });
        }

        if (game.status !== "WAITING") {
            return res.status(400).json({ message: "Game is not joinable" });
        }

        if (game.whitePlayerId === userId) {
            return res.status(400).json({ message: "You cannot join your own game" });
        }

        if (game.blackPlayerId) {
            return res.status(400).json({ message: "Game already has two players" });
        }

        const updatedGame = await prisma.game.update({
            where: { id: gameId },
            data: {
                blackPlayerId: userId,
                status: "ACTIVE",
            },
        });

        res.status(200).json(updatedGame);
    } catch (error) {
        console.error("Join game error:", error);
        res.status(500).json({ message: "Failed to join game" });
    }
};

exports.getOpenGames = async (req, res) => {
    try {
        const games = await prisma.game.findMany({
            where: {
                status: "WAITING",
                blackPlayerId: null,
            },
            select: {
                id: true,
                whitePlayerId: true,
                createdAt: true,
                whitePlayer: {
                    select: { username: true }
                }
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        res.json(games);
    } catch (err) {
        console.error("Get open games error:", err);
        res.status(500).json({ message: "Failed to fetch open games" });
    }
};
