import { expect, Page } from "@playwright/test";

export async function login(page: Page, browserName: string) {
  await page.goto("/login");

  if (browserName === "webkit") {
    await page.waitForLoadState("domcontentloaded");
    await page.getByLabel("Email address").click();
  }

  await page.getByLabel("Email address").fill(process.env.TEST_USER_EMAIL!);
  await page.getByLabel("Password", { exact: true }).fill(process.env.TEST_USER_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("/dashboard", { timeout: 10000 });
}

// Signs in as any user and leaves the caller to check where it lands (the
// dashboard or onboarding). Hydration can reset a controlled input that was
// filled too early, so keep filling until the values have stuck.
export async function signInAs(page: Page, email: string, password: string) {
  await page.goto("/login");

  const emailInput = page.getByLabel("Email address");
  const passwordInput = page.getByLabel("Password", { exact: true });

  await expect(async () => {
    await emailInput.fill(email);
    await passwordInput.fill(password);
    await expect(emailInput).toHaveValue(email);
    await expect(passwordInput).toHaveValue(password);
  }).toPass();

  await page.getByRole("button", { name: "Sign in" }).click();
}