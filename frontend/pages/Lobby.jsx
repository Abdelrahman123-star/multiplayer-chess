import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaChessQueen } from "react-icons/fa";

import { createGame, getOpenGames, joinGame } from "../services/gameService";
import Header from "../components/Header";
import "../css/common.css";
import "../css/lobby.css";

export default function Lobby() {
    const navigate = useNavigate();
    const [games, setGames] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadGames();
        const interval = setInterval(loadGames, 5000); // Refresh every 5 seconds
        return () => clearInterval(interval);
    }, []);

    async function loadGames() {
        try {
            const data = await getOpenGames();
            setGames(data);
        } catch (err) {
            console.error("Failed to load games:", err);
        } finally {
            setLoading(false);
        }
    }

    async function handleCreateGame() {
        try {
            const game = await createGame();
            navigate(`/game-room/${game.id}`);
        } catch (err) {
            console.error("Failed to create game:", err);
        }
    }

    async function handleJoinGame(id) {
        try {
            await joinGame(id);
            navigate(`/game-room/${id}`);
        } catch (err) {
            console.error("Failed to join game:", err);
        }
    }

    return (
        <div className="lobby-page-redesigned">
            {/* Background Effects */}
            <div className="background-effects">
                <div className="effect-orb orb-1"></div>
                <div className="effect-orb orb-2"></div>
                <div className="effect-orb orb-3"></div>
                <div className="grid-overlay"></div>
            </div>

            <Header />

            <div className="lobby-container">
                {/* Hero / Create Game Section */}
                <div className="lobby-hero">
                    <div className="hero-content">
                        <h1 className="lobby-title">Grand Hall</h1>
                        <p className="lobby-subtitle">Matchmake with other players across the globe.</p>
                    </div>

                    <button
                        className="create-game-card"
                        onClick={handleCreateGame}
                    >
                        <div className="card-icon-large">+</div>
                        <div className="card-text">
                            <h3>Create New Match</h3>
                            <span>Start a new game as White</span>
                        </div>
                    </button>
                </div>

                {/* Active Games Directory */}
                <div className="games-directory">
                    <div className="directory-header">
                        <h2>Open Tables</h2>
                        <span className="live-badge">
                            <span className="pulse-dot"></span>
                            {games.length} Live
                        </span>
                    </div>

                    {loading ? (
                        <div className="loading-state">
                            <div className="luxury-spinner"></div>
                            <p>Scanning for opponents...</p>
                        </div>
                    ) : games.length === 0 ? (
                        <div className="empty-state-glass">
                            <span className="empty-icon">♟️</span>
                            <h3>The Hall is Quiet</h3>
                            <p>Be the first to create a table and others will follow.</p>
                        </div>
                    ) : (
                        <div className="games-grid-premium">
                            {games.map((g) => (
                                <div key={g.id} className="game-card-premium">
                                    <div className="card-status-bar">
                                        <span className="status-pill">Waiting</span>
                                        <span className="game-id">#{g.id}</span>
                                    </div>
                                    <div className="card-body">
                                        <div className="player-vs">
                                            <div className="player-avatar">
                                                <span className="creator-name">{g.whitePlayer?.username || 'Player'}</span>
                                                <span className="player-icon"><FaChessQueen /></span>
                                            </div>
                                            <div className="vs-divider">VS</div>
                                            <div className="player-avatar placeholder">
                                                <span>?</span>
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        className="join-btn-full"
                                        onClick={() => handleJoinGame(g.id)}
                                    >
                                        Join Match
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}