import { test, expect } from "@playwright/test";

/** The picker is on screen without a Firebase project, so this spec is not gated. */
test.describe("month picker on the Expenses view", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2027, 0, 15, 12));
    await page.goto("/report");
  });

  test("opens on the current month and cannot go past it", async ({ page }) => {
    await expect(page.getByTestId("picked-month")).toHaveText("Jan 2027");
    await expect(page.getByRole("button", { name: "Next month" })).toBeDisabled();
  });

  test("opens cleanly in a later month than the one it was built in", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    // Far ahead, so it is never the build's own month.
    await page.clock.setFixedTime(new Date(2040, 4, 10, 12));
    await page.reload();
    await expect(page.getByTestId("picked-month")).toHaveText("May 2040");
    expect(errors).toEqual([]);
  });

  test("steps back across a year and forward again", async ({ page }) => {
    const month = page.getByTestId("picked-month");
    const previous = page.getByRole("button", { name: "Previous month" });
    const next = page.getByRole("button", { name: "Next month" });

    await previous.click();
    await expect(month).toHaveText("Dec 2026");
    await previous.click();
    await expect(month).toHaveText("Nov 2026");

    await next.click();
    await next.click();
    await expect(month).toHaveText("Jan 2027");
    await expect(next).toBeDisabled();
  });
});
