import api from "./api";

export async function createGame() {
    const response = await api.post("/games");
    return response.data; // { id: number }
}

export async function getOpenGames() {
    const response = await api.get("/games/open");
    return response.data;
}

export async function joinGame(gameId) {
    const response = await api.post(`/games/${gameId}/join`);
    return response.data;
}
export async function getGame(gameId) {
    const response = await api.get(`/games/${gameId}`);
    return response.data.game;
}