import { test, expect } from "@playwright/test";
import { login } from "../helpers/auth";
import { resetTestHours } from "../helpers/db";

test.describe("Passes", () => {
  test.beforeEach(async ({ page, browserName }) => {
    await resetTestHours(); // reset hours so tests never run out of hours to use
    await login(page, browserName);
    await page.goto("/dashboard/permits");
  });

  test("can issue a pass", async ({ page }) => {
    await page.getByRole("button", { name: "Issue a pass" }).first().click();

    // Select saved vehicle tab is default, pick first vehicle
    await page.locator('[data-testid="vehicle-option"]').first().click();

    // Select 1 hour duration
    await page.getByRole("radio", { name: /^1 hr/ }).click();

    await page.getByRole("button", { name: "Issue pass", exact: true }).click();

    await expect(page.getByRole("dialog")).toBeHidden({ timeout: 10000 });

    await page.getByRole("tab", { name: /Active/ }).click();
  });

  test("active passes tab shows issued passes", async ({ page }) => {
    await page.getByRole("tab", { name: /Active/ }).click();
  });

  test("history tab exists", async ({ page }) => {
    await page.getByRole("tab", { name: /Active/ }).click();
    await page.getByRole("tab", { name: /History/ }).click();
  });
});
