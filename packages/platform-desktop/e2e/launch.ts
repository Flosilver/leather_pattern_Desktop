import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { _electron as electron, type ElectronApplication, type Page } from "@playwright/test";

export interface LaunchedApp {
  readonly app: ElectronApplication;
  readonly page: Page;
  /** Profil jetable : le test n'écrit jamais dans la bibliothèque réelle. */
  readonly userData: string;
  close(): Promise<void>;
}

/** Lance l'application compilée (faire « pnpm build » avant). */
export async function launchApp(): Promise<LaunchedApp> {
  const userData = await mkdtemp(join(tmpdir(), "cuir-e2e-"));
  const app = await electron.launch({
    args: [
      join(import.meta.dirname, "../out/main/index.js"),
      // Sous Linux, Chromium refuse de démarrer en administrateur (root) sans cette option.
      // Sans effet sous Windows, la cible de la CI.
      ...(process.getuid?.() === 0 ? ["--no-sandbox"] : []),
    ],
    env: { ...process.env, CUIR_USER_DATA: userData },
  });
  const page = await app.firstWindow();
  await page.waitForLoadState("domcontentloaded");
  return {
    app,
    page,
    userData,
    close: async () => {
      await app.close();
      await rm(userData, { recursive: true, force: true });
    },
  };
}
