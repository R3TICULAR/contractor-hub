import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { apiUrl, setAuthToken } from '../api/client';

export interface AuthUser {
  id: string;
  email: string;
  role: 'contractor' | 'consumer' | 'admin';
}

export interface Notification {
  id: string;
  type: string;
  data: unknown;
  at: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  notifications: Notification[];
  dismissNotification: (id: string) => void;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Token stored in memory only — never persisted to localStorage
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const esRef = useRef<EventSource | null>(null);

  // Keep client.ts token in sync
  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  // Open SSE stream when authenticated contractor; close on logout
  useEffect(() => {
    if (user?.role === 'contractor' && token) {
      const es = new EventSource(
        `${apiUrl}/notifications/stream?token=${encodeURIComponent(token)}`
      );
      esRef.current = es;

      es.addEventListener('new_inquiry', (e: MessageEvent) => {
        const data = JSON.parse(e.data);
        setNotifications((prev) => [
          { id: crypto.randomUUID(), type: 'new_inquiry', data, at: Date.now() },
          ...prev,
        ]);
      });

      es.onerror = () => {
        es.close();
      };

      return () => {
        es.close();
        esRef.current = null;
      };
    }
  }, [user?.role, token]);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const login = useCallback((newToken: string, newUser: AuthUser) => {
    setToken(newToken);
    setUser(newUser);
  }, []);

  const logout = useCallback(() => {
    esRef.current?.close();
    esRef.current = null;
    setToken(null);
    setUser(null);
    setNotifications([]);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, notifications, dismissNotification, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

