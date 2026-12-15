"use client";

export default function ClientError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="auth-page">
      <section className="auth-panel">
        <p className="eyebrow">MALALANG</p>
        <h1>Something went wrong</h1>
        <p className="intro">We could not complete this request. Please try again.</p>
        <button type="button" onClick={reset}>Try again</button>
      </section>
    </main>
  );
}
