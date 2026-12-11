export const logoutController = (req, res) => {
    res.clearCookie("token", {
        sameSite: "lax",
        secure: false
    });
    res.json({ status: "logged out" });
}