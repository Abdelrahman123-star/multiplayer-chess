import { useEffect, useContext } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AuthContext } from "../services/AuthContext";

function OAuthSuccess() {
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    useEffect(() => {
        const token = searchParams.get("token");

        if (!token) {
            navigate("/login");
            return;
        }

        login(token);
        navigate("/Home");
    }, [login, navigate, searchParams]);

    return <p>Logging you in...</p>;
}

export default OAuthSuccess;
