import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("local counts, offline edits, keyboard clear and accessibility", async ({
  page,
  context,
}, info) => {
  const requests: string[] = [];
  context.on("request", (r) => requests.push(r.url()));
  const response = await page.goto("/");
  expect(response?.headers()["content-security-policy"]).toContain(
    "connect-src 'none'",
  );
  const input = page.getByLabel("Your text");
  await expect(input).toBeEnabled();
  expect(
    requests.every((url) => new URL(url).origin === "http://127.0.0.1:4173"),
  ).toBeTruthy();
  requests.length = 0;
  await page.getByText("Try an example").click();
  await expect(page.getByText("Updated")).toBeVisible();
  if (process.env.SCREENSHOT)
    await page.screenshot({
      path: "/tmp/" + info.project.name + ".png",
      fullPage: true,
    });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
  await input.fill("private draft");
  await expect(page.locator("dd").first()).toHaveText("2");
  await context.grantPermissions(["clipboard-write", "clipboard-read"]);
  await page.getByRole("button", { name: "Copy counts" }).click();
  await expect(page.getByText("Counts copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
    /^Words: 2\r?\nCharacters: 13/,
  );
  await context.setOffline(true);
  await input.fill("👍🏽");
  await expect(page.locator("dd").nth(4)).toHaveText("8");
  await input.fill("a".repeat(500001));
  await expect(page.getByText(/Text too long/)).toBeVisible();
  await page.getByText("Clear", { exact: true }).press("Enter");
  await expect(input).toHaveValue("");
  await expect(page.locator("dd").first()).toHaveText("0");
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(requests).toEqual([]);
});

test("rejects stale counts and handles a blocked clipboard", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await page.goto("/");
  const input = page.getByLabel("Your text");
  await input.fill("a".repeat(500000));
  await expect(page.locator("dd").nth(1)).toHaveText("500,000", {
    timeout: 15000,
  });
  await input.fill("new draft");
  await page.getByRole("button", { name: "Clear" }).click();
  await page.waitForTimeout(300);
  await expect(page.locator("dd").first()).toHaveText("0");
  await input.fill("hello");
  await page.getByRole("button", { name: "Copy counts" }).click();
  await expect(page.getByText(/Clipboard unavailable/)).toBeVisible();
  await page.getByRole("button", { name: /mode/ }).click();
  await expect(input).toHaveValue("hello");
});
