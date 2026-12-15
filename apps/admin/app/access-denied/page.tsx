export default function AccessDeniedPage() {
  return (
    <main className="login-shell">
      <section className="login-card">
        <p className="eyebrow">ACCESS RESTRICTED</p>
        <h1>Administrator access required</h1>
        <p>Your account does not have the administrator role required to open this workspace.</p>
        <a href="/login">Return to sign in</a>
      </section>
    </main>
  );
}
