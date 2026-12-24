const features = [
  {
    number: "01",
    title: "One connected space",
    description:
      "Bring the tools and information you need for university into one place.",
  },
  {
    number: "02",
    title: "Built for collaboration",
    description:
      "Create room for students, lecturers, and teams to work together.",
  },
  {
    number: "03",
    title: "Ready to grow",
    description:
      "A clean React and TypeScript foundation that can evolve with your project.",
  },
];

export default function HomePage() {
  return (
    <main>
      <header className="site-header">
        <a className="brand" href="/" aria-label="UniUni home">
          <span className="brand-mark">U</span>
          <span>uniuni</span>
        </a>

        <a className="header-link" href="#features">
          Explore the project <span aria-hidden="true">↗</span>
        </a>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="status-dot" />
            YOUR UNIVERSITY, CONNECTED
          </p>

          <h1>
            Everything university.
            <br />
            <span>All in one place.</span>
          </h1>

          <p className="hero-description">
            Welcome to UniUni — a new space for university life, learning, and
            collaboration. Your frontend foundation is ready to build on.
          </p>

          <div className="hero-actions">
            <a className="primary-button" href="#features">
              Explore the starter <span aria-hidden="true">→</span>
            </a>
            <span className="stack-note">Next.js · React · TypeScript</span>
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="art-core">
            <span>U</span>
          </div>
          <div className="floating-card card-top">
            <span className="card-icon">✳</span>
            <span>Learn together</span>
          </div>
          <div className="floating-card card-bottom">
            <span className="card-icon card-icon-purple">⌘</span>
            <span>Build connections</span>
          </div>
          <span className="spark spark-one">✦</span>
          <span className="spark spark-two">✧</span>
        </div>
      </section>

      <section className="features" id="features">
        <div className="section-heading">
          <p className="eyebrow">A FOUNDATION FOR WHAT'S NEXT</p>
          <h2>Start with the essentials.</h2>
        </div>

        <div className="feature-grid">
          {features.map((feature) => (
            <article className="feature-card" key={feature.number}>
              <span className="feature-number">{feature.number}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="site-footer">
        <span>© {new Date().getFullYear()} UniUni</span>
        <span>Built with React and TypeScript</span>
      </footer>
    </main>
  );
}
