"use client";

import { useEffect, useRef, useState } from "react";
import { displayName } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { Avatar } from "@/components/ui";

export function ProfileMenu() {
  const { user, status, refreshSession } = useAuth();
  const [open, setOpen] = useState(false);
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
        </div>
      ) : null}
    </div>
  );
}
