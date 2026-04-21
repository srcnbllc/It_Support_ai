import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export function useAuth() {
    return useContext(AuthContext);
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // App yüklenirken tokenı kontrol et
        const token = localStorage.getItem('bt_ai_token');
        const savedUser = localStorage.getItem('bt_ai_user');
        
        if (token && savedUser) {
            try {
                setUser(JSON.parse(savedUser));
            } catch(e) {
                localStorage.removeItem('bt_ai_token');
                localStorage.removeItem('bt_ai_user');
            }
        }
        setLoading(false);
    }, []);

    const login = (token, userData) => {
        localStorage.setItem('bt_ai_token', token);
        localStorage.setItem('bt_ai_user', JSON.stringify(userData));
        setUser(userData);
    };

    const logout = () => {
        localStorage.removeItem('bt_ai_token');
        localStorage.removeItem('bt_ai_user');
        setUser(null);
    };

    const value = {
        user,
        login,
        logout,
        isAuthenticated: !!user,
        loading
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
}
