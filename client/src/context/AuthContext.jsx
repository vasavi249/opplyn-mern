import { createContext, useContext, useEffect, useState } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('opplyn_user');
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('opplyn_token')));

  useEffect(() => {
    const token = localStorage.getItem('opplyn_token');
    if (!token) {
      setLoading(false);
      return;
    }

    authAPI
      .getProfile()
      .then((res) => {
        setUser(res.user);
        localStorage.setItem('opplyn_user', JSON.stringify(res.user));
      })
      .catch(() => {
        localStorage.removeItem('opplyn_token');
        localStorage.removeItem('opplyn_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const signIn = (token, userData) => {
    localStorage.setItem('opplyn_token', token);
    localStorage.setItem('opplyn_user', JSON.stringify(userData));
    setUser(userData);
  };

  const signOut = () => {
    localStorage.removeItem('opplyn_token');
    localStorage.removeItem('opplyn_user');
    setUser(null);
  };

  const updateUser = (updated) => {
    localStorage.setItem('opplyn_user', JSON.stringify(updated));
    setUser(updated);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
