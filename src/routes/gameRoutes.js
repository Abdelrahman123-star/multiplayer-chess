const express = require("express");
const router = express.Router();
const gameController = require("../controllers/gameController");
const authMiddleware = require("../middlewares/authMiddleware");


const gameAccess = require("../middlewares/gameAccess");

router.post("/", authMiddleware, gameController.createGame);
router.get("/open", authMiddleware, gameController.getOpenGames);
router.post("/:id/join", authMiddleware, gameController.joinGame);


router.get("/:id", authMiddleware, gameAccess, (req, res) => {
    res.json({ message: "You are allowed", game: req.game });
});



module.exports = router;
