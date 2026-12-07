import { test, expect, type Page } from "@playwright/test";
import { login } from "../helpers/auth";

const addButton = (page: Page) =>
  page.getByRole("button", { name: "Add a location" });

const sidebarRemove = (page: Page) =>
  page
    .getByRole("navigation", { name: "Your Address" })
    .getByRole("button", { name: /^Remove / });

async function removeAddress(page: Page) {
  await sidebarRemove(page).first().click();
  await page
    .getByRole("button", { name: "Remove location", exact: true })
    .click();
  await expect(addButton(page)).toBeVisible({ timeout: 10000 });
}

async function addAddress(page: Page, nickname: string, postcode = "E5 9RB") {
  await addButton(page).click();
  await expect(page.getByLabel("Postcode")).toBeEnabled({ timeout: 5000 });
  await page.getByLabel("Nickname").fill(nickname);
  await page.getByLabel("Address line 1").fill("123 Test Street");
  await page.getByLabel("City").fill("London");
  await page.getByLabel("Postcode").fill(postcode);
  await page.getByLabel("Postcode").press("Tab");
  await expect(page.getByText(/Covered by/)).toBeVisible({ timeout: 8000 });
  await page.getByRole("button", { name: "Save location" }).click();
  await page.waitForTimeout(3000);
  await expect(page.getByLabel("Postcode")).toBeHidden({ timeout: 10000 });
}

test.describe("Address (one per household)", () => {
  // Every test starts with no address
  test.beforeEach(async ({ page, browserName }) => {
    await login(page, browserName);
    await expect(addButton(page).or(sidebarRemove(page).first())).toBeVisible({
      timeout: 15000,
    });
    if (await sidebarRemove(page).count()) await removeAddress(page);
  });

  // Later specs need an address, so leave one behind
  test.afterEach(async ({ page }) => {
    if (await addButton(page).isVisible()) await addAddress(page, "Home");
  });

  test("can add an address, then the add button goes away", async ({
    page,
  }) => {
    await addAddress(page, "Test Address");
    await expect(
      page.getByRole("listitem").filter({ hasText: "Test Address" }),
    ).toBeVisible({ timeout: 15000 });
    await expect(addButton(page)).toBeHidden();
  });

  test("rejects non-London postcodes", async ({ page }) => {
    await addButton(page).click();
    await expect(page.getByLabel("Postcode")).toBeEnabled({ timeout: 5000 });
    await page.getByLabel("Postcode").fill("M1 1AE");
    await page.getByLabel("Postcode").press("Tab");
    await expect(page.getByText(/isn't supported yet/)).toBeVisible({
      timeout: 8000,
    });
    await expect(
      page.getByRole("button", { name: "Save location" }),
    ).toBeDisabled();
    await page.getByRole("button", { name: "Close" }).click();
  });

  test("removing the address (moving house) clears it", async ({ page }) => {
    await addAddress(page, "Moving Out");
    await removeAddress(page);
    await expect(
      page.getByRole("listitem").filter({ hasText: "Moving Out" }),
    ).toBeHidden();
  });
});
