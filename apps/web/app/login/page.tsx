import Link from "next/link";
import { Avatar, Icon } from "@/components/ui";

export default function LoginPage() {
  return (
    <>
      <header className="top">
        <div className="bar">
          <Link className="logo serif" href="/" aria-label="UniUni home">
            <b>U</b>
            <span>UniUni</span>
          </Link>
        </div>
      </header>

      <main className="messages-unavailable-layout">
        <section className="box messages-unavailable">
          <Avatar value="UniUni" size="large" />
          <span className="create-post-kicker">WELCOME TO UNIUNI</span>
          <h1 className="serif">Sign in to your community</h1>
          <p className="soft">
            Continue with Google to publish a lost or found item.
          </p>
          <a className="primary" href="/api/oauth/google">
            <Icon name="external" size={16} />
            Continue with Google
          </a>
          <Link className="text-button" href="/">
            Back to the feed
          </Link>
        </section>
      </main>
    </>
  );
}
