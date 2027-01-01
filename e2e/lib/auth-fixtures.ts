import { expect, type Page } from "@playwright/test"

export type E2eAppRole = "ADMIN" | "MANAGER" | "ARTISAN"

const roleHomePaths: Record<E2eAppRole, string> = {
  ADMIN: "/admin/overview",
  MANAGER: "/manager/dashboard",
  ARTISAN: "/artisan/assignments",
}

function envOrDefault(value: string | undefined, fallback: string): string {
  if (!value || value.trim() === "") {
    return fallback
  }
  return value
}

export function getTestUserCredentials(role: E2eAppRole): { email: string; password: string } {
  switch (role) {
    case "ADMIN":
      return {
        email: envOrDefault(process.env.TEST_USER_ADMIN_EMAIL, "admin@admin.com"),
        password: envOrDefault(
          process.env.TEST_USER_ADMIN_PASSWORD ?? process.env.SEED_ADMIN_PASSWORD,
          "password123"
        ),
      }
    case "MANAGER":
      return {
        email: envOrDefault(
          process.env.TEST_USER_MANAGER_EMAIL ?? process.env.SEED_MANAGER_EMAIL,
          "manager@manager.com"
        ),
        password: envOrDefault(
          process.env.TEST_USER_MANAGER_PASSWORD ?? process.env.SEED_MANAGER_PASSWORD,
          "password123"
        ),
      }
    case "ARTISAN":
      return {
        email: envOrDefault(
          process.env.TEST_USER_ARTISAN_EMAIL ?? process.env.SEED_ARTISAN_EMAIL,
          "artisan@artisan.com"
        ),
        password: envOrDefault(
          process.env.TEST_USER_ARTISAN_PASSWORD ?? process.env.SEED_ARTISAN_PASSWORD,
          "password123"
        ),
      }
  }
}

export async function loginAs(page: Page, role: E2eAppRole): Promise<void> {
  const { email, password } = getTestUserCredentials(role)

  await page.goto("/login")
  await page.locator("#email").fill(email)
  await page.locator("#password").fill(password)
  await page.getByRole("button", { name: "Login" }).click()
  await expect(page).toHaveURL(
    new RegExp(`${roleHomePaths[role].replace(/\//g, "\\/")}(\\?.*)?$`),
    { timeout: 15_000 }
  )
}

export function getRoleHomePath(role: E2eAppRole): string {
  return roleHomePaths[role]
}
