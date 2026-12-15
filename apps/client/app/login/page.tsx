import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign in | Malalang",
  description: "Sign in to your Malalang account.",
};

export default function LoginPage() {
  return (
    <main className="auth-page">
      <section className="auth-panel">
        <p className="eyebrow">MALALANG ACCOUNT</p>
        <h1>Welcome back</h1>
        <p className="intro">Sign in to continue to your account.</p>
        <LoginForm />
        <p className="auth-switch">New to Malalang? <Link href="/register">Create an account</Link></p>
      </section>
    </main>
  );
}
