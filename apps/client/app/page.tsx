import Link from "next/link";

export default function HomePage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">MALALANG PLATFORM</p>
        <h1>Build and run your business with confidence.</h1>
        <p className="intro">
          A connected platform for customer experiences, operations, and business services.
        </p>
        <p className="auth-switch">
          <Link href="/login">Sign in</Link> · <Link href="/register">Create an account</Link>
        </p>
      </section>
    </main>
  );
}
