import api from "./api";

export async function ServiceLogin(email, password) {
    try {
        const response = await api.post("/auth/login", { email, password });
        return response.data;
    } catch (err) {
        // Axios error with server response
        if (err.response && err.response.data?.message) {
            throw new Error(err.response.data.message);
        }

        // Fallback (network / server down)
        throw new Error("Something went wrong. Please try again.");
    }
}

export async function signup(username, email, password) {
    try {
        const response = await api.post("/auth/signup", {
            username,
            email,
            password,
        });
        return response.data;
    } catch (err) {
        if (err.response && err.response.data?.message) {
            throw new Error(err.response.data.message);
        }

        throw new Error("Signup failed. Please try again.");
    }
}
