import { createFromFetch } from "@vitejs/plugin-rsc/browser";
import React from "react";
import { hydrateRoot } from "react-dom/client";

interface RscPayload {
  root: React.ReactNode;
}

async function hydrate() {
  const url = new URL(window.location.href);
  url.pathname += "_.rsc";

  const payload = await createFromFetch<RscPayload>(fetch(url));
  const root = document.getElementById("root");

  if (!root) {
    throw new Error("Malalang root element was not found.");
  }

  hydrateRoot(root, payload.root);
}

void hydrate();
