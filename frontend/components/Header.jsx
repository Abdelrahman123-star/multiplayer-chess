import React, { useContext, useState, useEffect } from 'react';
import { FiLogOut } from "react-icons/fi";
import { useNavigate, NavLink } from 'react-router-dom';
import { AuthContext } from '../services/AuthContext';
import { decodeToken } from '../utils/jwt';
import api from '../services/api';
import '../css/common.css';
import '../css/home.css';

export default function Header() {
    const navigate = useNavigate();
    const { token, isAuthenticated, logout } = useContext(AuthContext);
    const [username, setUsername] = useState(null);
    const [loadingUser, setLoadingUser] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    useEffect(() => {
        if (isAuthenticated && token) {
            fetchUserInfo();
        } else {
            setUsername(null);
        }
    }, [isAuthenticated, token]);

    const fetchUserInfo = async () => {
        try {
            setLoadingUser(true);
            const user = decodeToken(token);
            if (!user || !user.id) return;

            const response = await api.get(`/auth/profile/${user.id}`);
            if (response.data && response.data.username) {
                setUsername(response.data.username);
            }
        } catch (err) {
            console.error("Failed to fetch user info:", err);
            const user = decodeToken(token);
            if (user && user.id) {
                setUsername(`User ${user.id}`);
            }
        } finally {
            setLoadingUser(false);
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const getUserDisplayName = () => {
        if (username) return username;
        if (!token) return 'User';
        const user = decodeToken(token);
        return user ? `User ${user.id}` : 'User';
    };

    return (
        <nav className="premium-nav">
            <div className="nav-container">
                <div className="nav-brand" onClick={() => navigate('/home')}>
                    <div className="brand-logo-small">
                        <span className="logo-icon-small">♚</span>
                    </div>
                    <span className="brand-text">CHESS<span className="brand-highlight">ROYALE</span></span>
                </div>

                <button className="mobile-menu-toggle" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
                    {isMobileMenuOpen ? '✕' : '☰'}
                </button>

                <div className={`nav-menu ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
                    <NavLink to="/home" className="menu-link" end onClick={() => setIsMobileMenuOpen(false)}>Home</NavLink>
                    <NavLink to="/lobby" className="menu-link" onClick={() => setIsMobileMenuOpen(false)}>Play</NavLink>
                </div>

                <div className="nav-auth">
                    {isAuthenticated ? (
                        <div className="user-profile-menu">
                            <div className="user-info" onClick={() => navigate('/profile')}>
                                <div className="avatar-circle">
                                    {getUserDisplayName().charAt(0).toUpperCase()}
                                </div>
                                <span className="username">{getUserDisplayName()}</span>
                            </div>
                            <button onClick={handleLogout} className="logout-btn-icon" title="Logout">
                                <span className="logout-icon">
                                    <FiLogOut />
                                </span>
                            </button>
                        </div>
                    ) : (
                        <div className="auth-buttons">
                            <button onClick={() => navigate('/login')} className="nav-btn-ghost">Login</button>
                            <button onClick={() => navigate('/signup')} className="nav-btn-gold">Join Now</button>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
}

