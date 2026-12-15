import { requireAdminUser } from "@malalang/supabase/auth";
import { forbidden, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { SignOutButton } from "../SignOutButton";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: Readonly<{ children: ReactNode }>) {
  const auth = await requireAdminUser();

  if (auth.error === "unauthenticated") redirect("/login");
  if (auth.error === "forbidden") forbidden();

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand">malalang<span>.</span></div>
        <p className="side-label">WORKSPACE</p>
        <a className="active" href="/">Overview</a>
      </aside>
      <section className="content">
        <header>
          <div>
            <p className="eyebrow">ADMINISTRATION</p>
            <h1>Platform workspace</h1>
            <p className="muted">Manage your Malalang platform.</p>
          </div>
          <div className="header-actions">
            <span className="status">Foundation stage</span>
            <SignOutButton />
          </div>
        </header>
        {children}
      </section>
    </main>
  );
}
