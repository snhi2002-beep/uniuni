"use client";

import Link from "next/link";
import { ProfileMenu } from "@/components/profile-menu";
import { Icon } from "@/components/ui";

export function MessagesPage() {
  return (
    <>
      <header className="top">
        <div className="bar">
          <Link className="logo serif" href="/" aria-label="UniUni home">
            <b>U</b>
            <span>UniUni</span>
          </Link>
          <div className="messages-heading">Messages</div>
          <nav className="header-actions" aria-label="Messages navigation">
            <Link className="inbox-link" href="/">
              <Icon name="arrow-left" size={18} />
              <span>Back to feed</span>
            </Link>
            <ProfileMenu user={null} />
          </nav>
        </div>
      </header>

      <main className="messages-unavailable-layout">
        <section className="box messages-unavailable">
          <span className="thread-state-mark">
            <Icon name="message" size={24} />
          </span>
          <span className="create-post-kicker">MESSAGING</span>
          <h1 className="serif">Messages are not connected yet</h1>
          <p className="soft">
            The current Express app does not mount the message router. This page
            is intentionally read-only so it does not send requests to an API
            route that is not available.
          </p>
          <Link className="primary" href="/">
            Return to the feed
          </Link>
        </section>
      </main>
    </>
  );
}
