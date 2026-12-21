import { test, expect } from "@playwright/test";
import { firebaseSkipReason, hasFirebaseEnv } from "./_env";

test.describe("three-tab navigation", () => {
  test.skip(!hasFirebaseEnv, firebaseSkipReason);

  test("More page links to Categories", async ({ page }) => {
    await page.goto("/more");
    await expect(page.getByRole("heading", { name: "More" })).toBeVisible();
    await page.getByRole("link", { name: /Categories/ }).click();
    await expect(page.getByRole("heading", { name: "Categories" })).toBeVisible();
  });

  test("nav shows exactly three tabs", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation");
    await expect(nav.getByRole("link")).toHaveCount(3);
    await expect(nav.getByRole("link", { name: "Log" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Expenses" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "More" })).toBeVisible();
  });

  test("Expenses tab opens this month's cash spending in one tap", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation").getByRole("link", { name: "Expenses" }).click();
    await expect(page).toHaveURL(/\/report/);
    await expect(page.getByRole("heading", { name: "Expenses" })).toBeVisible();
    await expect(page.getByText(/^Cash spent · /)).toBeVisible();
  });

  test("Money tab switches between Accounts and Savings", async ({ page }) => {
    await page.goto("/accounts");
    await page.getByRole("link", { name: "Savings" }).first().click();
    await expect(page).toHaveURL(/\/savings/);
    await page.getByRole("link", { name: "Accounts" }).first().click();
    await expect(page).toHaveURL(/\/accounts/);
  });
});
