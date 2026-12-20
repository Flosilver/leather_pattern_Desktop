// Tests de bout en bout de l'application Electron (ADR-008 : Playwright).
// Ils lancent l'application compilée : faire « pnpm build » avant.
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  timeout: 60_000,
  // Une seule application à la fois : plus simple à suivre, et assez rapide ici.
  workers: 1,
  reporter: process.env["CI"] ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    trace: "off",
    screenshot: "only-on-failure",
  },
});
