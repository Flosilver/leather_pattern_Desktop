/**
 * Tests « d'attaque » : on se met à la place d'un code malveillant qui aurait
 * réussi à s'exécuter dans l'interface, et on vérifie que chaque porte de sortie
 * est fermée (ET-106, ET-107, ET-125). Voir docs/securite.md.
 */
import { expect, test, type Page } from "@playwright/test";

import { launchApp, type LaunchedApp } from "./launch.js";

let launched: LaunchedApp;
let page: Page;

test.beforeAll(async () => {
  launched = await launchApp();
  ({ page } = launched);
});

test.afterAll(async () => {
  await launched.close();
});

test("l'interface est servie par app://, pas par file:// (ET-107)", () => {
  expect(page.url()).toBe("app://cuir/index.html");
});

test("aucune nouvelle fenêtre ne peut s'ouvrir (ET-106)", async () => {
  const opened = await page.evaluate(() => window.open("https://exemple.com") !== null);
  expect(opened).toBe(false);
  expect(launched.app.windows()).toHaveLength(1);
});

test("l'interface ne peut pas naviguer ailleurs (ET-106)", async () => {
  for (const target of ["https://exemple.com/", "file:///C:/Windows/win.ini"]) {
    await page.evaluate((url) => {
      window.location.href = url;
    }, target);
    await page.waitForTimeout(300);
    expect(page.url()).toBe("app://cuir/index.html");
  }
});

test("aucune requête réseau ni lecture file:// ne part de l'interface (ET-081, ET-125)", async () => {
  const results = await page.evaluate(async () => {
    const attempt = async (url: string) => {
      try {
        await fetch(url);
        return "réussi";
      } catch {
        return "bloqué";
      }
    };
    return {
      https: await attempt("https://exemple.com/"),
      http: await attempt("http://127.0.0.1:9/"),
      file: await attempt("file:///C:/Windows/win.ini"),
    };
  });
  expect(results).toEqual({ https: "bloqué", http: "bloqué", file: "bloqué" });
});

test("le protocole app:// ne sert rien hors du dossier de l'interface (ET-107)", async () => {
  const statuses = await page.evaluate(async () => {
    const status = async (url: string) => (await fetch(url)).status;
    return {
      encoded: await status("app://cuir/%2e%2e/main/index.js"),
      preload: await status("app://cuir/..%2fpreload%2findex.cjs"),
      unknown: await status("app://cuir/absent.js"),
    };
  });
  expect(statuses).toEqual({ encoded: 404, preload: 404, unknown: 404 });
});

test("la politique de sécurité du contenu bloque le code injecté (ET-106)", async () => {
  const result = await page.evaluate(async () => {
    const scope = globalThis as Record<string, unknown>;
    const script = document.createElement("script");
    script.textContent = "globalThis.__injecte = true;";
    document.body.append(script);
    await new Promise((resolve) => setTimeout(resolve, 100));
    let evalAllowed = true;
    try {
      // eslint-disable-next-line @typescript-eslint/no-implied-eval, @typescript-eslint/no-unsafe-call -- test volontaire : eval doit être refusé
      new Function("return 1")();
    } catch {
      evalAllowed = false;
    }
    return { inline: scope["__injecte"] === true, evalAllowed };
  });
  expect(result).toEqual({ inline: false, evalAllowed: false });
});

test("toute demande de permission est refusée (ET-106)", async () => {
  const permission = await page.evaluate(() => Notification.requestPermission());
  expect(permission).toBe("denied");
});
