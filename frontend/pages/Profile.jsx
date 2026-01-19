import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../services/AuthContext";
import { decodeToken } from "../utils/jwt";
import api from "../services/api";
import Header from "../components/Header";
import "../css/common.css";
import "../css/profile.css";

export default function Profile() {
    const navigate = useNavigate();
    const { token } = useContext(AuthContext);
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!token) {
            navigate("/login");
            return;
        }
        fetchProfile();
    }, [token, navigate]);

    async function fetchProfile() {
        try {
            setLoading(true);
            const user = decodeToken(token);
            if (!user) {
                setError("Failed to decode token");
                return;
            }
            const response = await api.get(`/auth/profile/${user.id}`);
            setUserData(response.data);
        } catch (err) {
            console.error("Failed to fetch profile:", err);
            setError(err.response?.data?.message || "Failed to load profile");
        } finally {
            setLoading(false);
        }
    }

    if (loading) {
        return (
            <div className="profile-page-redesigned">
                <Header />
                <div className="center-message">
                    <div className="luxury-spinner"></div>
                    <p>Retrieving player data...</p>
                </div>
            </div>
        );
    }

    if (error || !userData) {
        return (
            <div className="profile-page-redesigned">
                <Header />
                <div className="center-message error-state">
                    <h3>Profile Unavailable</h3>
                    <p>{error || "Failed to load profile"}</p>
                    <button className="luxury-btn" onClick={() => navigate("/")}>Return Home</button>
                </div>
            </div>
        );
    }

    return (
        <div className="profile-page-redesigned">
            <div className="background-effects">
                <div className="effect-orb orb-1"></div>
                <div className="effect-orb orb-3"></div>
                <div className="grid-overlay"></div>
            </div>

            <Header />

            <div className="profile-wrapper">
                {/* Main Profile Card */}
                <div className="profile-glass-card">
                    <div className="profile-header-section">
                        <div className="profile-avatar-large">
                            {userData.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="profile-identity">
                            <h1>{userData.username}</h1>
                            <span className="player-id">ID: #{userData.id}</span>
                            <div className="rating-badge">
                                <span>ELO</span>
                                <strong>{userData.eloRating}</strong>
                            </div>
                        </div>
                    </div>

                    <div className="profile-divider"></div>

                    {/* Stats Grid */}
                    <div className="stats-grid-premium">
                        <div className="stat-box">
                            <span className="stat-label">Games Played</span>
                            <span className="stat-number">
                                {(userData.gamesAsWhite || 0) + (userData.gamesAsBlack || 0)}
                            </span>
                        </div>
                        <div className="stat-box">
                            <span className="stat-label">As White</span>
                            <span className="stat-number">{userData.gamesAsWhite || 0}</span>
                        </div>
                        <div className="stat-box">
                            <span className="stat-label">As Black</span>
                            <span className="stat-number">{userData.gamesAsBlack || 0}</span>
                        </div>
                    </div>

                    <div className="action-row">
                        <button className="luxury-btn-secondary" onClick={() => navigate("/lobby")}>
                            Back to Lobby
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

