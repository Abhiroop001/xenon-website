import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface AuthContextValue {
  token: string | null;
  isLoading: boolean;
  login: (token: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const TOKEN_KEY = 'xenon_admin_token';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken]         = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(TOKEN_KEY);
    if (stored) setToken(stored);
    setIsLoading(false);
  }, []);

  const login  = useCallback((t: string) => { localStorage.setItem(TOKEN_KEY, t); setToken(t); }, []);
  const logout = useCallback(() => { localStorage.removeItem(TOKEN_KEY); setToken(null); }, []);

  return (
    <AuthContext.Provider value={{ token, isLoading, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
