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

type AuthContextValue = {
  /**
   * This is only a browser-tab hint learned from a successful post creation.
   * The current API has no endpoint for reading the active session/profile.
   * The API remains the authority for every protected write.
   */
  viewerId: string | null;
  rememberViewerId: (id: string) => void;
};

const VIEWER_STORAGE_KEY = "uniuni.viewer-id";
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [viewerId, setViewerId] = useState<string | null>(null);

  useEffect(() => {
    try {
      setViewerId(window.sessionStorage.getItem(VIEWER_STORAGE_KEY));
    } catch {
      // Storage may be unavailable in strict privacy contexts. The app still
      // works; it simply cannot remember which posts were created in this tab.
    }
  }, []);

  const rememberViewerId = useCallback((id: string) => {
    const normalized = id.trim();
    if (!normalized) return;

    setViewerId(normalized);

    try {
      window.sessionStorage.setItem(VIEWER_STORAGE_KEY, normalized);
    } catch {
      // Keep the in-memory value for the current page session.
    }
  }, []);

  const value = useMemo(
    () => ({ viewerId, rememberViewerId }),
    [viewerId, rememberViewerId],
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
