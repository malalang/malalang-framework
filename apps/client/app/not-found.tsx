import Link from "next/link";

export default function NotFound() {
  return (
    <main className="auth-page">
      <section className="auth-panel">
        <p className="eyebrow">404 · NOT FOUND</p>
        <h1>Page not found</h1>
        <p className="intro">The page you requested does not exist or may have moved.</p>
        <p className="auth-switch"><Link href="/">Return to Malalang</Link></p>
      </section>
    </main>
  );
}
