"use client";

import { useEffect, useState } from "react";

export function Counter() {
  const [count, setCount] = useState(0);\n  const [hydrated, setHydrated] = useState(false);\n\n  useEffect(() => setHydrated(true), []);

  return (
    <section>\n      <span data-testid="hydration-status" data-hydrated={hydrated ? "true" : "false"} />
      <p data-testid="counter-value">Count: {count}</p>
      <button type="button" onClick={() => setCount((value) => value + 1)}>
        Increment
      </button>
    </section>
  );
}
