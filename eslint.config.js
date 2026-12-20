// Configuration ESLint (format « flat config »).
// ADR-007 : ESLint + typescript-eslint + Prettier + eslint-plugin-boundaries.
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import boundaries from "eslint-plugin-boundaries";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

// Paquets du noyau métier : TypeScript pur (AP-01, ET-002).
const CORE = [
  "domain",
  "geometry",
  "rules",
  "validation",
  "assembly3d",
  "placement",
  "io-import",
  "io-export",
  "persistence",
];

export default defineConfig(
  {
    ignores: [
      "**/dist/**",
      "**/out/**",
      "**/coverage/**",
      "**/node_modules/**",
      "**/test-results/**",
      "**/playwright-report/**",
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ["*.js", "*.ts", "scripts/*.mjs"] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // Fichiers de configuration à la racine : exécutés par Node, sans vérification de types.
  {
    files: ["*.js", "*.ts", "scripts/**/*.mjs"],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },

  // Règle de dépendance entre paquets (ET-003) : l'interface dépend du noyau, jamais l'inverse.
  {
    files: ["packages/**/*.ts", "packages/**/*.tsx"],
    plugins: { boundaries },
    settings: {
      "import/resolver": { typescript: { alwaysTryTypes: true } },
      "boundaries/elements": [
        {
          type: "core",
          pattern: `packages/(${CORE.join("|")})`,
          capture: ["name"],
        },
        { type: "ui", pattern: "packages/ui-*", capture: ["name"] },
        { type: "platform", pattern: "packages/platform-*", capture: ["name"] },
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            // Le noyau ne dépend que du noyau.
            { from: { element: { type: "core" } }, allow: { to: { element: { type: "core" } } } },
            // L'interface dépend du noyau et des autres paquets d'interface, jamais de la plateforme (ET-005).
            {
              from: { element: { type: "ui" } },
              allow: { to: { element: { types: ["core", "ui"] } } },
            },
            // La plateforme (Electron, Windows) implémente les adaptateurs du noyau.
            {
              from: { element: { type: "platform" } },
              allow: { to: { element: { type: "core" } } },
            },
          ],
        },
      ],
    },
  },

  // Le noyau n'importe ni Electron, ni Node, ni React (ET-002).
  {
    files: CORE.map((name) => `packages/${name}/**/*.ts`),
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["node:*"], message: "Le noyau métier ne dépend pas de Node (ET-002)." },
            {
              group: ["electron", "electron/*"],
              message: "Le noyau métier ne dépend pas d'Electron (ET-002).",
            },
            {
              group: ["react", "react-dom", "react/*", "three", "three/*"],
              message: "Le noyau métier ne dépend pas de l'interface (AP-01).",
            },
          ],
          paths: [
            "fs",
            "path",
            "os",
            "child_process",
            "crypto",
            "url",
            "util",
            "stream",
            "events",
            "buffer",
          ].map((name) => ({
            name,
            message: "Le noyau métier ne dépend pas de Node (ET-002).",
          })),
        },
      ],
    },
  },

  // Désactive les règles de style qui feraient doublon avec Prettier : toujours en dernier.
  prettier,
);
