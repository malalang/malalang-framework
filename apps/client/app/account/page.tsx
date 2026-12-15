import type { Metadata } from "next";
import { requireAuthenticatedUser } from "@malalang/supabase/auth";
import { redirect } from "next/navigation";
import { SignOutForm } from "./SignOutForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your account | Malalang",
  description: "Manage your Malalang account.",
};

export default async function AccountPage() {
  const auth = await requireAuthenticatedUser();

  if (auth.error || !auth.user) {
    redirect("/login");
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <p className="eyebrow">MALALANG ACCOUNT</p>
        <h1>Your account</h1>
        <p className="intro">You are signed in as {auth.user.email}.</p>
        <SignOutForm />
      </section>
    </main>
  );
}
