import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chessboard } from "react-chessboard";
import { Chess } from "chess.js";
import Header from '../components/Header';
import '../css/common.css';
import '../css/home.css';

const Home = () => {
  const navigate = useNavigate();
  // Initialize a static board for display
  const [game, setGame] = useState(new Chess());

  const ComingSoonButton = ({ label, icon, delay }) => {
    return (
      <div
        className="feature-card disabled"
        style={{ animationDelay: `${delay}s` }}
        onClick={() => alert(`${label} - Coming Soon!`)}
      >
        <div className="card-inner">
          <div className="card-icon">{icon}</div>
          <h3>{label}</h3>
          <div className="coming-soon-badge">SOON</div>
        </div>
      </div>
    );
  };

  return (
    <div className="home-page-redesigned">
      {/* Background Effects */}
      <div className="background-effects">
        <div className="effect-orb orb-1"></div>
        <div className="effect-orb orb-2"></div>
        <div className="effect-orb orb-3"></div>
        <div className="grid-overlay"></div>
      </div>

      <Header />

      <main className="main-content split-layout">
        {/* Left Side: Content */}
        <div className="content-side">
          <div className="hero-badge">PREMIUM CHESS</div>
          <h1 className="hero-title">
            Play Chess <br />
            <span className="text-gradient-gold">Like a King</span>
          </h1>
          <p className="hero-description">
            Experience the most elegant multiplayer chess platform.
            Compete, analyze, and rise through the ranks in a world-class environment.
          </p>

          <div className="hero-actions">
            <button
              className="action-btn primary"
              onClick={() => navigate("/lobby")}
            >
              <span className="btn-icon">▶</span>
              PLAY NOW
            </button>
            <button className="action-btn secondary">
              WATCH REPLAYS
            </button>
          </div>

          <div className="mini-features">
            <div className="mini-feature">
              <span className="mf-icon">🏆</span>
              <span>Tournaments</span>
            </div>
            <div className="mini-feature">
              <span className="mf-icon">🧠</span>
              <span>AI Analysis</span>
            </div>
            <div className="mini-feature">
              <span className="mf-icon">📈</span>
              <span>Rankings</span>
            </div>
          </div>
        </div>

        {/* Right Side: Chess Board */}
        <div className="board-side">
          <div className="home-board-container">
            <div className="board-glass-effect">
              <Chessboard
                id="home-board"
                position={game.fen()}
                arePiecesDraggable={false}
                boardOrientation="white"
                customDarkSquareStyle={{ backgroundColor: "#779556" }}
                customLightSquareStyle={{ backgroundColor: "#ebecd0" }}
              />
            </div>
            {/* Decorative floaters around board */}
            <div className="board-decoration dec-1"></div>
            <div className="board-decoration dec-2"></div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Home;
