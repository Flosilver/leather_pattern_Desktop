/**
 * Processus principal d'Electron : crée la fenêtre et branche les adaptateurs.
 *
 * Sécurité (ET-082) : l'interface tourne isolée (contextIsolation), sans Node
 * (nodeIntegration désactivé) et dans le bac à sable (sandbox). Elle ne peut ni
 * ouvrir de fenêtre, ni naviguer ailleurs, ni joindre Internet (ET-081).
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { app, BrowserWindow, ipcMain, protocol, session, shell } from "electron";

import {
  APP_ENTRY_URL,
  APP_SCHEME,
  contentTypeOf,
  isAppProtocolUrl,
  resolveAppFile,
} from "./app-url.js";
import { registerFileHandlers } from "./ipc.js";
import { NodeFileStore } from "./node-file-store.js";

// Hors ligne (ET-081) : Chromium ne cherche pas de mises à jour de ses composants.
app.commandLine.appendSwitch("disable-component-update");

// Dossier des données de l'utilisateur : %APPDATA%\Patrons cuir sous Windows.
// Les tests de bout en bout le remplacent par un profil jetable, pour ne jamais
// toucher à la bibliothèque réelle de l'utilisateur.
app.setName("Patrons cuir");
app.setPath(
  "userData",
  process.env["CUIR_USER_DATA"] ?? join(app.getPath("appData"), "Patrons cuir"),
);

// En développement, electron-vite sert l'interface sur un serveur local et
// donne son adresse ici. Sinon, l'interface est servie par le protocole app://
// (ET-107), jamais en file://.
const devServerUrl = app.isPackaged ? undefined : process.env["ELECTRON_RENDERER_URL"];
const rendererDir = join(import.meta.dirname, "../renderer");

// Le protocole app:// doit être déclaré avant que l'application soit prête.
// « standard » et « secure » lui donnent les règles d'un site https : même
// origine, politique de sécurité du contenu (CSP), modules JavaScript.
protocol.registerSchemesAsPrivileged([
  { scheme: APP_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function isAppUrl(url: string): boolean {
  if (devServerUrl) {
    return url.startsWith(devServerUrl);
  }
  return isAppProtocolUrl(url);
}

/** Sert les fichiers de l'interface compilée, et rien d'autre. */
function serveAppProtocol(): void {
  protocol.handle(APP_SCHEME, async (request) => {
    const file = resolveAppFile(rendererDir, request.url);
    const contentType = file === undefined ? undefined : contentTypeOf(file);
    if (file === undefined || contentType === undefined) {
      return new Response("Introuvable", { status: 404 });
    }
    try {
      return new Response(await readFile(file), {
        headers: { "Content-Type": contentType, "X-Content-Type-Options": "nosniff" },
      });
    } catch {
      return new Response("Introuvable", { status: 404 });
    }
  });
}

function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    title: "Patrons cuir",
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    show: false,
    webPreferences: {
      preload: join(import.meta.dirname, "../preload/index.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
    },
  });

  window.once("ready-to-show", () => {
    window.show();
  });

  if (devServerUrl) {
    void window.loadURL(devServerUrl);
  } else {
    void window.loadURL(APP_ENTRY_URL);
  }
  return window;
}

function hardenSession(): void {
  // Aucune permission (caméra, micro, notifications, géolocalisation…).
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });

  // Hors ligne (ET-081) : aucune requête réseau, sauf vers le serveur de développement.
  // Aucun accès direct au disque par file:// non plus (ET-107) : l'interface passe
  // par app:// et par le pont window.cuir.
  // Un seul gestionnaire par session : un second appel remplacerait le premier.
  session.defaultSession.webRequest.onBeforeRequest(
    { urls: ["http://*/*", "https://*/*", "ws://*/*", "wss://*/*", "file://*/*"] },
    (details, callback) => {
      const fromDevServer =
        devServerUrl !== undefined &&
        details.url.startsWith("http") &&
        new URL(details.url).host === new URL(devServerUrl).host;
      callback({ cancel: !fromDevServer });
    },
  );
}

// Toute fenêtre créée par l'application suit les mêmes règles.
app.on("web-contents-created", (_event, contents) => {
  // Pas de nouvelle fenêtre : un lien externe s'ouvre dans le navigateur par défaut.
  contents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) {
      void shell.openExternal(url);
    }
    return { action: "deny" };
  });
  // Pas de navigation hors de l'interface de l'application.
  contents.on("will-navigate", (event, url) => {
    if (!isAppUrl(url)) {
      event.preventDefault();
    }
  });
});

void app.whenReady().then(() => {
  hardenSession();
  serveAppProtocol();

  // La bibliothèque vit dans le profil Windows de l'utilisateur (ET-063).
  const libraryRoot = join(app.getPath("userData"), "bibliotheque");
  registerFileHandlers(ipcMain, new NodeFileStore(libraryRoot), isAppUrl);

  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
