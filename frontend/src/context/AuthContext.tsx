import { createContext, useContext, useState, type ReactNode } from 'react';
import { api } from '../services/api';
import type { AuthCredentials } from '../types/api';

interface AuthContextValue {
  token: string | null;
  username: string | null;
  isAuthenticated: boolean;
  login: (credentials: AuthCredentials) => Promise<void>;
  register: (credentials: AuthCredentials) => Promise<string>;
  logout: () => void;
}

const TOKEN_KEY = 'quantai_token';
const USER_KEY = 'quantai_username';

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [username, setUsername] = useState<string | null>(() => localStorage.getItem(USER_KEY));

  const login = async (credentials: AuthCredentials) => {
    const res = await api.login(credentials);
    localStorage.setItem(TOKEN_KEY, res.access_token);
    localStorage.setItem(USER_KEY, credentials.username);
    setToken(res.access_token);
    setUsername(credentials.username);
  };

  const register = async (credentials: AuthCredentials) => {
    const res = await api.register(credentials);
    return res.message || 'Compte créé, connectez-vous.';
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUsername(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        username,
        isAuthenticated: Boolean(token),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider');
  }
  return ctx;
}

