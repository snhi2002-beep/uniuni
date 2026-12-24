import Link from "next/link";

export default function NotFound() {
  return (
    <main className="post-detail-layout">
      <section className="box feed-state">
        <h1>Page not found</h1>
        <p className="soft">The page you are looking for does not exist.</p>
        <Link className="primary" href="/">Back to Workbench</Link>
      </section>
    </main>
  );
}
