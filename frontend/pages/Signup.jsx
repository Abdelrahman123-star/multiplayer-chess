import { useState, useContext, useEffect } from "react";
import { signup } from "../services/authService";
import { AuthContext } from "../services/AuthContext";
import { useNavigate } from "react-router-dom";
import "../css/common.css";
import "../css/signup.css";

function Signup() {
    const [username, setUsername] = useState("");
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
            const data = await signup(username, email, password);
            console.log("User created successfully , userId:", data.userId);
            // Auto login after signup? The original code didn't login, just logged to console.
            // But usually we want to login or redirect to login.
            // Let's redirect to login for now as per probable flow, or maybe auto-login if the backend returns a token.
            // The previous code didn't do anything visible.
            // I'll stick to basic flow: Redirect to login or just show success. 
            // Better: Auto-login if backend supported it, but since I don't know if signup returns token, I'll assume it doesn't and redirect to login.
            // Wait, looking at Login.jsx, it uses ServiceLogin. 
            // Let's just navigate to login.
            navigate("/login");
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    if (isAuthenticated) return null;

    return (
        <div className="signup-page-redesigned">
            <div className="background-effects">
                <div className="effect-orb orb-1"></div>
                <div className="effect-orb orb-2"></div>
                <div className="grid-overlay"></div>
            </div>

            <div className="signup-card-redesigned">
                <div className="brand-header">
                    <div className="logo-wrapper">
                        <span className="logo-icon">♚</span>
                    </div>
                    <h1 className="brand-name">CHESS<span className="brand-accent">ROYALE</span></h1>
                    <p className="brand-slogan">Begin Your Legency</p>
                </div>

                <div className="signup-body">
                    <h2 className="welcome-text">Create Account</h2>

                    <a href="http://localhost:3000/auth/google" className="social-btn google-btn">
                        <svg className="social-icon" width="20" height="20" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                        <span>Sign up with Google</span>
                    </a>

                    <div className="divider">
                        <span>OR</span>
                    </div>

                    <form onSubmit={handleSubmit} className="auth-form">
                        <div className="input-group">
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Username"
                                required
                            />
                            <span className="input-icon">👤</span>
                        </div>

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
                            {loading ? "Creating..." : "Join the Realm"}
                        </button>
                    </form>
                </div>

                <div className="signup-footer">
                    <p>Already a member? <a href="/login">Sign In</a></p>
                </div>
            </div>
        </div>
    );
}

export default Signup;
