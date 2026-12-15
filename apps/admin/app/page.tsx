import { requireAdminUser } from "@malalang/supabase/auth";
import { forbidden, redirect } from "next/navigation";
import { SignOutButton } from "./SignOutButton";

// Authentication depends on request cookies; this page must never be prerendered.
export const dynamic = "force-dynamic";

const areas = [
  { title: "Application control", description: "Manage platform configuration and services." },
  { title: "People and access", description: "A secure foundation for roles and permissions." },
  { title: "Operations", description: "Bring business workflows into one workspace." },
];

export default async function AdminHomePage() {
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
            <h1>Platform overview</h1>
            <p className="muted">Your central workspace for managing Malalang.</p>
          </div>
          <div className="header-actions">
            <span className="status">Foundation stage</span>
            <SignOutButton />
          </div>
        </header>
        <div className="cards">
          {areas.map((area) => (
            <article className="card" key={area.title}>
              <h2>{area.title}</h2>
              <p>{area.description}</p>
              <span>Coming as modules are implemented</span>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
