import { test, expect } from "@playwright/test";
import { login, signInAs } from "./helpers/auth";
import { createUserWithoutHousehold, deleteTestUser } from "./helpers/db";

test.describe("Authentication", () => {
  test("user can log in", async ({ page, browserName }) => {
    await login(page, browserName);
    await expect(page).toHaveURL("/dashboard");
  });

  test("user can log out", async ({ page, browserName }) => {
    await login(page, browserName);
    await page.getByRole("button", { name: /^Account menu/ }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/login");
  });

  test("unauthenticated user is redirected to login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL("/login");
  });
});

test.describe("Onboarding", () => {
  let user: Awaited<ReturnType<typeof createUserWithoutHousehold>>;

  test.beforeEach(async () => {
    user = await createUserWithoutHousehold();
  });

  test.afterEach(async () => {
    await deleteTestUser(user.id);
  });

  test("can switch account, with the email prefilled", async ({ page }) => {
    await signInAs(page, user.email, user.password);
    await expect(page).toHaveURL("/onboarding");
    await expect(page.getByText(user.email)).toBeVisible();

    await page
      .getByRole("button", { name: "Sign in with a different account" })
      .click();

    // Back on the login form with the email filled in, but never the password
    await expect(page).toHaveURL(/\/login\?email=/);
    await expect(page.getByLabel("Email address")).toHaveValue(user.email);
    await expect(page.getByLabel("Password", { exact: true })).toHaveValue("");

    // And they really are signed out
    await page.goto("/dashboard");
    await expect(page).toHaveURL("/login");
  });
});