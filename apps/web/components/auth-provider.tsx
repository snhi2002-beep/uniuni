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
import { ApiError, apiRequest } from "@/lib/api";
import type { ApiEnvelope, AuthUser } from "@/lib/types";

export type AuthStatus =
  | "checking"
  | "authenticated"
  | "unauthenticated"
  | "error";

type AuthContextValue = {
  user: AuthUser | null;
  viewerId: string | null;
  status: AuthStatus;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("checking");

  const verifySession = useCallback(async (signal?: AbortSignal) => {
    setStatus("checking");

    try {
      const response = await apiRequest<ApiEnvelope<AuthUser | null>>(
        "/auth/config",
        { signal },
      );

      if (signal?.aborted) return;

      const currentUser = response.data;
      if (
        !response.success ||
        !currentUser ||
        typeof currentUser.id !== "string" ||
        !currentUser.id.trim()
      ) {
        setUser(null);
        setStatus("unauthenticated");
        return;
      }

      setUser({
        id: currentUser.id,
        name:
          typeof currentUser.name === "string" && currentUser.name.trim()
            ? currentUser.name
            : "UniUni member",
        picture:
          typeof currentUser.picture === "string"
            ? currentUser.picture
            : null,
        email:
          typeof currentUser.email === "string"
            ? currentUser.email
            : null,
      });
      setStatus("authenticated");
    } catch (error) {
      if (signal?.aborted) return;

      setUser(null);
      setStatus(
        error instanceof ApiError && error.status === 401
          ? "unauthenticated"
          : "error",
      );
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void verifySession(controller.signal);

    return () => controller.abort();
  }, [verifySession]);

  const refreshSession = useCallback(async () => {
    await verifySession();
  }, [verifySession]);

  const signOut = useCallback(async () => {
    const response = await apiRequest<ApiEnvelope<null>>("/auth/logout", {
      method: "POST",
    });

    if (!response.success) {
      throw new Error(response.message || "Could not sign out.");
    }

    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const viewerId = user?.id ?? null;
  const value = useMemo(
    () => ({ user, viewerId, status, refreshSession, signOut }),
    [user, viewerId, status, refreshSession, signOut],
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
