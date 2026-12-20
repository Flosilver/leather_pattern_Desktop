import { readFile } from "node:fs/promises";
import { join } from "node:path";

import type { PlatformBridge } from "@cuir/persistence";
import { expect, test, type Page } from "@playwright/test";

import { launchApp, type LaunchedApp } from "./launch.js";

let launched: LaunchedApp;
let page: Page;
let userData: string;

test.beforeAll(async () => {
  launched = await launchApp();
  ({ page, userData } = launched);
});

test.afterAll(async () => {
  await launched.close();
});

test("la fenêtre principale s'ouvre", async () => {
  await expect(page).toHaveTitle("Patrons cuir");
  await expect(page.getByRole("heading", { name: "Patrons cuir" })).toBeVisible();
});

test("l'interface est isolée de Node (ET-082)", async () => {
  const exposed = await page.evaluate(() => {
    const scope = globalThis as Record<string, unknown>;
    return {
      require: typeof scope["require"],
      process: typeof scope["process"],
      cuir: typeof scope["cuir"],
      ipcRenderer: typeof (scope["cuir"] as Record<string, unknown> | undefined)?.["ipcRenderer"],
    };
  });
  expect(exposed).toEqual({
    require: "undefined",
    process: "undefined",
    cuir: "object",
    ipcRenderer: "undefined",
  });
});

test("l'interface écrit et relit un fichier de la bibliothèque", async () => {
  await page.getByRole("button", { name: "Tester l'écriture d'un fichier" }).click();
  const checks = page.getByRole("list", { name: "Vérifications" });
  await expect(checks.getByText("Écriture puis relecture d'un fichier")).toBeVisible();
  await expect(checks.locator('li[data-ok="false"]')).toHaveCount(0);

  const written = await readFile(join(userData, "bibliotheque", "essais", "coque.txt"), "utf8");
  expect(written).toMatch(/^Écrit le /);
});

test("l'interface ne peut pas sortir de la bibliothèque", async () => {
  const result = await page.evaluate(() => {
    const { cuir } = globalThis as unknown as { cuir: PlatformBridge };
    return cuir.files.readText("../Preferences");
  });
  expect(result).toMatchObject({ ok: false, code: "INVALID_PATH" });
});
