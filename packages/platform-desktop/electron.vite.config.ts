// Configuration de build Electron (ADR-005 : electron-vite).
// Trois cibles : le processus principal (Node), le script de préchargement
// (pont sécurisé) et l'interface React, dont le code vit dans packages/ui-app.
import { resolve } from "node:path";

import react from "@vitejs/plugin-react";
import { defineConfig } from "electron-vite";

const uiAppRoot = resolve(import.meta.dirname, "../ui-app");

export default defineConfig({
  main: {
    build: {
      // Les paquets @cuir/* sont livrés en TypeScript source : il faut les compiler
      // dans le bundle au lieu de les charger depuis node_modules.
      externalizeDeps: { exclude: ["@cuir/persistence"] },
    },
  },
  preload: {
    build: {
      // Le préchargement tourne dans le bac à sable d'Electron (sandbox) : il doit
      // être un seul fichier CommonJS, sans module à charger depuis node_modules.
      externalizeDeps: false,
      rolldownOptions: { output: { format: "cjs" } },
    },
  },
  renderer: {
    root: uiAppRoot,
    plugins: [react()],
    build: {
      outDir: resolve(import.meta.dirname, "out/renderer"),
      rolldownOptions: { input: resolve(uiAppRoot, "index.html") },
    },
  },
});
