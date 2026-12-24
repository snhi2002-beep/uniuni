"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ApiError,
  getCurrentSession,
  setApiAccessToken,
  setApiTokenRefreshHandler,
} from "@/lib/api";
import type { ThunderIdUser } from "@/lib/types";

export type AuthStatus =
  | "loading"
  | "authenticated"
  | "anonymous"
  | "unavailable";

type AuthContextValue = {
  status: AuthStatus;
  user: ThunderIdUser | null;
  accessToken: string | null;
  refreshSession: () => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<ThunderIdUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const refreshSession = useCallback(async (): Promise<string | null> => {
    try {
      const session = await getCurrentSession();
      setApiAccessToken(session.accessToken);
      setUser(session.user);
      setAccessToken(session.accessToken);
      setStatus("authenticated");
      return session.accessToken;
    } catch (error) {
      setApiAccessToken(null);
      setUser(null);
      setAccessToken(null);
      setStatus(
        error instanceof ApiError && error.status === 401
          ? "anonymous"
          : "unavailable",
      );
      return null;
    }
  }, []);

  useEffect(() => {
    setApiTokenRefreshHandler(refreshSession);
    return () => setApiTokenRefreshHandler(null);
  }, [refreshSession]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const value = useMemo(
    () => ({ status, user, accessToken, refreshSession }),
    [status, user, accessToken, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
