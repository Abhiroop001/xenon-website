import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { AuthJudge } from '../types';

interface AuthContextValue {
  judge: AuthJudge | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string, judge: AuthJudge) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_KEY = 'xenon_judge_token';
const JUDGE_KEY = 'xenon_judge';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [judge, setJudge]     = useState<AuthJudge | null>(null);
  const [token, setToken]     = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    const storedJudge = localStorage.getItem(JUDGE_KEY);
    if (storedToken && storedJudge) {
      try {
        setToken(storedToken);
        setJudge(JSON.parse(storedJudge) as AuthJudge);
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(JUDGE_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback((newToken: string, newJudge: AuthJudge) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(JUDGE_KEY, JSON.stringify(newJudge));
    setToken(newToken);
    setJudge(newJudge);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(JUDGE_KEY);
    setToken(null);
    setJudge(null);
  }, []);

  return (
    <AuthContext.Provider value={{
      judge, token, isLoading, login, logout,
      isAuthenticated: !!token && !!judge,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
