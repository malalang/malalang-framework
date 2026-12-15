export default function HomePage() {
  return (
    <main className="page">
      <nav className="nav">
        <a className="brand" href="/">{{appName}}</a>
        <a className="navLink" href="#contact">Get in touch</a>
      </nav>
      <section className="hero">
        <p className="eyebrow">BUILT WITH MALALANG</p>
        <h1>Make your next idea <span>real.</span></h1>
        <p className="intro">
          A clean starting point for your next landing page. Make it yours,
          connect your services, and ship it independently.
        </p>
        <a className="cta" href="#contact">Start a conversation <span aria-hidden="true">→</span></a>
      </section>
      <footer id="contact" className="footer">
        <span>© {new Date().getFullYear()} {{appName}}</span>
        <span>Powered by Malalang</span>
      </footer>
    </main>
  );
}
