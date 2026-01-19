import { useState, useContext, useEffect } from "react";
import { ServiceLogin } from "../services/authService";
import { AuthContext } from "../services/AuthContext";

import { useNavigate } from "react-router-dom";

import "../css/common.css";
import "../css/login.css";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const { login, isAuthenticated } = useContext(AuthContext);
    const navigate = useNavigate();

    // Redirect if already logged in
    useEffect(() => {
        if (isAuthenticated) {
            navigate("/home");
        }
    }, [isAuthenticated, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const data = await ServiceLogin(email, password);
            login(data.token);
            navigate("/home");
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    if (isAuthenticated) return null; // Prevent flash of login screen

    return (
        <div className="login-page-redesigned">
            <div className="background-effects">
                <div className="effect-orb orb-1"></div>
                <div className="effect-orb orb-2"></div>
                <div className="grid-overlay"></div>
            </div>

            <div className="login-card-redesigned">
                <div className="brand-header">
                    <div className="logo-wrapper">
                        <span className="logo-icon">♚</span>
                    </div>
                    <h1 className="brand-name">CHESS<span className="brand-accent">ROYALE</span></h1>
                    <p className="brand-slogan">Mastery Awaits</p>
                </div>

                <div className="login-body">
                    <h2 className="welcome-text">Welcome Back</h2>

                    <a href="http://localhost:3000/auth/google" className="social-btn google-btn">
                        <svg className="social-icon" width="20" height="20" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                        <span>Continue with Google</span>
                    </a>

                    <div className="divider">
                        <span>OR</span>
                    </div>

                    <form onSubmit={handleSubmit} className="auth-form">
                        <div className="input-group">
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Email"
                                required
                            />
                            <span className="input-icon">✉️</span>
                        </div>

                        <div className="input-group">
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Password"
                                required
                            />
                            <span className="input-icon">🔐</span>
                        </div>

                        {error && <div className="error-banner">{error}</div>}

                        <button type="submit" className="submit-btn" disabled={loading}>
                            {loading ? "Authenticating..." : "Sign In"}
                        </button>
                    </form>
                </div>

                <div className="login-footer">
                    <p>New here? <a href="/signup">Create Account</a></p>
                </div>
            </div>
        </div>
    );
}

export default Login;


// import { useState } from "react";
// import { ServiceLogin } from "../services/authService";
// import { AuthContext } from "../services/AuthContext";
// import { useContext } from "react";
// import { useNavigate } from "react-router-dom";
// import "../css/login.css";

// function Login() {
//     const [email, setEmail] = useState("");
//     const [password, setPassword] = useState("");
//     const [error, setError] = useState(null);
//     const [loading, setLoading] = useState(false);

//     const { login } = useContext(AuthContext);
//     const navigate = useNavigate();

//     const handleSubmit = async (e) => {
//         e.preventDefault();
//         setError(null);
//         setLoading(true);

//         try {
//             const data = await ServiceLogin(email, password);
//             login(data.token);
//             navigate("/game");
//         } catch (err) {
//             setError(err.message);
//         } finally {
//             setLoading(false);
//         }
//     };

//     const handleGoogleLogin = () => {
//         // Implement Google OAuth here
//         setError("Google login coming soon!");
//     };

//     return (
//         <div className="login-container">
//             {/* Chess Board Background */}
//             <div className="chess-board-bg">
//                 <div className="chess-grid"></div>
//                 <div className="chess-light-effect"></div>
//             </div>

//             {/* Left Side - Decorative for Desktop */}
//             <div className="login-left-panel">
//                 <div className="chess-board-display">
//                     <div className="board-grid">
//                         {Array.from({ length: 64 }).map((_, i) => (
//                             <div
//                                 key={i}
//                                 className={`board-square ${(Math.floor(i / 8) + i) % 2 === 0 ? 'light' : 'dark'}`}
//                             />
//                         ))}
//                     </div>
//                     <div className="floating-pieces">
//                         <div className="piece king">♔</div>
//                         <div className="piece queen">♕</div>
//                         <div className="piece bishop">♗</div>
//                         <div className="piece knight">♘</div>
//                         <div className="piece rook">♖</div>
//                         <div className="piece pawn">♙</div>
//                     </div>
//                 </div>
//                 <div className="left-content">
//                     <h1 className="motto">Master the<br />Game of<br /><span className="kings">Kings</span></h1>
//                     <div className="feature-list">
//                         <div className="feature">
//                             <div className="feature-icon">🏆</div>
//                             <div className="feature-text">Compete in Elite Tournaments</div>
//                         </div>
//                         <div className="feature">
//                             <div className="feature-icon">📊</div>
//                             <div className="feature-text">Track Your Progress</div>
//                         </div>
//                         <div className="feature">
//                             <div className="feature-icon">👑</div>
//                             <div className="feature-text">Climb the Leaderboard</div>
//                         </div>
//                     </div>
//                 </div>
//             </div>

//             {/* Right Side - Login Form */}
//             <div className="login-right-panel">
//                 <div className="login-card">
//                     {/* Header */}
//                     <div className="login-header">
//                         <div className="header-decor">
//                             <div className="decor-line"></div>
//                             <div className="decor-crown">♔</div>
//                             <div className="decor-line"></div>
//                         </div>
//                         <h1 className="logo">CHESS<span className="logo-gold">ROYALE</span></h1>
//                         <p className="tagline">Where Every Move Matters</p>
//                     </div>

//                     <div className="login-content">
//                         <div className="welcome-section">
//                             <h2>Welcome Back</h2>
//                             <p className="subtitle">Sign in to continue your chess journey</p>
//                         </div>

//                         {/* Google Login */}
//                         <button
//                             onClick={handleGoogleLogin}
//                             className="google-btn"
//                         >
//                             <div className="google-btn-content">
//                                 <div className="google-icon-container">
//                                     <div className="google-icon">
//                                         <svg width="18" height="18" viewBox="0 0 24 24">
//                                             <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
//                                             <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
//                                             <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
//                                             <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
//                                         </svg>
//                                     </div>
//                                 </div>
//                                 <span className="google-text">Continue with Google</span>
//                             </div>
//                             <div className="google-hover"></div>
//                         </button>

//                         <div className="divider">
//                             <span className="divider-text">OR</span>
//                         </div>

//                         {/* Login Form */}
//                         <form onSubmit={handleSubmit} className="login-form">
//                             <div className="form-group">
//                                 <label className="form-label">
//                                     <span className="label-icon">✉️</span>
//                                     Email Address
//                                 </label>
//                                 <input
//                                     type="email"
//                                     value={email}
//                                     onChange={(e) => setEmail(e.target.value)}
//                                     className="form-input"
//                                     placeholder="grandmaster@chessroyale.com"
//                                     required
//                                 />
//                             </div>

//                             <div className="form-group">
//                                 <label className="form-label">
//                                     <span className="label-icon">🔐</span>
//                                     Password
//                                 </label>
//                                 <input
//                                     type="password"
//                                     value={password}
//                                     onChange={(e) => setPassword(e.target.value)}
//                                     className="form-input"
//                                     placeholder="Enter your secret combination"
//                                     required
//                                 />
//                             </div>

//                             <div className="form-options">
//                                 <label className="remember-me">
//                                     <input type="checkbox" className="checkbox" />
//                                     <span className="checkmark"></span>
//                                     Remember me
//                                 </label>
//                                 <a href="/forgot" className="forgot-password">Forgot password?</a>
//                             </div>

//                             {error && (
//                                 <div className="error-message">
//                                     <div className="error-icon">⚠️</div>
//                                     <span>{error}</span>
//                                 </div>
//                             )}

//                             <button
//                                 type="submit"
//                                 disabled={loading}
//                                 className="submit-btn"
//                             >
//                                 {loading ? (
//                                     <>
//                                         <div className="loading-spinner"></div>
//                                         <span>Authenticating...</span>
//                                     </>
//                                 ) : (
//                                     <>
//                                         <span className="btn-icon">♚</span>
//                                         <span>MAKE YOUR MOVE</span>
//                                     </>
//                                 )}
//                             </button>
//                         </form>

//                         <div className="signup-section">
//                             <p className="signup-text">
//                                 New to ChessRoyale?
//                                 <a href="/signup" className="signup-link">
//                                     Create an account
//                                     <span className="arrow">→</span>
//                                 </a>
//                             </p>
//                         </div>

//                         <div className="login-footer">
//                             <p className="footer-text">
//                                 By signing in, you agree to our
//                                 <a href="/terms" className="footer-link">Terms</a> and
//                                 <a href="/privacy" className="footer-link">Privacy Policy</a>
//                             </p>
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// }

// export default Login;