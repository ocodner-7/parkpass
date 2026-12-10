import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// WCAG 2.1 A and AA
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = results.violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    where: v.nodes.slice(0, 3).map((n) => n.html.slice(0, 140)),
  }));
  expect(summary).toEqual([]);
}

async function signIn(page: Page) {
  const email = process.env.TEST_USER_EMAIL;
  const password = process.env.TEST_USER_PASSWORD;
  if (!email || !password) {
    throw new Error("Set TEST_USER_EMAIL and TEST_USER_PASSWORD in .env.test");
  }

  await page.goto("/login");

  const emailInput = page.getByLabel("Email address");
  // exact, so it doesn't also match the "Show password" button
  const passwordInput = page.getByLabel("Password", { exact: true });

  // Hydration can reset a controlled input that was filled too early, so
  // keep filling until the value has stuck
  await expect(async () => {
    await emailInput.fill(email);
    await passwordInput.fill(password);
    await expect(emailInput).toHaveValue(email);
    await expect(passwordInput).toHaveValue(password);
  }).toPass();

  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");
}

test.describe("Accessibility: signed out", () => {
  for (const path of ["/login", "/register", "/forgot-password"]) {
    test(`${path} has no WCAG violations`, async ({ page }) => {
      await page.goto(path);
      await expectNoViolations(page);
    });
  }
});

test.describe("Accessibility: signed in", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  for (const path of [
    "/dashboard",
    "/dashboard/permits",
    "/dashboard/vehicles",
    "/dashboard/household",
    "/dashboard/topup",
  ]) {
    test(`${path} has no WCAG violations`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      if (path === "/dashboard") {
        // The map loads after the page, so wait for it to be there
        await expect(
          page.getByRole("group", { name: /Map showing/ }),
        ).toBeVisible();
      }
      await expectNoViolations(page);
    });
  }

  test("issue pass dialog has no WCAG violations", async ({ page }) => {
    await page.goto("/dashboard/permits");
    await page.getByRole("button", { name: "Issue a pass" }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoViolations(page);
  });
});
