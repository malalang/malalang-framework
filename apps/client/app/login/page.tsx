import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign in | Malalang",
  description: "Sign in to your Malalang account.",
};

type LoginPageProps = {
  searchParams: Promise<{ registered?: string; error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <p className="eyebrow">MALALANG ACCOUNT</p>
        <h1>Welcome back</h1>
        <p className="intro">Sign in to continue to your account.</p>
        {params.registered === "1" ? (
          <p className="form-notice" role="status">
            Your account has been created. Check your email if confirmation is required.
          </p>
        ) : null}
        {params.error ? (
          <p className="form-error" role="alert">
            Your sign-in link could not be verified. Request a new confirmation email.
          </p>
        ) : null}
        <LoginForm />
        <p className="auth-switch">New to Malalang? <Link href="/register">Create an account</Link></p>
      </section>
    </main>
  );
}
