"use client";

import { useEffect, useRef, useState } from "react";
import { displayName } from "@/lib/api";
import { Avatar, Icon } from "@/components/ui";
import type { ThunderIdUser } from "@/lib/types";

export function ProfileMenu({ user }: { user: ThunderIdUser | null }) {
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

  if (!user) {
    return (
      <a className="auth-action sign-in-action" href="/api/login">
        Sign in
      </a>
    );
  }

  return (
    <div className="profile-menu-wrap" ref={menuRef}>
      <button
        className="profile-avatar-trigger"
        type="button"
        aria-label="Open profile menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar value={name} size="small" />
        <span className="profile-avatar-caret" aria-hidden="true" />
      </button>

      {open ? (
        <div className="profile-menu" role="menu">
          <div className="profile-menu-summary">
            <Avatar value={name} size="normal" />
            <div>
              <b>{name}</b>
              {user.email ? <span>{user.email}</span> : null}
            </div>
          </div>
          <div className="profile-menu-divider" />
          <a className="profile-menu-logout" href="/api/logout" role="menuitem">
            <Icon name="logout" size={17} />
            <span>Log out</span>
          </a>
        </div>
      ) : null}
    </div>
  );
}
