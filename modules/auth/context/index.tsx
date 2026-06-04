"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { authService } from "../services";
import type { AuthSession, AuthUser, Permissions } from "../types";

// ─── Context shape ────────────────────────────────────────────────────────────

interface AuthContextValue {
  session: AuthSession | null;
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  logout: () => void;
  isManager: boolean;
  hasPermission: (key: keyof Permissions) => boolean;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  changeUsername: (newUsername: string) => Promise<void>;
  changeOwnEmail: (currentPassword: string, newEmail: string) => Promise<void>;
  changeOwnDisplayName: (newName: string) => Promise<void>;
  isUsernameAvailable: (username: string) => Promise<boolean>;
  refreshSession: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authService.init().then(() => {
      const s = authService.getSession();
      setSession(s);
      setLoading(false);
    });
  }, []);

  const login = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      const s = await authService.login(email, password, rememberMe);
      setSession(s);
    },
    []
  );

  const logout = useCallback(() => {
    authService.logout();
    setSession(null);
  }, []);

  const refreshSession = useCallback(() => {
    setSession(authService.getSession());
  }, []);

  const changeOwnPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const s = session;
      if (!s) throw new Error("NOT_AUTHENTICATED");
      await authService.changeOwnPassword(s.user.id, currentPassword, newPassword);
    },
    [session]
  );

  const changeUsername = useCallback(
    async (newUsername: string) => {
      if (!session) throw new Error("NOT_AUTHENTICATED");
      await authService.changeUsername(session.user.id, newUsername);
      refreshSession();
    },
    [session, refreshSession]
  );

  const changeOwnEmail = useCallback(
    async (currentPassword: string, newEmail: string) => {
      if (!session) throw new Error("NOT_AUTHENTICATED");
      await authService.changeOwnEmail(session.user.id, currentPassword, newEmail);
      refreshSession();
    },
    [session, refreshSession]
  );

  const changeOwnDisplayName = useCallback(
    async (newName: string) => {
      if (!session) throw new Error("NOT_AUTHENTICATED");
      await authService.changeOwnDisplayName(session.user.id, newName);
      refreshSession();
    },
    [session, refreshSession]
  );

  const isUsernameAvailable = useCallback(
    (username: string) => authService.isUsernameAvailable(username, session?.user.id),
    [session]
  ) as (username: string) => Promise<boolean>;

  const user = session?.user ?? null;
  const isManager = user?.role === "manager";

  const hasPermission = useCallback(
    (key: keyof Permissions): boolean => {
      if (!user) return false;
      if (user.role === "manager") return true;
      return user.permissions[key] === true;
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        session, user, loading, login, logout, isManager, hasPermission,
        changeOwnPassword, changeUsername, changeOwnEmail, changeOwnDisplayName,
        isUsernameAvailable, refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
