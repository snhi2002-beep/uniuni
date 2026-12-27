"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { displayName } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { Avatar, Icon } from "@/components/ui";

export function ProfileMenu() {
  const router = useRouter();
  const { user, status, refreshSession, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const name = displayName(user);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError(null);

    try {
      await signOut();
      setOpen(false);
      router.replace("/");
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : "Could not sign out. Please try again.",
      );
    } finally {
      setSigningOut(false);
    }
  }

  if (status === "checking") {
    return (
      <span className="auth-action auth-session-status" role="status">
        Checking session…
      </span>
    );
  }

  if (status === "error") {
    return (
      <button
        className="auth-action sign-in-action auth-session-retry"
        type="button"
        onClick={() => void refreshSession()}
      >
        Retry session
      </button>
    );
  }

  if (status === "unauthenticated" || !user) {
    return (
      <a className="auth-action sign-in-action" href="/api/oauth/google">
        Sign in with Google
      </a>
    );
  }

  return (
    <div className="profile-menu-wrap" ref={menuRef}>
      <button
        className="profile-avatar-trigger"
        type="button"
        aria-label="Show profile details"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar value={name} size="small" imageUrl={user.picture} />
        <span className="profile-avatar-caret" aria-hidden="true" />
      </button>

      {open ? (
        <div className="profile-menu">
          <div className="profile-menu-summary">
            <Avatar value={name} size="normal" imageUrl={user.picture} />
            <div>
              <b>{name}</b>
              <span>{user.email || "Signed in with Google"}</span>
            </div>
          </div>

          <div className="profile-menu-divider" />

          {signOutError ? (
            <p className="profile-menu-error" role="alert">
              {signOutError}
            </p>
          ) : null}

          <button
            className="profile-menu-logout"
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
          >
            <Icon name="logout" size={17} />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
