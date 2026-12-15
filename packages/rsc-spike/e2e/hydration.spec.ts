import { expect, test } from "@playwright/test";

test("hydrates a client component from a React Flight response", async ({ page }) => {
  const flightRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("_.rsc")) flightRequests.push(request.url());
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Malalang React Server Components" })).toBeVisible();
  await expect(page.getByTestId("counter-value")).toHaveText("Count: 0");\n  await expect(page.getByTestId("hydration-status")).toHaveAttribute("data-hydrated", "true");

  await page.getByRole("button", { name: "Increment" }).click();
  await expect(page.getByTestId("counter-value")).toHaveText("Count: 1");
  expect(flightRequests.length).toBeGreaterThan(0);
});
