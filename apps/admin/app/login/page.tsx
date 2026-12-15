import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="login-shell">
      <section className="login-card">
        <p className="eyebrow">MALALANG ADMIN</p>
        <h1>Sign in</h1>
        <p>Use your authorized administrator account to access the workspace.</p>
        <LoginForm />
      </section>
    </main>
  );
}
