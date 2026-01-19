import { useState, useRef, useCallback, useEffect } from "react";
import { Chess } from "chess.js";
import { fenStringToPositionObject } from "react-chessboard";

export function useChessGame(gameDataRef, playSound, getMoveSound, onCapture) {
    const chessRef = useRef(new Chess());
    const [chessPosition, setChessPosition] = useState("start");
    const [moveHistory, setMoveHistory] = useState([]); // Array of SAN moves
    const [currentTurn, setCurrentTurn] = useState("w");
    const [fen, setFen] = useState("start");

    // Visuals: King Check
    const [kingSquareStyle, setKingSquareStyle] = useState({});

    const updateKingCheckStyle = useCallback(() => {
        if (chessRef.current.inCheck()) {
            const turn = chessRef.current.turn(); // 'w' or 'b'
            const board = chessRef.current.board();

            // Find the king of the current turn
            for (let row = 0; row < 8; row++) {
                for (let col = 0; col < 8; col++) {
                    const piece = board[row][col];
                    if (piece && piece.type === 'k' && piece.color === turn) {
                        const squareWithKing = String.fromCharCode(97 + col) + (8 - row);
                        return {
                            [squareWithKing]: {
                                background: "radial-gradient(circle, rgba(255,0,0,0.8) 0%, rgba(255,0,0,0.4) 50%, rgba(255,0,0,0) 100%)",
                                boxShadow: "inset 0 0 10px 2px rgba(255,0,0,0.6)" // Extra glow
                            }
                        };
                    }
                }
            }
        }
        return {};
    }, []);

    const safeGameMutate = useCallback((modify) => {
        setChessPosition((oldPos) => {
            const tempChess = new Chess(oldPos === "start" ? undefined : oldPos);
            const result = modify(tempChess);
            return result ? tempChess.fen() : oldPos; // If mutation fails, keep old
        });
    }, []);

    const makeMove = useCallback((move) => {
        try {
            const result = chessRef.current.move(move);
            if (result) {
                const sound = getMoveSound(result, true); // isSelf = true (local action)
                playSound(sound);

                setChessPosition(chessRef.current.fen());
                setMoveHistory(chessRef.current.history());
                setCurrentTurn(chessRef.current.turn());
                return result;
            }
        } catch (e) {
            playSound('illegal');
        }
        return null;
    }, [getMoveSound, playSound]);

    const loadGame = useCallback((fen) => {
        chessRef.current.load(fen);
        setChessPosition(fen);
        setMoveHistory(chessRef.current.history());
        setCurrentTurn(chessRef.current.turn());
    }, []);

    // Also need to expose raw chess instance sometimes or position object
    const positionObject = fenStringToPositionObject(chessPosition, 8, 8);
    const styles = updateKingCheckStyle();

    return {
        chess: chessRef.current,
        chessPosition,
        setChessPosition,
        moveHistory,
        setMoveHistory,
        currentTurn,
        setCurrentTurn,
        makeMove,
        loadGame,
        positionObject,
        kingSquareStyle: styles
    };
}
