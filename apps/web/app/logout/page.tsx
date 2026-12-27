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
          <h1 className="serif">Sign out of UniUni</h1>
          <p className="soft">
            Open your profile avatar in the top-right corner and choose
            “Sign out” to end your current session.
          </p>
          <Link className="primary" href="/">
            Return to UniUni
          </Link>
        </section>
      </main>
    </>
  );
}
