import { Routes, Route, Navigate } from "react-router-dom";
import Login from "../pages/Login";
import Signup from "../pages/Signup";
import Home from "../pages/Home";
import Lobby from "../pages/Lobby";
import GameRoom from "../pages/GameRoom";
import OAuthSuccess from "../pages/OAuthSuccess";
import Profile from "../pages/Profile";
import ProtectedRoute from "../components/ProtectedRoute";

function App() {
  return (
    <>
      <Routes>

        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/oauth-success" element={<OAuthSuccess />} />



        <Route path="/home" element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        } />

        <Route path="/lobby" element={
          <ProtectedRoute>
            <Lobby />
          </ProtectedRoute>
        } />

        <Route path="/game-room/:id" element={
          <ProtectedRoute>
            <GameRoom />
          </ProtectedRoute>
        } />

        <Route path="/profile" element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/login" />} />


      </Routes>
    </>
  );
}

export default App;
