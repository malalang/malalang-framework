import { requireAdminUser } from "@malalang/supabase/auth";
import { forbidden, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { PageHeader } from "../../components/ui/page-header";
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
        <a className="active" href="/" aria-current="page">Overview</a>
      </aside>
      <section className="content">
        <PageHeader
          eyebrow="ADMINISTRATION"
          title="Platform workspace"
          description="Manage your Malalang platform."
          actions={
            <div className="header-actions">
              <span className="status">Foundation stage</span>
              <SignOutButton />
            </div>
          }
        />
        {children}
      </section>
    </main>
  );
}
