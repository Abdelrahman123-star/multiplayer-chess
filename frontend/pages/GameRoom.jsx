import { useParams } from "react-router-dom";
import { useEffect, useRef, useState, useContext, useCallback, useMemo } from "react";
import { Chessboard } from "react-chessboard";
import { Chess } from "chess.js";
import { getGame } from "../services/gameService";
import { getSocket } from "../services/socket";
import { AuthContext } from "../services/AuthContext";
import { decodeToken } from "../utils/jwt";
import { FaFlag } from "react-icons/fa";

import Header from "../components/Header";

import "../css/common.css";
import "../css/gameroom.css";

// Hooks
import { useGameAudio } from "../hooks/useGameAudio";
import { useChessGame } from "../hooks/useChessGame";
import { usePremoves } from "../hooks/usePremoves";
import { useGameSocket } from "../hooks/useGameSocket";

// Mock Data for Chat (Frontend Only)
const MOCK_CHAT = [];

export default function GameRoom() {
    const { id } = useParams();
    const { token } = useContext(AuthContext);
    const user = useMemo(() => token ? decodeToken(token) : null, [token]);

    // --- State ---
    const [gameData, setGameData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [opponentDisconnected, setOpponentDisconnected] = useState(false);
    const [gameEnded, setGameEnded] = useState(false);
    const [winner, setWinner] = useState(null);
    const [endReason, setEndReason] = useState(null);
    const [disconnectTimer, setDisconnectTimer] = useState(30);

    // Refs
    const gameDataRef = useRef(null);
    const userRef = useRef(null);
    const timerIntervalRef = useRef(null);

    // V2 UI State
    const [chatMessages, setChatMessages] = useState(MOCK_CHAT);
    const [chatInput, setChatInput] = useState("");
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [playerColor, setPlayerColor] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [drawOfferedToMe, setDrawOfferedToMe] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);

    // Right Click Visuals
    const [rightClickedSquares, setRightClickedSquares] = useState({});

    // Keep refs synced
    useEffect(() => { gameDataRef.current = gameData; }, [gameData]);
    useEffect(() => { userRef.current = user; }, [user]);

    // --- Hooks ---
    const { playSound, getMoveSound, safePlaySound } = useGameAudio();

    const {
        chess,
        chessPosition,
        moveHistory,
        currentTurn,
        makeMove,
        loadGame,
        positionObject,
        kingSquareStyle
    } = useChessGame(gameDataRef, playSound, getMoveSound);

    const {
        premoves,
        addPremove,
        clearPremoves,
        attemptPremove,
        showAnimations,
        setShowAnimations
    } = usePremoves(chess, playerColor, gameDataRef, userRef, playSound, getMoveSound, id);

    // Callbacks for Socket Hook
    const handleExternalUpdate = useCallback((fen, move) => {
        if (move) {
            try {
                const result = chess.move(move);
                if (result) {
                    playSound(getMoveSound(result, false));
                } else {
                    playSound('moveOpponent');
                }
                loadGame(chess.fen()); // This syncs state
            } catch (e) {
                console.warn("External move error", e);
                // Fallback
                loadGame(fen);
            }
        } else {
            loadGame(fen);
            safePlaySound();
        }
    }, [chess, loadGame, playSound, getMoveSound, safePlaySound]);

    const handleGameOver = useCallback(({ winnerId, endReason }) => {
        // Logic handled in hook
    }, []);

    const handleDrawOffered = useCallback(() => setDrawOfferedToMe(true), []);

    const handleConnectionChange = useCallback((color, isConnected) => {
        const colorTitle = color.charAt(0).toUpperCase() + color.slice(1);
        if (!isConnected) {
            setChatMessages(prev => [...prev, {
                sender: "System",
                text: `${colorTitle} player disconnected. Game ends in 30s.`,
                type: "system",
                isTimer: true,
                targetColor: colorTitle
            }]);
        } else {
            // Remove timer message and add reconnected
            setChatMessages(prev => {
                const filtered = prev.filter(m => !m.isTimer);
                return [...filtered, {
                    sender: "System",
                    text: `${colorTitle} player reconnected.`,
                    type: "system"
                }];
            });
        }
    }, []);

    // Timer Logic Effect
    useEffect(() => {
        if (opponentDisconnected) {
            setDisconnectTimer(30);
            timerIntervalRef.current = setInterval(() => {
                setDisconnectTimer(prev => {
                    const next = prev - 1;
                    if (next <= 0) {
                        clearInterval(timerIntervalRef.current);
                        return 0;
                    }

                    setChatMessages(chatPrev => chatPrev.map(msg => {
                        if (msg.isTimer) {
                            return { ...msg, text: `${msg.targetColor} player disconnected. Game ends in ${next}s.` };
                        }
                        return msg;
                    }));

                    return next;
                });
            }, 1000);
        } else {
            clearInterval(timerIntervalRef.current);
            setDisconnectTimer(30);
        }
        return () => clearInterval(timerIntervalRef.current);
    }, [opponentDisconnected]);

    const handleNewMessage = useCallback((msg) => {
        setChatMessages(prev => [...prev, {
            sender: msg.sender || "Opponent",
            text: msg.text,
            type: msg.senderId === user?.id ? "self" : "opponent"
        }]);
    }, [user?.id]);

    useGameSocket(
        id,
        token,
        user,
        gameData,
        handleExternalUpdate,
        handleGameOver,
        handleDrawOffered,
        attemptPremove,
        handleConnectionChange,
        handleNewMessage,
        playSound,
        setOpponentDisconnected,
        setShowModal,
        setGameEnded,
        setWinner,
        setEndReason
    );

    const handleSendMessage = () => {
        if (!chatInput.trim()) return;
        const socket = getSocket();
        if (socket) {
            const msgData = {
                gameId: id,
                text: chatInput,
                sender: user?.username || "Player",
                senderId: user?.id
            };
            socket.emit("send_message", msgData);

            // Add locally so it doesn't "disappear" if server broadcast is slow
            setChatMessages(prev => [...prev, {
                sender: "Me",
                text: chatInput,
                type: "self"
            }]);

            setChatInput("");
        }
    };

    // --- Load Initial Game Data ---
    useEffect(() => {
        async function fetchGame() {
            try {
                const data = await getGame(id);
                setGameData(data);

                if (data.moves && data.moves.length > 0) {
                    const newChess = new Chess();
                    data.moves.forEach(m => {
                        try { newChess.move({ from: m.from, to: m.to, promotion: 'q' }); } catch (e) { }
                    });
                    loadGame(newChess.fen());
                } else if (data.fen && data.fen !== "start") {
                    loadGame(data.fen);
                }

                if (data.winnerId || data.endReason) {
                    setGameEnded(true);
                    setEndReason(data.endReason);
                    const myId = String(user?.id);
                    if (!data.winnerId) setWinner("draw");
                    else if (String(data.winnerId) === myId) setWinner("self");
                    else setWinner("opponent");
                }

                setLoading(false);
            } catch (e) {
                console.error("Load failed", e);
                setLoading(false);
            }
        }
        fetchGame();
    }, [id, loadGame, user]);

    useEffect(() => {
        if (user && gameData) {
            if (String(user.id) === String(gameData.whitePlayerId)) setPlayerColor("white");
            else if (String(user.id) === String(gameData.blackPlayerId)) setPlayerColor("black");
        }
    }, [user, gameData]);

    // --- Handlers ---
    const onSquareRightClick = (square) => {
        if (premoves.length > 0) {
            clearPremoves();
            return;
        }
        setRightClickedSquares(prev => ({
            ...prev,
            [square]: prev[square] ? undefined : { backgroundColor: "rgba(255, 0, 0, 0.4)" }
        }));
    };

    const onPieceDrop = ({ sourceSquare, targetSquare, piece }) => {
        if (!targetSquare || sourceSquare === targetSquare) return false;

        const turn = chess.turn();
        const pieceColor = piece.pieceType[0];

        if (pieceColor !== turn) {
            addPremove(sourceSquare, targetSquare, piece);
            return true;
        }

        const result = makeMove({
            from: sourceSquare,
            to: targetSquare,
            promotion: "q"
        });

        if (result) {
            const socket = getSocket();
            socket.emit("make_move", { gameId: id, from: sourceSquare, to: targetSquare });
            return true;
        }

        return false;
    };

    const canDragPiece = ({ piece }) => {
        if (!playerColor) return false;
        return piece.pieceType[0] === playerColor[0];
    };

    // Derived Styles & Position
    const { displayPosition, squareStyles } = useMemo(() => {
        const styles = { ...rightClickedSquares, ...kingSquareStyle };
        const pos = { ...positionObject };

        premoves.forEach(p => {
            const sourcePiece = pos[p.sourceSquare];
            if (sourcePiece) {
                delete pos[p.sourceSquare];
                pos[p.targetSquare] = sourcePiece;
                styles[p.sourceSquare] = { backgroundColor: "rgba(255,0,0,0.25)" };
                styles[p.targetSquare] = { backgroundColor: "rgba(255,0,0,0.25)" };
            }
        });

        return { displayPosition: pos, squareStyles: styles };
    }, [positionObject, premoves, rightClickedSquares, kingSquareStyle]);

    // Actions
    const handleResign = () => {
        setConfirmAction({
            type: 'resign',
            message: "Are you sure you want to resign?",
            onConfirm: () => {
                getSocket()?.emit("resign", { gameId: id });
                setConfirmAction(null);
            }
        });
    };

    const handleOfferDraw = () => {
        setConfirmAction({
            type: 'draw',
            message: "Offer a draw to your opponent?",
            onConfirm: () => {
                getSocket()?.emit("offer_draw", { gameId: id });
                setConfirmAction(null);
            }
        });
    };

    const handleAcceptDraw = () => {
        getSocket()?.emit("accept_draw", { gameId: id });
    };

    const claimVictory = useCallback(() => {
        getSocket()?.emit("claim_disconnect_victory", { gameId: id });
    }, [id]);

    // Effect to auto-open modal and handle timer end
    useEffect(() => {
        if (gameEnded) {
            setShowModal(true);
        } else if (opponentDisconnected) {
            setShowModal(true);
        } else {
            // Only auto-close if we were showing a disconnection modal
            setShowModal(false);
        }
    }, [gameEnded, opponentDisconnected]);

    // Timer Logic Effect (Revised)
    useEffect(() => {
        if (opponentDisconnected && !gameEnded) {
            setDisconnectTimer(30);
            const timer = setInterval(() => {
                setDisconnectTimer(prev => {
                    const next = prev - 1;
                    if (next <= 0) {
                        clearInterval(timer);
                        // Trigger claim
                        const socket = getSocket();
                        if (socket) {
                            socket.emit("claim_disconnect_victory", { gameId: id });
                        }
                        return 0;
                    }

                    setChatMessages(chatPrev => chatPrev.map(msg => {
                        if (msg.isTimer) {
                            return { ...msg, text: `${msg.targetColor} player disconnected. Game ends in ${next}s.` };
                        }
                        return msg;
                    }));

                    return next;
                });
            }, 1000);
            return () => clearInterval(timer);
        }
    }, [opponentDisconnected, gameEnded, id]);


    // --- Render ---
    if (loading) return <div className="loading-screen"><div className="luxury-spinner"></div></div>;
    if (!gameData) return <p>Game not found</p>;

    const myColor = playerColor || 'white';

    // Names and ratings from gameData
    // Names and ratings from gameData
    const whiteName = gameData.whitePlayer?.username || 'White Player';
    const blackName = gameData.blackPlayer?.username || (gameData.status === 'WAITING' ? 'Waiting...' : 'Black Player');
    const whiteElo = gameData.whitePlayer?.eloRating || 1200;
    const blackElo = gameData.blackPlayer?.eloRating || 1200;

    const topPlayerName = myColor === 'white' ? blackName : whiteName;
    const bottomPlayerName = myColor === 'white' ? whiteName : blackName;

    const topPlayer = topPlayerName;
    const bottomPlayer = `${bottomPlayerName} (You)`;

    const topElo = myColor === 'white' ? blackElo : whiteElo;
    const bottomElo = myColor === 'white' ? whiteElo : blackElo;

    const topAvatar = myColor === 'white' ? '♚' : '♔';
    const bottomAvatar = myColor === 'white' ? '♔' : '♚';
    const isTopTurn = myColor === 'white' ? currentTurn === 'b' : currentTurn === 'w';
    const isBottomTurn = myColor === 'white' ? currentTurn === 'w' : currentTurn === 'b';


    // Premove visuals (extracted from hook? Hook didn't enable visual styles return)
    // We need to render premove highlights.
    // Original logic:
    premoves.forEach(p => {
        // manipulate positionObject? 
        // positionObject is const from hook. We should clone it?
        // The original component did this:
        /*
        delete position[premove.sourceSquare];
        position[premove.targetSquare] = pieceInfo;
        squareStyles[...] = red;
        */
        // Since `positionObject` comes from `useChessGame`, we might need to apply premoves on top here.
        // OR calculate it inside `GameRoom`.
        // Since the hook returns `positionObject`, we can mute it here or clone it.
    });

    // Applying Premove Visuals locally since hook manages 'list' but not 'derived render state' fully yet.
    // Ideally usePremoves returns a `applyPremovesToBoard(position, styles)` helper?
    // For now, inline logic:



    return (
        <>
            <div className="gameroom-v2">
                <Header />

                <div className="background-effects">
                    <div className="effect-orb orb-1"></div>
                    <div className="effect-orb orb-2"></div>
                    <div className="grid-overlay"></div>
                </div>

                <div className="game-dashboard">
                    <div className="arena-section">
                        {/* Top Player */}
                        <div className={`player-strip top ${isTopTurn ? 'active-turn' : ''}`}>
                            <div className="player-info">
                                <div className="avatar-small">{topAvatar}</div>
                                <div className="details"><span className="name">{topPlayer}</span><span className="rating">{topElo}</span></div>
                            </div>
                            <div className="timer">10:00</div>
                        </div>

                        {/* Board */}
                        <div className="board-stage">
                            <div className="board-frame">
                                <Chessboard
                                    options={{
                                        position: displayPosition,
                                        onPieceDrop,
                                        canDragPiece,
                                        onSquareRightClick,
                                        showAnimations,
                                        squareStyles,
                                        boardOrientation: playerColor || "white",
                                        id: "multiplayer-game",
                                    }}
                                />
                            </div>
                        </div>

                        {/* Bottom Player */}
                        <div className={`player-strip bottom ${isBottomTurn ? 'active-turn' : ''}`}>
                            <div className="player-info">
                                <div className="avatar-small">{bottomAvatar}</div>
                                <div className="details"><span className="name">{bottomPlayer}</span><span className="rating">{bottomElo}</span></div>
                            </div>
                            <div className="timer">10:00</div>
                        </div>
                    </div>

                    <div className="command-center"> {/* Right Side */}
                        <div className="command-header">
                            <div className="sidebar-title">Game Info</div>
                            <div className="header-actions">
                                <button className="icon-btn" onClick={() => setIsFullscreen(!isFullscreen)}>⛶</button>
                            </div>
                        </div>

                        <div className="command-body-split">
                            {/* Moves */}
                            <div className="moves-section">
                                <div className="section-label">Moves</div>
                                <div className="moves-list">
                                    <div className="moves-header"><span>#</span><span>White</span><span>Black</span></div>
                                    <div className="moves-scroll">
                                        {Array.from({ length: Math.ceil(moveHistory.length / 2) }).map((_, i) => (
                                            <div key={i} className="move-row">
                                                <span className="move-num">{i + 1}.</span>
                                                <span className="move-val white">{moveHistory[i * 2]}</span>
                                                <span className="move-val black">{moveHistory[i * 2 + 1] || ''}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Chat */}
                            <div className="chat-section">
                                <div className="section-label">Chat</div>
                                <div className="chat-interface">
                                    <div className="chat-messages">
                                        {chatMessages.map((msg, i) => (
                                            <div key={i} className={`chat-bubble ${msg.type}`}>
                                                <span className="sender">{msg.sender}</span><span className="text">{msg.text}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="chat-input-area centered">
                                        <input
                                            type="text"
                                            placeholder="Type a message..."
                                            value={chatInput}
                                            onChange={e => setChatInput(e.target.value)}
                                            onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                                        />
                                        <button onClick={handleSendMessage} className="send-btn">➤</button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="command-footer">
                            {drawOfferedToMe ?
                                <button className="action-btn draw-btn agree-draw" onClick={handleAcceptDraw} disabled={gameEnded}>Agree Draw?</button> :
                                <button className="action-btn draw-btn" onClick={handleOfferDraw} disabled={gameEnded}>Offer Draw ½</button>
                            }
                            <button className="action-btn resign-btn" onClick={handleResign} disabled={gameEnded}>Resign <FaFlag /></button>
                        </div>
                    </div>
                </div>

                {/* Modals */}
                {showModal && (
                    <div className="modal-overlay-glass" onClick={() => setShowModal(false)}>
                        <div className="modal-glass" onClick={e => e.stopPropagation()}>
                            <button className="modal-close-btn" onClick={() => setShowModal(false)}>×</button>
                            {gameEnded ? (
                                <>
                                    <div className="modal-icon-large">{winner === "self" ? "🏆" : winner === "draw" ? "🤝" : "💀"}</div>
                                    <h2>{winner === "self" ? "Victory!" : winner === "draw" ? "Draw" : "Defeat"}</h2>
                                    <p>{endReason}</p>
                                    <button className="luxury-btn" onClick={() => window.location.href = "/lobby"}>Return to Lobby</button>
                                </>
                            ) : opponentDisconnected && !gameEnded ? (
                                <>
                                    <div className="modal-icon-large">⚠️</div>
                                    <h2>Opponent Disconnected</h2>
                                    <p>Auto-win in {disconnectTimer}s</p>
                                </>
                            ) : null}
                        </div>
                    </div>
                )}

                {/* Confirmation Dialogs */}
                {confirmAction && (
                    <div className="modal-overlay-glass confirm-modal" onClick={() => setConfirmAction(null)}>
                        <div className="modal-glass confirm-box" onClick={e => e.stopPropagation()}>
                            <h3>Confirm Action</h3>
                            <p>{confirmAction.message}</p>
                            <div className="confirm-buttons">
                                <button className="luxury-btn confirm-yes" onClick={confirmAction.onConfirm}>Yes, proceed</button>
                                <button className="luxury-btn confirm-no" onClick={() => setConfirmAction(null)}>Cancel</button>
                            </div>
                        </div>
                    </div>
                )}
            </div >
        </>
    );
}
