import Link from "next/link";

export default function LogoutPage() {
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
          <span className="create-post-kicker">ACCOUNT</span>
          <h1 className="serif">Sign-out is not available yet</h1>
          <p className="soft">
            The current API exposes Google sign-in but does not provide a
            sign-out route. No sign-out request has been made.
          </p>
          <Link className="primary" href="/">
            Return to UniUni
          </Link>
        </section>
      </main>
    </>
  );
}
