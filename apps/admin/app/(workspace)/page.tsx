import type { Metadata } from "next";
import { Card } from "../../components/ui/card";

export const metadata: Metadata = {
  title: "Overview | Malalang Admin",
  description: "Administration overview for the Malalang platform.",
};

const areas = [
  { title: "Application control", description: "Manage platform configuration and services." },
  { title: "People and access", description: "Manage users and access as these modules are implemented." },
  { title: "Operations", description: "Business workflows will be added on the shared platform foundation." },
];

export default function AdminHomePage() {
  return (
    <div className="cards">
      {areas.map((area) => (
        <Card key={area.title} title={area.title} description={area.description}>
          <span>Module under development</span>
        </Card>
      ))}
    </div>
  );
}
