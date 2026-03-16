import React, { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/auth';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check local storage for existing session
        try {
            const storedUser = localStorage.getItem('saas_user');
            if (storedUser) {
                setUser(JSON.parse(storedUser));
            }
        } catch (error) {
            console.error("Failed to parse stored user:", error);
            localStorage.removeItem('saas_user');
        } finally {
            setLoading(false);
        }
    }, []);

    const login = async (email, password) => {
        try {
            const response = await authService.SignIn({ email, password });

            // The backend returns { user, tokens: { accessToken, refreshToken } }
            // Let's adapt based on the actual response structure we see in auth.service.ts
            const { user, tokens } = response.data || {};

            if (!user || !tokens) {
                console.error("Invalid login response:", response.data);
                throw new Error("Invalid response from server");
            }

            setUser(user);
            localStorage.setItem('saas_user', JSON.stringify(user));
            if (tokens.accessToken) localStorage.setItem('saas_token', tokens.accessToken);
            if (tokens.refreshToken) localStorage.setItem('saas_refresh_token', tokens.refreshToken);

            return user;
        } catch (error) {
            console.error("Login failed:", error);
            throw error;
        }
    };

    const logout = async () => {
        try {
            // Get the token first if needed for the backend logout call
            const token = localStorage.getItem('saas_token');
            if (token) {
                // Call the backend logout if strictly necessary, but often frontend cleanup is enough if token is invalidated
                // The current auth.js logOut expects a token structure or just use the interceptor
                await authService.logOut(token);
            }
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            setUser(null);
            localStorage.removeItem('saas_user');
            localStorage.removeItem('saas_token');
            localStorage.removeItem('saas_refresh_token');
        }
    };

    const updateUser = (newUserData) => {
        const updatedUser = { ...user, ...newUserData };
        setUser(updatedUser);
        localStorage.setItem('saas_user', JSON.stringify(updatedUser));
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, updateUser, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
