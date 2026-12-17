import { useEffect, useState } from "react";

import { AuthContext } from "./session";

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Discard persistent credentials left by older releases.
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        function syncSession() {
            const storedToken = sessionStorage.getItem("token");
            const storedUser = sessionStorage.getItem("user");
            try {
                const parsedUser = storedToken && storedUser ? JSON.parse(storedUser) : null;
                setUser(parsedUser);
                setToken(parsedUser ? storedToken : null);
            } catch {
                sessionStorage.removeItem("token");
                sessionStorage.removeItem("user");
                setUser(null);
                setToken(null);
            }
            setLoading(false);
        }

        window.addEventListener("pageshow", syncSession);
        window.addEventListener("devmatch:expired", syncSession);
        syncSession();
        return () => {
            window.removeEventListener("pageshow", syncSession);
            window.removeEventListener("devmatch:expired", syncSession);
        };
    }, []);

    const login = (userData, jwtToken) => {
        sessionStorage.setItem("token", jwtToken);
        sessionStorage.setItem("user", JSON.stringify(userData));

        setToken(jwtToken);
        setUser(userData);
    };

    const logout = () => {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");

        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                loading,
                login,
                logout,
                isAuthenticated: !!token,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

