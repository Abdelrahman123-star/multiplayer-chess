import { useState, useRef, useEffect, useCallback } from "react";
import { Chess } from "chess.js";
import { getSocket } from "../services/socket";

export function usePremoves(chess, playerColor, gameDataRef, userRef, playSound, getMoveSound, gameId) {
    const [premoves, setPremoves] = useState([]);
    const premovesRef = useRef([]);
    const [showAnimations, setShowAnimations] = useState(true);

    const clearPremoves = useCallback(() => {
        premovesRef.current = [];
        setPremoves([]);
        setShowAnimations(false);
        setTimeout(() => setShowAnimations(true), 50);
    }, []);

    const addPremove = useCallback((source, target, piece) => {
        // piece is e.g. { color: 'w', type: 'p' } or just custom string
        let pieceStr = "";
        if (typeof piece === 'string') {
            pieceStr = piece; // "wP"
        } else if (piece.color && piece.type) {
            pieceStr = `${piece.color}${piece.type.toUpperCase()}`;
        } else if (piece.pieceType) {
            pieceStr = piece.pieceType;
        }

        premovesRef.current.push({
            sourceSquare: source,
            targetSquare: target,
            pieceType: pieceStr
        });
        setPremoves([...premovesRef.current]);
        playSound('premove');
    }, [playSound]);

    // Attempt to execute premove when turn changes
    // This needs to be called by the socket update or a dedicated effect monitoring turn
    const attemptPremove = useCallback(() => {
        if (premovesRef.current.length === 0) return;

        const currentTurn = chess.turn(); // 'w' or 'b'

        // Derive color from refs to avoid stale closure issues
        let myColorChar = null;
        if (gameDataRef.current && userRef.current) {
            const myId = String(userRef.current.id);
            const whiteId = String(gameDataRef.current.whitePlayerId);
            const blackId = String(gameDataRef.current.blackPlayerId);

            if (myId === whiteId) myColorChar = 'w';
            else if (myId === blackId) myColorChar = 'b';
        }

        // Check if it's my turn
        if (currentTurn !== myColorChar) return;

        const premove = premovesRef.current[0];
        premovesRef.current.splice(0, 1);
        // We DON'T update state here to avoid one render with ghost + one render without.
        // We'll update after the move execution or keep it in the ref.

        // Execute immediately or with very short delay
        try {
            // Use the actual chess instance, not a temporary one
            const premoveResult = chess.move({
                from: premove.sourceSquare,
                to: premove.targetSquare,
                promotion: "q",
            });

            if (premoveResult) {
                playSound(getMoveSound(premoveResult, true));
                const socket = getSocket();
                if (socket) {
                    socket.emit("make_move", {
                        gameId: gameId, // Changed from 'id' to 'gameId' to match existing prop
                        from: premove.sourceSquare,
                        to: premove.targetSquare,
                    });
                }
                // Now sync UI
                setPremoves([...premovesRef.current]);
            } else {
                throw new Error("Illegal move");
            }
        } catch (e) {
            playSound('illegal');
            clearPremoves();
        }
    }, [chess, gameId, getMoveSound, playSound, clearPremoves, gameDataRef, userRef]); // Updated dependency array

    return {
        premoves,
        setPremoves, // Expose if needed, but prefer add/clear
        premovesRef,
        addPremove,
        clearPremoves,
        attemptPremove,
        showAnimations,
        setShowAnimations
    };
}
