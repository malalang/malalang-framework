import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = {
  title: "Create account | Malalang",
  description: "Create your Malalang account.",
};

export default function RegisterPage() {
  return (
    <main className="auth-page">
      <section className="auth-panel">
        <p className="eyebrow">MALALANG ACCOUNT</p>
        <h1>Create your account</h1>
        <p className="intro">Get started with your Malalang account.</p>
        <RegisterForm />
        <p className="auth-switch">Already registered? <Link href="/login">Sign in</Link></p>
      </section>
    </main>
  );
}
