"use client";

export default function AdminError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="login-shell">
      <section className="login-card">
        <p className="eyebrow">MALALANG ADMIN</p>
        <h1>Something went wrong</h1>
        <p>We could not complete this request. Please try again.</p>
        <button type="button" onClick={reset}>Try again</button>
      </section>
    </main>
  );
}
