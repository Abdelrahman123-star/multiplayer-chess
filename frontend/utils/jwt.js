export function decodeToken(token) {
    if (!token) return null;

    try {
        const payload = JSON.parse(atob(token.split(".")[1]));

        return {
            id: Number(payload.userId), // 🔥 FORCE NUMBER
            role: payload.role,
        };
    } catch (err) {
        console.error("❌ Failed to decode token", err);
        return null;
    }
}
