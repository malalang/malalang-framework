import { Counter } from "./counter.tsx";

export function Root({ pathname }: { pathname: string }) {
  return (
    <main>
      <h1>Malalang React Server Components</h1>
      <p data-testid="route-path">Route: {pathname}</p>
      <Counter />
    </main>
  );
}
