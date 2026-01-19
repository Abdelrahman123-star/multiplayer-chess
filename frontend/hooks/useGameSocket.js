import { useEffect, useRef, useCallback } from "react";
import { connectSocket, disconnectSocket, getSocket } from "../services/socket";

export function useGameSocket(
    gameId,
    token,
    user,
    gameData,
    onExternalUpdate,
    onGameOver,
    onDrawOffered,
    attemptPremove,
    onConnectionChange, // (color, isConnected)
    onNewMessage,
    playSound,
    setOpponentDisconnected,
    setShowModal,
    setGameEnded,
    setWinner,
    setEndReason
) {
    const disconnectTimerRef = useRef(null);
    const hasJoinedRef = useRef(false);

    // Refs needed for socket callbacks
    const gameDataRef = useRef(gameData);
    const userRef = useRef(user);

    useEffect(() => { gameDataRef.current = gameData; }, [gameData]);
    useEffect(() => { userRef.current = user; }, [user]);

    // Cleanup timer on unmount
    useEffect(() => () => stopDisconnectTimer(), []);

    const stopDisconnectTimer = useCallback(() => {
        if (disconnectTimerRef.current) {
            clearInterval(disconnectTimerRef.current);
            disconnectTimerRef.current = null;
        }
    }, []);

    const handleGameOverEvent = useCallback(({ winnerId, endReason }) => {
        playSound('gameEnd');
        setGameEnded(true);
        setShowModal(true);
        stopDisconnectTimer();

        const myId = String(userRef.current?.id);
        const winnerIdStr = winnerId ? String(winnerId) : null;

        if (!winnerIdStr) setWinner("draw");
        else if (winnerIdStr === myId) setWinner("self");
        else setWinner("opponent");

        setEndReason(endReason || "Game finished");
        if (onGameOver) onGameOver({ winnerId, endReason });
    }, [playSound, stopDisconnectTimer, setGameEnded, setWinner, setEndReason, onGameOver]);

    useEffect(() => {
        if (!token || !gameId) return;

        const socket = connectSocket(token);

        socket.emit("join_game", { gameId });
        socket.emit("get_game_state", { gameId });

        const handleGameState = ({ fen }) => {
            onExternalUpdate(fen);
        };

        const handleGameUpdate = ({ fen, lastMove }) => {
            onExternalUpdate(fen, lastMove);
            attemptPremove();
        };

        const handlePresence = ({ players }) => {
            const currentGameData = gameDataRef.current;
            const currentUser = userRef.current;

            if (!currentUser || !currentGameData) return;

            const myId = String(currentUser.id);
            const whiteId = currentGameData.whitePlayerId ? String(currentGameData.whitePlayerId) : null;
            const blackId = currentGameData.blackPlayerId ? String(currentGameData.blackPlayerId) : null;

            // If the game hasn't fully formed (waiting for opponent to join for the first time), 
            // don't treat "empty" slot as a disconnection.
            if (!whiteId || !blackId) return;

            const opponentId = myId === whiteId ? blackId : whiteId;
            const opponentColor = myId === whiteId ? "black" : "white";

            if (!opponentId) return;

            const isOpponentConnected = players.map(String).includes(opponentId);

            setOpponentDisconnected(prev => {
                if (!isOpponentConnected && !prev) {
                    // Only show modal if game is active
                    // We need to know gameEnded state here. We can use a ref or pass the getter.
                    // For now, let's assume if it ended, UI won't care about this toggle.
                    // But wait, if they refresh, prev is false, so it sets true.
                    // Let's rely on GameRoom to control modal priorities or pass gameEndedRef.
                    if (onConnectionChange) onConnectionChange(opponentColor, false);
                    return true;
                } else if (isOpponentConnected && prev) {
                    playSound('gameStart');
                    stopDisconnectTimer();
                    if (onConnectionChange) onConnectionChange(opponentColor, true);
                    return false;
                }
                return prev;
            });
        };

        const handleNewMessage = (msg) => {
            if (onNewMessage) onNewMessage(msg);
        };

        socket.on("game_state", handleGameState);
        socket.on("game_update", handleGameUpdate);
        socket.on("presence_update", handlePresence);
        socket.on("game_over", handleGameOverEvent);
        socket.on("new_message", handleNewMessage);
        socket.on("draw_offered", () => {
            playSound('notify');
            onDrawOffered();
        });

        return () => {
            socket.off("game_state", handleGameState);
            socket.off("game_update", handleGameUpdate);
            socket.off("presence_update", handlePresence);
            socket.off("game_over", handleGameOverEvent);
            socket.off("new_message", handleNewMessage);
            socket.off("draw_offered");
            disconnectSocket();
            stopDisconnectTimer();
        };
    }, [
        token, gameId, onExternalUpdate, attemptPremove, playSound,
        stopDisconnectTimer, handleGameOverEvent, setOpponentDisconnected, setShowModal, onDrawOffered, onNewMessage, onConnectionChange
    ]);

    return {
        socketRef: { current: getSocket() }
    };
}
